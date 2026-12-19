// Porte d'attente du jeton Turnstile : le handler ne refuse plus un message
// quand la verification n'est pas encore prete, il attend qu'un jeton arrive.
// Ces tests fixent les cas limites : jeton deja la, arrive plus tard, attente
// interrompue par le visiteur, et plusieurs attentes servies ensemble.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createTokenGate } from './tokenGate.js';

describe('createTokenGate', () => {
  it('rend tout de suite le jeton deja disponible', async () => {
    const gate = createTokenGate();
    gate.update('jeton-pret');

    assert.equal(await gate.wait(), 'jeton-pret');
  });

  it('attend un jeton qui arrive plus tard sans se laisser distraire par un vide', async () => {
    const gate = createTokenGate();
    const waiting = gate.wait();

    gate.update(null);
    gate.update('');

    let settled = false;
    void waiting.then(() => {
      settled = true;
    });
    await Promise.resolve();
    assert.equal(settled, false, 'un jeton vide ne doit pas debloquer le message');

    gate.update('jeton-valide');
    assert.equal(await waiting, 'jeton-valide');
  });

  it('sert tous les appelants en attente avec le meme jeton', async () => {
    const gate = createTokenGate();
    const first = gate.wait();
    const second = gate.wait();

    gate.update('jeton-partage');

    assert.deepEqual(await Promise.all([first, second]), [
      'jeton-partage',
      'jeton-partage',
    ]);
  });

  it('libere l attente sur demande d arret avant meme de commencer', async () => {
    const gate = createTokenGate();
    const controller = new AbortController();
    controller.abort();

    assert.equal(await gate.wait({ signal: controller.signal }), null);
  });

  it('libere l attente si le visiteur arrete la generation en cours', async () => {
    const gate = createTokenGate();
    const controller = new AbortController();
    const waiting = gate.wait({ signal: controller.signal });

    controller.abort();
    assert.equal(await waiting, null);

    // Un jeton qui arrive apres l'abandon ne doit pas relancer l'envoi.
    gate.update('jeton-tardif');
    assert.equal(await waiting, null);
  });
});
