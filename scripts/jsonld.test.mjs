// Le JSON-LD est injecte en clair dans la coquille HTML de chaque route :
// aucun email ne doit s'y trouver, sinon la protection anti-harvest de la
// page (markdown obfusque, composant EmailProtection) serait vaine. Les
// manifestes .well-known, eux, gardent le contact en clair volontairement.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  availabilityLine,
  EMAIL_B64,
  IDENTITY,
  personDescription,
  SITE_URL,
  seoRoutes,
} from '../src/data/seo.js';
import { buildJsonLd } from './generate-agent-manifests.mjs';

const EMAIL = atob(EMAIL_B64);

describe('buildJsonLd, protection de l email', () => {
  it('ne contient aucune adresse email en clair, sur toutes les routes', () => {
    // Meme filtre que scripts/prerender.mjs : les routes sans coquille (404,
    // /justice) ne recoivent pas de JSON-LD en production.
    const prerendered = seoRoutes.filter((route) => route.prerender !== false && route.og);
    for (const route of prerendered) {
      const json = JSON.stringify(buildJsonLd(route));
      assert.ok(
        !json.includes(EMAIL),
        `la route ${route.path} fuit l'email dans son JSON-LD`,
      );
      assert.doesNotMatch(json, /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
    }
  });

  it('garde les autres champs de la personne', () => {
    const route = seoRoutes.find(({ slug }) => slug === 'legal');
    const { '@graph': graph } = buildJsonLd(route);
    const person = graph.find((node) => node['@type'] === 'Person');
    assert.equal(person.name, IDENTITY.name);
    assert.ok(person.contactPoint.url.endsWith('/contact'));
  });
});

// Les articles de blog doivent se declarer comme tels : sans BlogPosting, un
// moteur ou une IA ne sait ni quand l'article a ete ecrit ni qui l'a signe.
describe('buildJsonLd, BlogPosting des articles', () => {
  const isArticle = ({ path }) => /^\/blog\/[^/]+$/.test(path);
  const articles = seoRoutes.filter(isArticle);
  const personId = `${SITE_URL}/#person`;
  const blogPostingOf = (route) =>
    buildJsonLd(route)['@graph'].find((node) => node['@type'] === 'BlogPosting');

  it('couvre bien les articles existants', () => {
    assert.ok(articles.length >= 4, `seulement ${articles.length} article(s) detecte(s)`);
  });

  for (const route of articles) {
    it(`${route.path} porte un BlogPosting complet et coherent`, () => {
      assert.match(route.published ?? '', /^\d{4}-\d{2}-\d{2}$/, 'published manquant dans seo.js');
      const post = blogPostingOf(route);
      assert.ok(post, 'BlogPosting absent du graphe');
      assert.ok(post.headline && post.headline.length <= 110, 'headline vide ou > 110 caracteres');
      assert.equal(post.datePublished, route.published);
      assert.equal(post.dateModified, route.lastmod);
      assert.ok(post.datePublished <= post.dateModified, 'publie apres sa derniere modification');
      assert.equal(post.author['@id'], personId);
      assert.equal(post.mainEntityOfPage['@id'], `${SITE_URL}${route.path}#webpage`);
      assert.match(post.image, /^https:\/\//);
      assert.equal(post.inLanguage, 'fr-FR');
    });
  }

  it('ne pose pas de BlogPosting sur les autres pages', () => {
    for (const route of seoRoutes.filter((r) => !isArticle(r) && r.prerender !== false && r.og)) {
      assert.equal(blogPostingOf(route), undefined, `${route.path} ne doit pas etre un BlogPosting`);
    }
  });
});

// La disponibilite est un interrupteur unique (AVAILABILITY dans seo.js) : le
// jour ou elle passe a false, plus rien de « disponible » ne doit rester dans
// le JSON-LD, sinon le site dirait faux a un recruteur.
describe('disponibilite, interrupteur unique', () => {
  const open = { open: true, headline: 'Disponible immédiatement', detail: 'CDI à Montpellier (hybride)' };
  const closed = { ...open, open: false };

  it('personDescription annonce la disponibilite quand elle est ouverte', () => {
    assert.match(personDescription(open), /Disponible immédiatement/);
  });

  it('personDescription n\'en dit rien quand elle est fermee', () => {
    assert.doesNotMatch(personDescription(closed), /[Dd]isponible/);
  });

  it('availabilityLine est vide quand elle est fermee', () => {
    assert.equal(availabilityLine(closed), '');
    assert.equal(availabilityLine(open), 'Disponible immédiatement · CDI à Montpellier (hybride)');
  });

  it('le JSON-LD de la personne reprend personDescription', () => {
    const route = seoRoutes.find(({ slug }) => slug === 'home');
    const person = buildJsonLd(route)['@graph'].find((node) => node['@type'] === 'Person');
    assert.equal(person.description, personDescription());
  });
});
