const encoder = new TextEncoder();
const frame = (value) => encoder.encode(`data: ${value === '[DONE]' ? value : JSON.stringify(value)}\n\n`);

const textContent = (content) => {
  if (typeof content === 'string') return content;
  return Array.isArray(content)
    ? content.flatMap((block) => typeof block === 'string' ? [block] : block?.type === 'text' ? [block.text] : [])
      .filter(Boolean).join(' ')
    : '';
};

export const singleMessage = (message) => new ReadableStream({
  start(controller) {
    controller.enqueue(frame({ response: message }));
    controller.enqueue(frame('[DONE]'));
    controller.close();
  },
});

export const forwardMistralStream = (body, finish) => {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let remainder = '';
  let output = '';
  let firstToken;
  let usage;
  let finishReason;
  let closed = false;

  const report = (level, status) => {
    if (closed) return;
    closed = true;
    finish({ output, firstToken, usage, finishReason, level, status });
  };

  return new ReadableStream({
    async pull(controller) {
      try {
        while (!closed) {
          const { value, done } = await reader.read();
          const lines = (remainder + (done ? decoder.decode() : decoder.decode(value, { stream: true })))
            .split(/\r?\n/);
          remainder = done ? '' : lines.pop();
          let delta = '';
          let complete = done;
          for (const line of lines) {
            if (!line.startsWith('data:')) continue;
            const data = line.slice(5).trim();
            if (data === '[DONE]') {
              complete = true;
              break;
            }
            let event;
            try { event = JSON.parse(data); } catch { continue; }
            usage = event.usage ?? usage;
            const choice = event.choices?.[0];
            finishReason = choice?.finish_reason ?? finishReason;
            const text = textContent(choice?.delta?.content);
            if (text && !firstToken) firstToken = new Date().toISOString();
            delta += text;
          }
          if (delta) {
            output += delta;
            controller.enqueue(frame({ response: delta }));
          }
          if (complete) {
            const emptyMessage = 'La réponse de Mistral était vide. Vous pouvez réessayer.';
            if (!output) controller.enqueue(frame({ response: emptyMessage }));
            controller.enqueue(frame('[DONE]'));
            controller.close();
            report(output ? undefined : 'WARNING', output ? undefined : 'Réponse vide');
            if (!done) void reader.cancel().catch(() => {});
          }
          if (delta || complete) return;
        }
      } catch {
        report('ERROR', 'Flux interrompu');
        controller.error(new Error('Flux Mistral interrompu'));
      }
    },
    async cancel() {
      report('WARNING', 'Flux interrompu');
      await reader.cancel();
    },
  });
};
