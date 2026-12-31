import assert from 'node:assert/strict';
import { it } from 'node:test';

import { buildPrompt, createChatWorker } from './worker.js';

const host = 'valentin-fiess.fr';
const request = (body, options = {}) => new Request(`https://${host}/api/chat`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1' },
  body: JSON.stringify(body),
  ...options,
});
const payload = { message: 'Tes expériences ?', history: [['Salut', 'Bonjour']], token: 'jeton' };
const chatUrl = 'https://api.mistral.ai/v1/chat/completions';
const guardUrl = 'https://api.mistral.ai/v1/moderations';

const setup = ({ challenge = { success: true, hostname: host, action: 'chat' },
  categoryScores = {}, rateAllowed = true, sheet, trace = false } = {}) => {
  const calls = [];
  const traces = [];
  const completion = 'data: {"choices":[{"delta":{"content":[{"type":"text","text":"Bonjour"}]}}]}\n\n'
    + 'data: {"usage":{"prompt_tokens":10,"completion_tokens":1,"total_tokens":11}}\n\ndata: [DONE]\n\n';
  const env = {
    CHAT_HOSTNAME: host,
    TURNSTILE_SECRET_KEY: 'test-secret',
    CHAT_RATE_LIMIT: { limit: async () => ({ success: rateAllowed }) },
    MISTRAL_API_KEY: 'test-key',
    MISTRAL_COORDINATOR: { getByName: () => ({ fetch: async (incoming) => {
      const input = await incoming.json();
      calls.push({ url: incoming.url, input });
      if (incoming.url === guardUrl) {
        return Response.json({ results: [{ category_scores: categoryScores }] });
      }
      assert.equal(incoming.url, chatUrl);
      return new Response(completion);
    } }) },
    DATA_URL: sheet === undefined ? undefined : 'https://example.test/sheet',
    LANGFUSE_PUBLIC_KEY: trace ? 'test-public' : undefined,
    LANGFUSE_SECRET_KEY: trace ? 'test-private' : undefined,
  };
  const worker = createChatWorker({
    corpus: {
      data: { nom: 'Valentin', experiences: 'Expérience test', projets: 'Projet test' },
      core: ['nom'],
      coreKeywords: ['salut'],
      intents: { experiences: ['experience'], projets: ['projet'] },
      prompt: ['CV : ', '\nNous sommes le ', '.\n'],
      mistral: {
        MODERATIONS_URL: guardUrl,
        CHAT_COMPLETIONS_URL: chatUrl,
        moderation_model: 'mistral-moderation-2603',
        CHAT_MODELS: { 'mistral-5-0-nano': { reasoning_effort: 'low' } },
        CHAT_OPTIONS: { stream: true, max_tokens: 2000 },
        MISTRAL_MAX_ATTEMPTS: 3,
      },
    },
    fetchImpl: async (url, options) => {
      if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
        assert.equal(options.body.get('response'), 'jeton');
        return Response.json(challenge);
      }
      if (url === env.DATA_URL) return new Response(sheet);
      if (url === 'https://cloud.langfuse.com/api/public/otel/v1/traces') {
        traces.push(JSON.parse(options.body));
        return new Response();
      }
      throw new Error('URL inattendue');
    },
  });
  return { calls, traces, send: (incoming) => worker.fetch(incoming, env, { waitUntil: () => {} }) };
};

it('serve le flux uniquement après Turnstile et la modération, avec le CV ciblé', async () => {
  const { calls, send } = setup();
  const response = await send(request(payload));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.match(response.headers.get('content-type'), /text\/event-stream/);
  assert.match(await response.text(), /Bonjour[\s\S]*\[DONE\]/);
  assert.equal(response.headers.get('x-chat-model'), 'mistral-api:mistral-5-0-nano');
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0], {
    url: guardUrl, input: { model: 'mistral-moderation-2603', input: [payload.message] },
  });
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
  const { calls, send } = setup({ categoryScores: { violence: 0.6 } });
  assert.match(await (await send(request(payload))).text(), /Je préfère ne pas répondre/);
  assert.equal(calls.length, 1);
});

it('utilise le Sheet courant, ignore source_donnees et relie la conversation dans Langfuse', async () => {
  const sheet = 'path,value\nnom,Valentin\nexperiences,Nouveau poste\nsource_donnees,Interne';
  const { calls, send, traces } = setup({ sheet, trace: true, categoryScores: { pii: 0.95 } });
  const response = await send(request({ ...payload, sessionHash: 'visiteur~discussion' }));
  await response.text();
  assert.match(calls[1].input.messages[0].content, /Nouveau poste/);
  assert.doesNotMatch(calls[1].input.messages[0].content, /Interne/);
  const spans = traces[0].resourceSpans[0].scopeSpans[0].spans;
  assert.deepEqual(spans.map(({ name }) => name), [
    'answer-question', 'moderate-message', 'retrieve-cv-context', 'generate-response',
  ]);
  assert.equal(spans[0].attributes.find(({ key }) => key === 'langfuse.session.id').value.stringValue, 'discussion');
  assert.equal(spans[3].attributes.find(({ key }) => key === 'langfuse.session.id').value.stringValue, 'discussion');
  assert.match(spans[3].attributes.find(({ key }) => key.endsWith('usage_details')).value.stringValue, /"total":11/);
});

it('injecte le JSON compact dans le prompt sans réécrire les consignes', () => {
  assert.equal(buildPrompt(['Début\n', '\nNous sommes le ', '.\n'], { nom: 'Valentin' },
    new Date('2026-03-31T23:00:00Z')), 'Début\n{"nom":"Valentin"}\nNous sommes le 1 avril 2026.\n');
});
