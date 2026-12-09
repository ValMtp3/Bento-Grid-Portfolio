// Shaarp est un poste termine (juillet 2026 – decembre 2026, comme le CV) et
// le site annonce une recherche d'emploi. Une seule phrase au present
// (« en poste chez Shaarp », « a aujourd'hui ») contredit la pastille
// « Disponible immediatement » aux yeux d'un recruteur ou d'un agent.

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';

import { AVAILABILITY, seoRoutes } from '../src/data/seo.js';
import { buildJsonLd } from './generate-agent-manifests.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

// Fichiers qui portent du texte affiche ou lu par les agents. Les tests et
// les articles de blog dates (recit au passe) sont hors perimetre.
const listSources = (dir) =>
  readdirSync(join(ROOT, dir), { recursive: true })
    .filter((file) => /\.(js|vue)$/.test(file) && !file.includes('.test.'))
    .filter((file) => !file.startsWith('blog/'))
    .map((file) => join(dir, file));

const SOURCES = [
  ...listSources('src/data'),
  ...listSources('src/components'),
  ...listSources('src/views'),
  ...listSources('src/easter-eggs'),
];

// Formulations qui presentent un poste comme actuel.
const PRESENT_TENSE = [
  /Présent/,
  /à aujourd'hui/,
  /poste actuel/i,
  /actuellement ingénieur/i,
  /en poste/i,
  /parallèle de mon poste/i,
  /boite\s+shaarp/i,
];

describe('statut : en recherche, Shaarp au passe', () => {
  it('trouve bien des fichiers a verifier', () => {
    assert.ok(SOURCES.length > 20, `seulement ${SOURCES.length} fichiers lus`);
  });

  for (const pattern of PRESENT_TENSE) {
    it(`aucun texte ne dit « ${pattern.source} »`, () => {
      const offenders = SOURCES.filter((file) =>
        pattern.test(readFileSync(join(ROOT, file), 'utf8')),
      );
      assert.deepEqual(offenders, []);
    });
  }

  it('le JSON-LD ne declare plus Shaarp comme employeur', () => {
    const home = seoRoutes.find(({ slug }) => slug === 'home');
    const person = buildJsonLd(home)['@graph'].find((node) => node['@type'] === 'Person');
    assert.equal(person.worksFor, undefined);
  });

  it('la disponibilite annonce CDI ou freelance, comme le CV', () => {
    assert.equal(AVAILABILITY.open, true);
    assert.match(AVAILABILITY.detail, /CDI/);
    assert.match(AVAILABILITY.detail, /freelance/);
  });
});
