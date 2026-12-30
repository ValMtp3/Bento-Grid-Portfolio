import assert from 'node:assert/strict';
import { it } from 'node:test';

import { createChatWorker } from './worker.js';

const host = 'valentin-fiess.fr';
const request = (body, options = {}) => new Request(`https://${host}/api/chat`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1' },
  body: JSON.stringify(body),
  ...options,
});
const payload = { message: 'Tes expériences ?', history: [['Salut', 'Bonjour']], token: 'jeton' };

const setup = ({ challenge = { success: true, hostname: host, action: 'chat' },
  moderation = 'safe', rateAllowed = true } = {}) => {
  const calls = [];
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode('data: {"response":"Bonjour"}\n\ndata: [DONE]\n\n'));
      controller.close();
    },
  });
  const env = {
    CHAT_HOSTNAME: host,
    TURNSTILE_SECRET_KEY: 'test-secret',
    CHAT_RATE_LIMIT: { limit: async () => ({ success: rateAllowed }) },
    AI: {
      run: async (model, input) => {
        calls.push({ model, input });
        return input.stream ? stream : { response: moderation };
      },
    },
  };
  const worker = createChatWorker({
    corpus: {
      data: { nom: 'Valentin', experiences: 'Expérience test', projets: 'Projet test' },
      core: ['nom'],
      coreKeywords: ['salut'],
      intents: { experiences: ['experience'], projets: ['projet'] },
    },
    fetchImpl: async (url, options) => {
      assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
      assert.equal(options.body.get('response'), 'jeton');
      return Response.json(challenge);
    },
  });
  return { calls, send: (incoming) => worker.fetch(incoming, env) };
};

it('serve le flux uniquement après Turnstile et la modération, avec le CV ciblé', async () => {
  const { calls, send } = setup();
  const response = await send(request(payload));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.match(response.headers.get('content-type'), /text\/event-stream/);
  assert.match(await response.text(), /\[DONE\]/);
  assert.equal(calls.length, 2);
  const { messages } = calls[1].input;
  assert.match(messages[0].content, /Expérience test/);
  assert.doesNotMatch(messages[0].content, /Projet test/);
  assert.deepEqual(messages.slice(1), [
    { role: 'user', content: 'Salut' },
    { role: 'assistant', content: 'Bonjour' },
    { role: 'user', content: payload.message },
  ]);
});

it('refuse un jeton de contact ou d’un autre domaine avant tout appel IA', async () => {
  for (const challenge of [
    { success: false },
    { success: true, hostname: host, action: 'contact' },
    { success: true, hostname: 'other.example', action: 'chat' },
  ]) {
    const { send, calls } = setup({ challenge });
    assert.equal((await send(request(payload))).status, 403);
    assert.equal(calls.length, 0);
  }
});

it('refuse les requêtes trop grandes ou non conformes', async () => {
  const { send, calls } = setup();
  assert.equal((await send(request({ ...payload, message: 'x'.repeat(1001) }))).status, 400);
  assert.equal((await send(request({ ...payload, history: [{ role: 'system' }] }))).status, 400);
  assert.equal((await send(request({ ...payload, extra: 'x'.repeat(65_536) }))).status, 413);
  assert.equal(calls.length, 0);
});

it('renvoie 429 si la limite par IP est atteinte', async () => {
  const { calls, send } = setup({ rateAllowed: false });
  assert.equal((await send(request(payload))).status, 429);
  assert.equal(calls.length, 0);
});

it('ne lance pas la génération si la modération bloque la demande', async () => {
  const { calls, send } = setup({ moderation: 'unsafe\nS1' });
  assert.equal((await send(request(payload))).status, 422);
  assert.equal(calls.length, 1);
});
