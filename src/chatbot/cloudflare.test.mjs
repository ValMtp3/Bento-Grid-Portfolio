import assert from 'node:assert/strict';
import { it } from 'node:test';

import { streamCloudflareResponse } from './cloudflare.js';

it('transmet le jeton et reconstitue un flux coupé, avec le nom du modèle', async () => {
  const updates = [];
  let model;
  const text = await streamCloudflareResponse({
    message: 'Salut',
    history: [],
    turnstileToken: 'une-fois',
    onUpdate: (value) => updates.push(value),
    onModel: (value) => { model = value; },
    fetchImpl: async (path, options) => {
      assert.equal(path, '/api/chat');
      assert.deepEqual(JSON.parse(options.body), {
        message: 'Salut', history: [], token: 'une-fois',
      });
      return new Response(new ReadableStream({
        start(controller) {
          for (const chunk of [
            'data: {"response":"Bon',
            'jour"}\r\n\r\ndata: {"choices":[{"delta":{"content":" !"}}]}\n\n',
            'data: [DONE]\n\n',
          ]) controller.enqueue(new TextEncoder().encode(chunk));
          controller.close();
        },
      }), { headers: { 'X-Chat-Model': 'workers-ai:llama-3.3' } });
    },
  });
  assert.equal(text, 'Bonjour !');
  assert.deepEqual(updates, ['Bonjour', 'Bonjour !']);
  assert.equal(model, 'workers-ai:llama-3.3');
});

it('signale un flux interrompu sans confirmation de fin', async () => {
  await assert.rejects(streamCloudflareResponse({
    onUpdate: () => {},
    fetchImpl: async () => new Response('data: {"response":"Bonjour"}\n\n'),
  }), /incomplète/);
});
