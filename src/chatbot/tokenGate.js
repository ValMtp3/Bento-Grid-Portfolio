// Porte d'attente du jeton Turnstile.
//
// Le handler ne refuse plus un message quand le jeton manque : il attend.
// Cette porte sert les attentes des que Cloudflare pose un jeton non vide, et
// les libere avec `null` si le visiteur arrete la generation. Une attente
// terminee ne peut pas etre resolue une seconde fois par un jeton tardif.

export const createTokenGate = () => {
  let token = null;
  const waiters = new Set();

  return {
    update(next) {
      token = next || null;
      if (!token) return;
      for (const waiter of [...waiters]) waiter(token);
    },

    wait({ signal } = {}) {
      if (token) return Promise.resolve(token);
      if (signal?.aborted) return Promise.resolve(null);

      return new Promise((resolve) => {
        const settle = (value) => {
          waiters.delete(waiter);
          signal?.removeEventListener('abort', onAbort);
          resolve(value);
        };
        const waiter = (value) => settle(value);
        const onAbort = () => settle(null);
        waiters.add(waiter);
        signal?.addEventListener('abort', onAbort, { once: true });
      });
    },
  };
};
