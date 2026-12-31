import { createMistralClient } from './mistral.js';
import { forwardMistralStream, singleMessage } from './mistral-stream.js';
import { loadRemoteData } from './sheet.js';
import { createTrace } from './tracing.js';

const TURNSTILE_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const MAX_BODY_BYTES = 48_000;
const MAX_QUESTION_CHARS = 1000;
const MAX_ANSWER_HISTORY_CHARS = 2000;
const MAX_HISTORY_PAIRS = 4;
const MAX_HISTORY_CHARS = 6000;

const errorResponse = (status, error, headers = {}) =>
  Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

const readJson = async (request) => {
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError('Corps absent');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let body = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) return JSON.parse(body + decoder.decode());
      bytes += value.byteLength;
      if (bytes > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new RangeError('Corps trop grand');
      }
      body += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
};

const validPayload = (payload) =>
  typeof payload?.message === 'string' &&
  payload.message.trim().length > 0 &&
  Array.from(payload.message).length <= MAX_QUESTION_CHARS &&
  typeof payload.token === 'string' &&
  payload.token.length > 0 &&
  payload.token.length <= 2048 &&
  Array.isArray(payload.history) &&
  payload.history.length <= MAX_HISTORY_PAIRS &&
  payload.history.every((pair) =>
    Array.isArray(pair) && pair.length === 2 && pair.every((value) => typeof value === 'string'));

const compileKeywords = (keywords) =>
  keywords.map((word) => new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));

const makeContextSelector = ({ core, coreKeywords, intents }) => {
  const sections = Object.entries(intents)
    .map(([section, keywords]) => [section, compileKeywords(keywords)]);
  const coreMatchers = compileKeywords(coreKeywords);

  return (message, data) => {
    const query = message.normalize('NFD').replace(/[^\x00-\x7F]/g, '').toLowerCase();
    const top = sections
      .filter(([section]) => Object.hasOwn(data, section))
      .map(([section, matchers]) => [section, matchers.filter((matcher) => matcher.test(query)).length])
      .filter(([, score]) => score > 0)
      .sort(([, left], [, right]) => right - left)
      .slice(0, 2)
      .map(([section]) => section);
    const selected = top.length || coreMatchers.some((matcher) => matcher.test(query))
      ? new Set([...core, ...top])
      : new Set(Object.keys(data));
    return Object.fromEntries(Object.entries(data).filter(([section]) =>
      section !== 'source_donnees' && selected.has(section)));
  };
};

const dateInParis = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' });

export const buildPrompt = ([beforeData, beforeDate, end], context, date = new Date()) =>
  `${beforeData}${JSON.stringify(context)}${beforeDate}${dateInParis.format(date).replace(/^1er /, '1 ')}${end}`;

const buildModelHistory = (history) => {
  const toMessage = (role, value, limit) => ({
    role,
    content: Array.from(value).slice(0, limit).join('').split('<small', 1)[0].trimEnd(),
  });
  const messages = history.flatMap(([question, answer]) => [
    toMessage('user', question, MAX_QUESTION_CHARS),
    toMessage('assistant', answer, MAX_ANSWER_HISTORY_CHARS),
  ]).filter(({ content }) => content).slice(-8);
  let characters = messages.reduce((total, { content }) => total + Array.from(content).length, 0);
  while (messages.length && (messages[0].role !== 'user' || characters > MAX_HISTORY_CHARS)) {
    characters -= Array.from(messages.shift().content).length;
  }
  return messages;
};

