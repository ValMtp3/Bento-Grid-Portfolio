import { DurableObject } from 'cloudflare:workers';

const allowed = new Set([
  'https://api.mistral.ai/v1/chat/completions',
  'https://api.mistral.ai/v1/moderations',
]);

// L'envoi part dans le meme objet que la reservation pour que la latence
// entre deux emplacements Cloudflare ne puisse pas inverser les appels.
export class MistralCoordinator extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS schedule (id INTEGER PRIMARY KEY, next_ms INTEGER NOT NULL)');
  }

  async fetch(request) {
    if (request.method !== 'POST' || !allowed.has(request.url)) {
      return new Response(null, { status: 404 });
    }

    const sql = this.ctx.storage.sql;
    while (!request.signal.aborted) {
      const { next_ms: next } = sql.exec('SELECT next_ms FROM schedule WHERE id = 1').toArray()[0] ?? { next_ms: 0 };
      const now = Date.now();
      if (next <= now) {
        sql.exec('INSERT OR REPLACE INTO schedule (id, next_ms) VALUES (1, ?)', now + 350);
        return fetch(request, { redirect: 'error' });
      }
      await new Promise((resolve) => setTimeout(resolve, next - now));
    }
    return new Response(null, { status: 499 });
  }
}
