const id = (size) => Array.from(
  crypto.getRandomValues(new Uint8Array(size)),
  (byte) => byte.toString(16).padStart(2, '0'),
).join('');
const unixNano = () => String(BigInt(Date.now()) * 1_000_000n);
const identifier = (value) => value?.replace(/[^A-Za-z0-9._-]/g, '').slice(0, 200);

const attribute = ([key, value]) => ({
  key,
  value: Array.isArray(value) && key === 'langfuse.trace.tags'
    ? { arrayValue: { values: value.map((tag) => ({ stringValue: tag })) } }
    : { stringValue: typeof value === 'string' ? value : JSON.stringify(value) },
});

export const createTrace = (env, ctx, fetchImpl, sessionHash, message) => {
  const { LANGFUSE_PUBLIC_KEY: publicKey, LANGFUSE_SECRET_KEY: secretKey } = env;
  if (!ctx || !publicKey || !secretKey) return { start: () => () => {}, finish: () => {} };

  const separator = sessionHash.indexOf('~');
  const visitor = separator === -1 ? undefined : identifier(sessionHash.slice(0, separator));
  const session = identifier(sessionHash.slice(separator + 1)) || (!visitor ? identifier(sessionHash) : undefined);
  const traceId = id(16);
  const rootId = id(8);
  const spans = [];
  const started = unixNano();
  const prefix = 'langfuse.observation.';
  const traceAttributes = {
    'langfuse.trace.name': 'portfolio-chatbot',
    'langfuse.trace.tags': ['portfolio-chatbot', session ? 'declared-session' : 'anonymous'],
    'langfuse.user.id': visitor,
    'langfuse.session.id': session,
    'langfuse.release': env.LANGFUSE_RELEASE,
    'langfuse.environment': env.LANGFUSE_TRACING_ENVIRONMENT,
  };
  let finished = false;
  const span = (spanId, name, startTimeUnixNano, attributes, parentSpanId) => ({
    traceId, spanId, parentSpanId, name, startTimeUnixNano, endTimeUnixNano: unixNano(), kind: 1,
    attributes: Object.entries(attributes).filter(([, value]) => value !== undefined).map(attribute),
  });

  return {
    start(name, type, input) {
      const start = unixNano();
      return (details = {}) => spans.push(span(id(8), name, start, {
        ...traceAttributes,
        [`${prefix}type`]: type,
        [`${prefix}input`]: input,
        ...Object.fromEntries(Object.entries(details).map(([key, value]) => [`${prefix}${key}`, value])),
      }, rootId));
    },
    finish(output, level, status) {
      if (finished) return;
      finished = true;
      spans.unshift(span(rootId, 'answer-question', started, {
        ...traceAttributes,
        [`${prefix}input`]: message,
        [`${prefix}output`]: output,
        [`${prefix}level`]: level,
        [`${prefix}status_message`]: status,
      }));
      const base = (env.LANGFUSE_BASE_URL || 'https://cloud.langfuse.com').replace(/\/+$/, '');
      ctx.waitUntil(fetchImpl(`${base}/api/public/otel/v1/traces`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${btoa(`${publicKey}:${secretKey}`)}`,
        },
        body: JSON.stringify({ resourceSpans: [{
          resource: { attributes: [attribute(['service.name', 'portfolio-chatbot'])] },
          scopeSpans: [{ scope: { name: 'portfolio-chatbot' }, spans }],
        }] }),
        signal: AbortSignal.timeout(10_000),
      }).then(async (response) => {
        if (response.body) await response.body.cancel();
      }).catch(() => {}));
    },
  };
};