const sseResponse = (stream, model) => {
  const headers = { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store' };
  if (model) headers['X-Chat-Model'] = `mistral-api:${model}`;
  return new Response(stream, { headers });
};

export const createChatWorker = ({ corpus, fetchImpl = (...args) => globalThis.fetch(...args) }) => {
  const contextFor = makeContextSelector(corpus);
  let dataCache = corpus.data;
  let refreshAfter = 0;
  const loadData = async (env) => {
    if (!env.DATA_URL || Date.now() < refreshAfter) return dataCache;
    try {
      dataCache = await loadRemoteData(env.DATA_URL, fetchImpl);
      refreshAfter = Date.now() + 300_000;
    } catch {
      // On conserve le dernier CV connu au lieu de retenter pour chaque message.
      refreshAfter = Date.now() + 60_000;
    }
    return dataCache;
  };

  return {
    async fetch(request, env, ctx) {
      const { pathname, hostname } = new URL(request.url);
      if (pathname !== '/api/chat') return errorResponse(404, 'not_found');
      if (request.method !== 'POST') return errorResponse(405, 'method_not_allowed', { Allow: 'POST' });
      if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
        return errorResponse(415, 'content_type');
      }

      const deadline = Date.now() + 85_000;
      let trace;
      try {
        const ip = request.headers.get('CF-Connecting-IP');
        const { success: allowed } = await env.CHAT_RATE_LIMIT.limit({ key: ip || 'unknown' });
        if (!allowed) return errorResponse(429, 'rate_limited', { 'Retry-After': '60' });

        let payload;
        try {
          payload = await readJson(request);
        } catch (error) {
          return error instanceof RangeError
            ? errorResponse(413, 'body_too_large')
            : errorResponse(400, 'invalid_input');
        }
        if (!validPayload(payload)) return errorResponse(400, 'invalid_input');
        if (!env.TURNSTILE_SECRET_KEY) return errorResponse(502, 'unavailable');

        const body = new URLSearchParams({
          secret: env.TURNSTILE_SECRET_KEY,
          response: payload.token,
        });
        if (ip) body.set('remoteip', ip);
        const verification = await fetchImpl(TURNSTILE_URL, {
          method: 'POST',
          body,
          signal: AbortSignal.timeout(5000),
        });
        if (!verification.ok) return errorResponse(502, 'unavailable');
        const challenge = await verification.json();
        if (challenge.success !== true || challenge.hostname !== env.CHAT_HOSTNAME ||
          hostname !== env.CHAT_HOSTNAME || challenge.action !== 'chat') {
          return errorResponse(403, 'verification_required');
        }

        if (!env.MISTRAL_API_KEY) return errorResponse(502, 'unavailable');
        const { mistral: config, prompt } = corpus;
        const coordinator = env.MISTRAL_COORDINATOR.getByName('portfolio-chatbot');
        const client = createMistralClient({
          apiKey: env.MISTRAL_API_KEY,
          config,
          deadline,
          fetchImpl: (url, options) => coordinator.fetch(new Request(url, options)),
        });
        const { message, history } = payload;
        const sessionHash = typeof payload.sessionHash === 'string' ? payload.sessionHash.slice(0, 1000) : '';
        trace = createTrace(env, ctx, fetchImpl, sessionHash, message);
        const moderation = trace.start('moderate-message', 'guardrail', message);
        const flagged = await client.moderate(message);
        moderation({ output: { flagged }, 'metadata.model': config.moderation_model });
        if (flagged) {
          const reply = 'Je préfère ne pas répondre à ce message. Essayons autre chose, sur mon parcours par exemple ! 😊';
          trace.finish(reply, undefined, 'moderation_flagged');
          return sseResponse(singleMessage(reply));
        }

        const retrieval = trace.start('retrieve-cv-context', 'retriever');
        const context = contextFor(message, await loadData(env));
        retrieval({ 'metadata.sections': Object.keys(context) });
        const messages = [
          { role: 'system', content: buildPrompt(prompt, context) },
          ...buildModelHistory(history),
          { role: 'user', content: message },
        ];
        const generation = trace.start('generate-response', 'generation', messages);
        const attempts = [];
        const { response, model, status } = await client.openChat(messages, attempts).catch(() => ({}));
        if (!response?.body) {
          const reply = status === 429 ? config.RATE_LIMIT_MESSAGE : config.GENERIC_API_ERROR_MESSAGE;
          generation({ level: 'ERROR', 'metadata.model_attempts': attempts });
          trace.finish(reply, 'ERROR', status ? `HTTP ${status}` : 'Requête Mistral échouée');
          return sseResponse(singleMessage(reply));
        }

        const stream = forwardMistralStream(response.body, ({ output, usage, finishReason, firstToken, level, status }) => {
          generation({
            output,
            level,
            status_message: status,
            'model.name': model,
            'model.parameters': { ...config.CHAT_OPTIONS, ...config.CHAT_MODELS[model] },
            'metadata.model_attempts': attempts,
            'metadata.history_length': messages.length - 2,
            'metadata.finish_reason': finishReason,
            'metadata.provider_usage': usage,
            completion_start_time: firstToken,
            usage_details: usage ? { input: usage.prompt_tokens, output: usage.completion_tokens, total: usage.total_tokens } : undefined,
          });
          trace.finish(output, level, status);
        });
        return sseResponse(stream, model);
      } catch {
        // Les erreurs du fournisseur peuvent contenir la requete ou des donnees privees.
        trace?.finish(undefined, 'ERROR', 'Service indisponible');
        return errorResponse(502, 'unavailable');
      }
    },
  };
};
