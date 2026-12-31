import assert from 'node:assert/strict';
import { it } from 'node:test';

import { createMistralClient } from './mistral.js';
import { parseSheet } from './sheet.js';

it('déplie le CSV comme le Space, y compris les guillemets, les listes et les sauts de ligne', () => {
  const csv = 'chemin,valeur\r\nnom,Valentin\r\nprojets[0].nom,"Une, idée"\r\n'
    + 'projets[0].description,"Ligne 1\nLigne ""2"""\r\nlangues,"[""français""]"\r\n';
  assert.deepEqual(parseSheet(csv), {
    nom: 'Valentin',
    projets: [{ nom: 'Une, idée', description: 'Ligne 1\nLigne "2"' }],
    langues: ['français'],
  });
});

it('essaie les mêmes modèles dans l’ordre et transmet exactement les options Mistral', async () => {
  const calls = [];
  const client = createMistralClient({
    apiKey: 'fixture',
    fetchImpl: async (url, options) => {
      calls.push({ url, payload: JSON.parse(options.body) });
      if (calls.length === 1) {
        return new Response(null, { status: 429, headers: { 'x-ratelimit-limit-req-minute': '0' } });
      }
      return new Response('data: [DONE]\n\n');
    },
    config: {
      CHAT_COMPLETIONS_URL: 'https://api.mistral.ai/v1/chat/completions',
      CHAT_MODELS: { 'mistral-5-0-nano': { reasoning_effort: 'low' }, 'mistral-5-0-flash': { reasoning_effort: 'low' } },
      CHAT_OPTIONS: { stream: true, safe_prompt: true, max_tokens: 2000, prompt_cache_key: 'portfolio-chatbot-cv' },
      FALLBACK_STATUS_CODES: [429],
      MISTRAL_MAX_ATTEMPTS: 3,
    },
  });
  const messages = [{ role: 'system', content: 'Exact' }, { role: 'user', content: 'Salut' }];
  const result = await client.openChat(messages);
  assert.equal(result.model, 'mistral-5-0-flash');
  assert.deepEqual(calls.map(({ payload }) => payload), [
    { model: 'mistral-5-0-nano', messages, stream: true, safe_prompt: true, max_tokens: 2000, prompt_cache_key: 'portfolio-chatbot-cv', reasoning_effort: 'low' },
    { model: 'mistral-5-0-flash', messages, stream: true, safe_prompt: true, max_tokens: 2000, prompt_cache_key: 'portfolio-chatbot-cv', reasoning_effort: 'low' },
  ]);
});

it('garde le repli du Space si la connexion de modération coupe après les en-têtes', async () => {
  const client = createMistralClient({
    apiKey: 'fixture',
    config: { MODERATIONS_URL: 'https://api.mistral.ai/v1/moderations', MISTRAL_MAX_ATTEMPTS: 3 },
    fetchImpl: async () => new Response(new ReadableStream({
      start(controller) { controller.error(new TypeError('Connexion interrompue')); },
    })),
  });
  assert.equal(await client.moderate('Question'), false);
});

it('ne programme pas de nouvelle tentative après le délai global de réponse', async () => {
  let calls = 0;
  const client = createMistralClient({
    apiKey: 'fixture',
    config: {
      CHAT_COMPLETIONS_URL: 'https://api.mistral.ai/v1/chat/completions',
      CHAT_MODELS: { 'mistral-5-0-nano': {} },
      CHAT_OPTIONS: { stream: true },
      FALLBACK_STATUS_CODES: [429],
      MISTRAL_MAX_ATTEMPTS: 3,
      MISTRAL_RETRY_MAX_DELAY_SECONDS: 10,
    },
    deadline: Date.now() + 2000,
    fetchImpl: async () => {
      calls += 1;
      return new Response(null, { status: 429, headers: { 'Retry-After': '8' } });
    },
  });
  assert.deepEqual(await client.openChat([]), { status: 429 });
  assert.equal(calls, 1);
});
