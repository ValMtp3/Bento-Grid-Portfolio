// Le widget Turnstile est pilote par des callbacks Cloudflare : jeton, expiration,
// erreur, entree et sortie du mode interactif. Ces tests fixent le contrat entre
// turnstile.js et l'interface qui affiche le bandeau de verification.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// Faux DOM minimal : seule la creation du script Turnstile est exercee ici.
const scripts = [];
const createScriptStub = () => {
  const listeners = {};
  const script = {
    dataset: {},
    addEventListener(type, listener) {
      listeners[type] = listener;
    },
    removeEventListener(type) {
      delete listeners[type];
    },
    remove() {
      const index = scripts.indexOf(script);
      if (index >= 0) scripts.splice(index, 1);
    },
    emit(type) {
      listeners[type]?.();
    },
  };
  return script;
};

globalThis.window = { location: { hostname: 'localhost' } };
globalThis.document = {
  querySelector: (selector) =>
    selector.includes('data-turnstile-script') ? (scripts[0] ?? null) : null,
  createElement: () => createScriptStub(),
  head: {
    appendChild: (script) => {
      scripts.push(script);
    },
  },
};

const { renderTurnstile, resetTurnstile } = await import('./turnstile.js');

const withWarnMuted = async (callback) => {
  const original = console.warn;
  console.warn = () => {};
  try {
    return await callback();
  } finally {
    console.warn = original;
  }
};

describe('renderTurnstile', () => {
  it('recharge le script apres un echec reseau au lieu de bloquer le chat', async () => {
    delete globalThis.window.turnstile;
    const errors = [];
    const container = { value: {} };
    const tokenRef = { value: null };

    const first = renderTurnstile(container, tokenRef, {
      onError: () => errors.push('error'),
    });
    assert.equal(scripts.length, 1);
    scripts[0].emit('error');
    assert.equal(await withWarnMuted(() => first), null);
    assert.deepEqual(errors, ['error']);
    assert.equal(scripts.length, 0, 'le script en echec est retire pour permettre un nouvel essai');

    const second = renderTurnstile(container, tokenRef);
    assert.equal(scripts.length, 1);
    globalThis.window.turnstile = {
      render: () => 'widget-recharge',
    };
    scripts[0].emit('load');
    assert.equal(await second, 'widget-recharge');
  });

  it('relie les callbacks Cloudflare au jeton et aux etats de l interface', async () => {
    let options;
    globalThis.window.turnstile = {
      render: (container, renderOptions) => {
        options = renderOptions;
        return 'widget-1';
      },
    };
    const tokenRef = { value: null };
    const events = [];

    const widgetId = await renderTurnstile({ value: {} }, tokenRef, {
      appearance: 'interaction-only',
      onError: () => events.push('error'),
      onInteractive: (active) => events.push(active ? 'interactive' : 'done'),
    });

    assert.equal(widgetId, 'widget-1');
    assert.equal(options.appearance, 'interaction-only');
    assert.ok(options.sitekey, 'la cle de site doit etre transmise');

    options.callback('jeton-1');
    assert.equal(tokenRef.value, 'jeton-1');

    options['expired-callback']();
    assert.equal(tokenRef.value, null);

    tokenRef.value = 'jeton-2';
    options['error-callback']();
    assert.equal(tokenRef.value, null, 'une erreur invalide le jeton en cours');

    options['before-interactive-callback']();
    options['after-interactive-callback']();
    assert.deepEqual(events, ['error', 'interactive', 'done']);
  });

  it('signale un echec de rendu au lieu de laisser le chat bloque', async () => {
    globalThis.window.turnstile = {
      render: () => {
        throw new Error('cle de site invalide');
      },
    };
    const errors = [];

    const widgetId = await withWarnMuted(() =>
      renderTurnstile(
        { value: {} },
        { value: null },
        { onError: () => errors.push('error') },
      ),
    );

    assert.equal(widgetId, null);
    assert.deepEqual(errors, ['error']);
  });
});

describe('resetTurnstile', () => {
  it('relance le widget existant avec son identifiant', () => {
    const resets = [];
    globalThis.window.turnstile = {
      reset: (widgetId) => resets.push(widgetId),
    };

    assert.equal(resetTurnstile('widget-1'), true);
    assert.deepEqual(resets, ['widget-1']);
  });

  it('renvoie false sans widget ou si Cloudflare refuse la relance', async () => {
    globalThis.window.turnstile = undefined;
    assert.equal(resetTurnstile('widget-1'), false);
    assert.equal(resetTurnstile(null), false);

    globalThis.window.turnstile = {
      reset: () => {
        throw new Error('widget deja retire');
      },
    };
    const result = await withWarnMuted(async () => resetTurnstile('widget-1'));
    assert.equal(result, false);
  });
});
