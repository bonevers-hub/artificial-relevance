import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import worker from '../worker/index.mjs';
import { MODEL, MAX_OUTPUT_TOKENS, promptMessages } from '../worker/provider.mjs';
import { ConceptQuota, LIMITS } from '../worker/quotas.mjs';

const fixtures = JSON.parse(await readFile(new URL('./fixtures/artworks.json', import.meta.url), 'utf8'));
const origin = 'https://studio.example';
const secret = 'local-test-only-studio-secret';

function testStorage(initial) {
  let value = initial;
  let pending = Promise.resolve();
  return {
    transaction(callback) {
      const operation = pending.then(() => callback({
        get: async () => structuredClone(value),
        put: async (_, next) => { value = structuredClone(next); },
      }));
      pending = operation.catch(() => {});
      return operation;
    },
  };
}

function environment(inference, storage = testStorage()) {
  const quota = new ConceptQuota({ storage });
  return {
    AI: { run: inference },
    CONCEPT_AI_FREE_ONLY: 'true',
    STUDIO_ACCESS_KEY: secret,
    CONCEPT_QUOTA: {
      idFromName: name => name,
      get: name => {
        assert.equal(name, 'artwork-generation');
        return { fetch: (url, init) => quota.fetch(new Request(url, init)) };
      },
    },
    ASSETS: { fetch: async request => new Response(new URL(request.url).pathname) },
  };
}

function post(input, { headers = {}, body = JSON.stringify(input) } = {}) {
  return new Request(origin + '/api/concepts', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Studio-Access': secret, ...headers },
    body,
  });
}

test('uses the supported Cloudflare binding and preserves exact benchmark choices and output language', async () => {
  for (const { input, artwork } of Object.values(fixtures)) {
    const env = environment(async (model, data) => {
      assert.equal(model, MODEL);
      assert.equal(data.max_tokens, MAX_OUTPUT_TOKENS);
      assert.deepEqual(data.response_format, { type: 'json_object' });
      assert.deepEqual(data.messages, promptMessages(input));
      const values = JSON.parse(data.messages[1].content.split('\n', 1)[0]);
      assert.equal(values.selected.region, input.locale === 'en' ? 'United States' : 'Ukraine');
      assert.match(values.outputLanguage, input.locale === 'en' ? /^English$/ : /^Ukrainian/);
      return input.locale === 'en'
        ? { response: JSON.stringify(artwork) }
        : { choices: [{ message: { content: JSON.stringify(artwork) } }] };
    });
    const response = await worker.fetch(post(input), env);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    assert.deepEqual(await response.json(), { locale: input.locale, model: MODEL, artwork });
  }
  const { input } = fixtures.benchmark;
  const en = promptMessages(input)[1].content;
  const uk = promptMessages({ ...input, locale: 'uk' })[1].content;
  for (const value of ['Collective memory', 'Painting', 'Latex', 'Mark Fisher', 'Grotesque', 'United States', '"budgetUsd":500']) {
    assert.ok(en.includes(value) && uk.includes(value), value);
  }
  assert.notEqual(en, uk);
});

test('rejects unauthenticated, cross-origin, oversized and invalid requests before inference', async () => {
  const { input } = fixtures.benchmark;
  let calls = 0;
  const env = environment(async () => { calls += 1; });
  for (const [request, status] of [
    [new Request(origin + '/api/concepts'), 405],
    [post(input, { headers: { Origin: 'https://another.example' } }), 403],
    [post(input, { headers: { 'X-Studio-Access': 'bad' } }), 401],
    [post(input, { headers: { 'Content-Type': 'text/plain' } }), 415],
    [post(input, { body: 'a'.repeat(8193) }), 413],
    [post({ ...input, locale: 'ru' }), 400],
    [post({ ...input, motivation: ' ' }), 400],
    [post({ ...input, choices: { ...input.choices, theory: 'made-up-key' } }), 400],
  ]) assert.equal((await worker.fetch(request, env)).status, status);
  assert.equal((await worker.fetch(post(input), { ...env, CONCEPT_AI_FREE_ONLY: 'false' })).status, 503);
  assert.equal((await worker.fetch(post(input), { ...env, CONCEPT_QUOTA: undefined })).status, 503);
  assert.equal(calls, 0);
  assert.equal(await (await worker.fetch(new Request(origin + '/assets/studio.css'), env)).text(), '/assets/studio.css');
});

test('serializes quota reservation across concurrent requests and distinguishes quota and output errors', async () => {
  const { input, artwork } = fixtures.benchmark;
  let calls = 0;
  const env = environment(async () => {
    calls += 1;
    return { response: artwork };
  });
  const results = await Promise.all([worker.fetch(post(input), env), worker.fetch(post(input), env)]);
  assert.deepEqual(results.map(result => result.status).sort(), [200, 429]);
  assert.equal(calls, 1);
  const limited = results.find(result => result.status === 429);
  assert.deepEqual(await limited.json(), { error: 'rate' });
  assert.ok(Number(limited.headers.get('Retry-After')) > 0);

  const day = Math.floor(Date.now() / 86_400_000);
  const saturated = environment(async () => { calls += 1; }, testStorage({ day, count: LIMITS.globalPerDay, clients: {} }));
  assert.deepEqual(await (await worker.fetch(post(input), saturated)).json(), { error: 'quota' });
  assert.equal(calls, 1);
  const previous = environment(async () => ({ response: artwork }), testStorage({ day: day - 1, count: LIMITS.globalPerDay, clients: {} }));
  assert.equal((await worker.fetch(post(input), previous)).status, 200);
  const providerLimit = environment(async () => { throw Object.assign(new Error('provider limited'), { status: 429 }); });
  assert.deepEqual(await (await worker.fetch(post(input), providerLimit)).json(), { error: 'quota' });

  for (const response of [
    'bad JSON', { ...artwork, alternatives: [] }, { ...artwork, materials: [
      { material: 'Wood', quantity: '3', estimateUsd: 501 }, ...artwork.materials.slice(1),
    ] },
    fixtures.variant.artwork,
  ]) {
    const invalid = await worker.fetch(post(input), environment(async () => ({ response })));
    assert.equal(invalid.status, 502);
    assert.deepEqual(await invalid.json(), { error: 'output' });
  }
});
