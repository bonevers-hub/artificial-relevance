export const LIMITS = Object.freeze({ globalPerDay: 12, clientPerDay: 3, cooldownMs: 30_000 });
const dayMs = 86_400_000;

export class ConceptQuota {
  constructor(state) {
    this.storage = state.storage;
  }

  async fetch(request) {
    const { client } = await request.json();
    const result = await this.storage.transaction(async transaction => {
      const now = Date.now();
      const day = Math.floor(now / dayMs);
      const saved = await transaction.get('usage');
      const usage = saved?.day === day ? saved : { day, count: 0, clients: {} };
      const entry = usage.clients[client] ?? { count: 0, last: 0 };
      const reset = Math.ceil(((day + 1) * dayMs - now) / 1000);
      if (usage.count >= LIMITS.globalPerDay || entry.count >= LIMITS.clientPerDay) {
        return { code: 'quota', retry: reset };
      }
      const until = entry.last + LIMITS.cooldownMs - now;
      if (until > 0) return { code: 'rate', retry: Math.ceil(until / 1000) };

      // Reserve before inference. A provider error still counts as an attempt.
      usage.count += 1;
      usage.clients[client] = { count: entry.count + 1, last: now };
      await transaction.put('usage', usage);
      return null;
    });
    return result
      ? Response.json(result, { status: 429 })
      : new Response(null, { status: 204 });
  }
}
