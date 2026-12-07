import { workersAI } from './provider.mjs';
export { ConceptQuota } from './quotas.mjs';

const maxBytes = 8192;
const encoder = new TextEncoder();

const reply = (body, status = 200, headers = {}) => Response.json(body, {
  status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers },
});
const problem = (code, status, headers) => reply({ error: code }, status, headers);

async function digest(value) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
}

async function matchesSecret(supplied, expected) {
  if (!supplied || supplied.length > 128) return false;
  const [first, second] = await Promise.all([digest(supplied), digest(expected)]);
  return first.reduce((diff, byte, index) => diff | (byte ^ second[index]), 0) === 0;
}

async function readInput(request) {
  if (Number(request.headers.get('Content-Length')) > maxBytes) return { error: 'size' };
  if (!request.body) return { error: 'invalid' };
  const reader = request.body.getReader();
  const bytes = new Uint8Array(maxBytes);
  let length = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if (length + value.byteLength > maxBytes) {
        await reader.cancel();
        return { error: 'size' };
      }
      bytes.set(value, length);
      length += value.byteLength;
    }
    const input = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, length)));
    return ArtworkSchema.validInput(input) ? { input } : { error: 'invalid' };
  } catch {
    return { error: 'invalid' };
  } finally {
    reader.releaseLock();
  }
}

function providerLimit(error) {
  const status = error?.status ?? error?.statusCode;
  return status === 429 || /quota|neurons|rate limit|too many requests/i.test(String(error?.message ?? ''));
}

export function createWorker(makeProvider = workersAI) {
  return {
    async fetch(request, env) {
      const url = new URL(request.url);
      if (url.pathname !== '/api/concepts') return env.ASSETS.fetch(request);
      if (request.method !== 'POST') return problem('method', 405, { Allow: 'POST' });
      if (request.headers.get('Origin') !== url.origin) return problem('origin', 403);
      if (request.headers.get('Content-Type')?.split(';', 1)[0].trim().toLowerCase() !== 'application/json') {
        return problem('invalid', 415);
      }
      const secret = env.STUDIO_ACCESS_KEY;
      if (env.CONCEPT_AI_FREE_ONLY !== 'true' || typeof secret !== 'string'
          || secret.length < 24 || secret.length > 128 || !env.AI?.run || !env.CONCEPT_QUOTA) {
        return problem('unavailable', 503);
      }
      if (!await matchesSecret(request.headers.get('X-Studio-Access'), secret)) return problem('access', 401);

      const parsed = await readInput(request);
      if (parsed.error) return problem(parsed.error, parsed.error === 'size' ? 413 : 400);
      const { input } = parsed;
      // Cloudflare supplies this header at its edge. Never store a plain IP or a project note.
      const ip = request.headers.get('CF-Connecting-IP') ?? 'local';
      const client = Array.from(await digest(`${secret}:${ip}`), n => n.toString(16).padStart(2, '0')).join('');
      try {
        const quota = env.CONCEPT_QUOTA.get(env.CONCEPT_QUOTA.idFromName('artwork-generation'));
        const reservation = await quota.fetch('https://internal/reserve', {
          method: 'POST', body: JSON.stringify({ client }),
        });
        if (reservation.status === 429) {
          const { code, retry } = await reservation.json();
          return problem(code, 429, { 'Retry-After': String(retry) });
        }
        if (reservation.status !== 204) return problem('unavailable', 503);
      } catch {
        return problem('unavailable', 503);
      }

      try {
        const provider = makeProvider(env.AI);
        const artwork = await provider.generate(input);
        if (!ArtworkSchema.validArtwork(artwork, input)) return problem('output', 502);
        return reply({ artwork, locale: input.locale, model: provider.model });
      } catch (error) {
        return providerLimit(error) ? problem('quota', 429) : problem('unavailable', 503);
      }
    },
  };
}

export default createWorker();
