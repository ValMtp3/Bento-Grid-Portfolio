// Le convertisseur Markdown alimente /about, /blog/* et le prerendu : ses
// regles se testent ici, sans navigateur. Deux extensions couvertes en plus du
// sous-ensemble historique : les blocs de code et les tableaux.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { renderMarkdown } from './markdown.js';

describe('renderMarkdown, sous-ensemble historique', () => {
  it('rend titres, paragraphes, listes et liens', () => {
    const html = renderMarkdown('## Titre\n\nUn **mot** et `du code`.\n\n- un\n- deux\n\n1. a\n2. b');
    assert.match(html, /<h2>Titre<\/h2>/);
    assert.match(html, /<p>Un <strong>mot<\/strong> et <code>du code<\/code>\.<\/p>/);
    assert.match(html, /<ul><li>un<\/li><li>deux<\/li><\/ul>/);
    assert.match(html, /<ol><li>a<\/li><li>b<\/li><\/ol>/);
  });

  it('echappe le HTML de la source', () => {
    assert.equal(renderMarkdown('<script>alert(1)</script>'), '<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>');
  });
});

describe('renderMarkdown, blocs de code', () => {
  it('rend un bloc cloture en <pre tabindex="0"><code> avec la langue', () => {
    const html = renderMarkdown('Avant\n\n```nginx\nlisten 8099;\n```\n\nApres');
    assert.match(html, /<pre tabindex="0"><code class="language-nginx">listen 8099;<\/code><\/pre>/);
    assert.match(html, /<p>Avant<\/p>/);
    assert.match(html, /<p>Apres<\/p>/);
  });

  it('rend un bloc sans langue sans classe', () => {
    assert.match(renderMarkdown('```\nx\n```'), /<pre tabindex="0"><code>x<\/code><\/pre>/);
  });

  it('garde les lignes vides et l indentation a l interieur du bloc', () => {
    const html = renderMarkdown('```go\nfunc a() {\n\n\treturn\n}\n```');
    assert.equal(html.match(/<pre[ >]/g).length, 1, 'un seul bloc, la ligne vide ne le coupe pas');
    assert.match(html, /func a\(\) \{\n\n\treturn\n\}/);
  });

  it('echappe le HTML dans le code et ne l interprete pas en Markdown', () => {
    const html = renderMarkdown('```html\n<a href="x">**gras** [l](http://e.fr)</a>\n```');
    assert.match(html, /&lt;a href=&quot;x&quot;&gt;\*\*gras\*\* \[l\]\(http:\/\/e\.fr\)&lt;\/a&gt;/);
    assert.doesNotMatch(html, /<strong>|<a /);
  });

  it('obfusque une adresse email meme dans le code', () => {
    const html = renderMarkdown('```\nmail: jean.dupont@exemple.fr\n```');
    assert.doesNotMatch(html, /jean\.dupont@exemple\.fr/);
    assert.match(html, /jean\.dupont \[at\] exemple \[point\] fr/);
  });

  it('ne consomme pas le reste du document si la cloture manque', () => {
    const html = renderMarkdown('```\nsans fin\n\n## Titre apres');
    assert.match(html, /<h2>Titre apres<\/h2>/);
    assert.doesNotMatch(html, /<pre[ >]/);
  });
});

describe('renderMarkdown, tableaux', () => {
  const table = '| Modele | Licence |\n|---|:---:|\n| Olala | **Apache 2.0** |\n| Large 4 | poids ouverts |';

  it('rend en-tete et lignes, dans un conteneur defilant', () => {
    const html = renderMarkdown(table);
    assert.match(html, /<div class="doc-table-scroll" tabindex="0"><table>/);
    assert.match(html, /<thead><tr><th scope="col">Modele<\/th><th scope="col" data-align="center">Licence<\/th><\/tr><\/thead>/);
    assert.match(html, /<td>Olala<\/td><td data-align="center"><strong>Apache 2\.0<\/strong><\/td>/);
    assert.match(html, /<td>Large 4<\/td><td data-align="center">poids ouverts<\/td>/);
  });

  it('gere l alignement a droite et un pipe echappe', () => {
    const html = renderMarkdown('| a | b |\n|--:|---|\n| 1 \\| 2 | x |');
    assert.match(html, /<th scope="col" data-align="right">a<\/th>/);
    assert.match(html, /<td data-align="right">1 \| 2<\/td>/);
  });

  it('echappe le HTML et obfusque les emails dans les cellules', () => {
    const html = renderMarkdown('| a |\n|---|\n| <b>x</b> y@z.fr |');
    assert.doesNotMatch(html, /<b>/);
    assert.doesNotMatch(html, /y@z\.fr/);
  });

  it('ne traite pas comme tableau un bloc sans ligne de separation', () => {
    const html = renderMarkdown('| a | b |\n| 1 | 2 |');
    assert.doesNotMatch(html, /<table>/);
    assert.match(html, /<p>/);
  });
});
