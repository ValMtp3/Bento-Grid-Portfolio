const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const createMistralClient = ({ apiKey, config, fetchImpl }) => {
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
  };

  const post = async (url, payload, timeout) => {
    for (let attempt = 0; attempt < config.MISTRAL_MAX_ATTEMPTS; attempt += 1) {
      const response = await fetchImpl(url, {
        method: 'POST',
        headers: payload.stream ? { ...headers, Accept: 'text/event-stream' } : headers,
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeout),
      });

      const limit = response.headers.get('x-ratelimit-limit-req-minute');
      if (response.status !== 429 || (limit?.trim() && Number(limit) === 0)
        || attempt === config.MISTRAL_MAX_ATTEMPTS - 1) return response;

      const header = response.headers.get('Retry-After');
      const seconds = header?.trim() ? Number(header) : Number.NaN;
      const delay = Number.isFinite(seconds)
        ? Math.max(0, Math.min(seconds, config.MISTRAL_RETRY_MAX_DELAY_SECONDS))
        : config.MISTRAL_RETRY_BASE_DELAY_SECONDS * (attempt + 1);
      if (response.body) await response.body.cancel();
      await sleep(delay * 1000);
    }
  };

  return {
    async moderate(message) {
      let response;
      try {
        response = await post(config.MODERATIONS_URL, {
          model: config.moderation_model,
          input: [message],
        }, 30_000);
      } catch {
        return false;
      }
      if (!response.ok) {
        if (response.body) await response.body.cancel();
        return false;
      }
      const result = await response.json();
      return Object.entries(result.results?.[0]?.category_scores ?? {})
        .some(([category, score]) => category !== 'pii' && score > 0.5);
    },
    async openChat(messages, attempts = []) {
      let status;
      for (const [model, options] of Object.entries(config.CHAT_MODELS)) {
        const attempt = { model };
        attempts.push(attempt);
        const response = await post(config.CHAT_COMPLETIONS_URL, {
          model,
          messages,
          ...config.CHAT_OPTIONS,
          ...options,
        }, 60_000);
        status = response.status;
        attempt.status = status;
        if (status === 200) return { response, model, status };
        if (response.body) await response.body.cancel();
        if (!config.FALLBACK_STATUS_CODES.includes(status)) break;
      }
      return { status };
    },
  };
};
