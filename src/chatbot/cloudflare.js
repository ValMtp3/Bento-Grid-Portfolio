import { TIMEOUT_MESSAGE } from './gradio.js';

const CHATBOT_API_URL = '/api/chat';
const TIMEOUT_MS = 60_000;
const CHAT_MODEL_NAME = /^(?:workers-ai:|mistral-api:)[a-z0-9][a-z0-9._-]{0,38}$/i;

export const streamCloudflareResponse = async ({
  message,
  history = [],
  sessionHash,
  turnstileToken,
  onUpdate,
  onModel = () => {},
  signal,
  fetchImpl = (...args) => globalThis.fetch(...args),
}) => {
  const timeout = new AbortController();
  const requestSignal = signal ? AbortSignal.any([signal, timeout.signal]) : timeout.signal;
  let timer;
  const renewTimeout = () => {
    clearTimeout(timer);
    timer = setTimeout(() => timeout.abort(), TIMEOUT_MS);
  };

  renewTimeout();
  try {
    const response = await fetchImpl(CHATBOT_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        history: history.map(([question, answer]) => [question.slice(0, 1000), answer.slice(0, 2000)]),
        sessionHash,
        token: turnstileToken,
      }),
      signal: requestSignal,
    });
    if (!response.ok) {
      const error = new Error(`Erreur HTTP ${response.status}`);
      error.status = response.status;
      error.backend = 'cloudflare';
      throw error;
    }
    if (!response.body) throw new Error('Flux Cloudflare absent');

    const model = response.headers.get('X-Chat-Model');
    let remaining = '';
    let content = '';
    let complete = false;
    const readEvent = (block) => {
      const data = block.split(/\r?\n/)
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trimStart())
        .join('\n');
      if (!data) return;
      if (data === '[DONE]') {
        complete = true;
        return;
      }
      const part = JSON.parse(data);
      if (part.error) throw new Error('Erreur retournée par Workers AI');
      const text = part.choices?.[0]?.delta?.content ?? part.response;
      if (typeof text === 'string' && text) {
        content += text;
        onUpdate(content);
      }
    };

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    try {
      while (!complete) {
        const { value, done } = await reader.read();
        if (done) break;
        renewTimeout();
        const blocks = (remaining + decoder.decode(value, { stream: true })).split(/\r?\n\r?\n/);
        remaining = blocks.pop();
        for (const block of blocks) {
          readEvent(block);
          if (complete) break;
        }
      }
      remaining += decoder.decode();
      if (!complete && remaining.trim()) readEvent(remaining);
    } finally {
      void reader.cancel().catch(() => {});
      reader.releaseLock();
    }
    if (!complete) throw new Error('Réponse incomplète de Workers AI');
    if (!content.trim()) throw new Error('Réponse vide');
    if (model && CHAT_MODEL_NAME.test(model)) onModel(model);
    return content;
  } catch (error) {
    if (timeout.signal.aborted) throw new Error(TIMEOUT_MESSAGE);
    throw error;
  } finally {
    clearTimeout(timer);
  }
};
