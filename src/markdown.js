import { isHostOf } from './urlHost.js';

// Convertisseur Markdown -> HTML minimal, sans dependance.
//
// Pourquoi maison plutot qu'une librairie : l'entree est exclusivement le
// contenu de src/data/agent-content.js, ecrit par nous. Le sous-ensemble
// Markdown utilise (titres, paragraphes, listes, liens, gras, code en ligne,
// blocs de code et tableaux) reste petit. Ajouter markdown-it (et ses
// dependances) pour ca serait payer une dependance sans en avoir besoin.
//
// Deux consommateurs, une seule sortie :
//   - les vues Vue /about, /contact, /privacy ;
//   - scripts/prerender.mjs, pour le HTML lisible sans JavaScript.
// C'est ce partage qui garantit que la page et son jumeau .md ne divergent pas.
//
// SECURITE : le HTML de l'entree est echappe AVANT toute generation de balise.
// Aucune balise presente dans la source Markdown ne survit, donc le resultat
// est sur a poser dans un v-html meme si la source venait a changer de main.

const escapeHtml = (value) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// Les adresses email ne sortent jamais en clair dans le HTML : les harvesters
// de spam les recuperent telles quelles dans les pages. Forme affichee :
// « x [at] y [point] z », lisible par un humain, inutilisable par un bot.
// Les jumeaux Markdown servis aux agents (llms.txt, *.md, .well-known) ne
// passent pas par renderMarkdown : ils gardent l'adresse en clair, c'est le
// choix de design du site pour les agents IA.
const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

export const obfuscateEmails = (text) =>
  text.replace(EMAIL_PATTERN, (email) => {
    const [local, domain] = email.split('@');
    const dot = domain.lastIndexOf('.');
    // Seul le point du TLD est masque : la partie locale garde ses points,
    // l'adresse reconstituee reste lisible pour un humain.
    return `${local} [at] ${domain.slice(0, dot)} [point] ${domain.slice(dot + 1)}`;
  });

// Schemas autorises dans un href. Tout le reste -- javascript:, data:, vbscript:
// -- est refuse et rendu comme du texte.
//
// Aujourd'hui la source est src/data/agent-content.js, un fichier de code
// versionne : aucune URL hostile ne peut y arriver. Cette allowlist protege le
// jour ou ce convertisseur servira un contenu moins maitrise, ou l'echappement
// HTML seul ne suffirait plus : escapeHtml ne touche pas au schema d'une URL,
// donc `javascript:alert(1)` traverserait intact jusqu'a l'attribut href.
export const isSafeHref = (href) =>
  /^(https?:|mailto:)/i.test(href) || href.startsWith('/') || href.startsWith('#');

// Les liens externes recoivent rel="noopener noreferrer" : sans lui, la page
// ouverte garde une reference vers celle-ci via window.opener.
const renderLink = (label, href) => {
  if (!isSafeHref(href)) {
    // Le lien est neutralise, pas efface : masquer silencieusement le libelle
    // ferait disparaitre du contenu sans que personne ne s'en apercoive.
    return `${label} (lien ignoré)`;
  }

  const isExternal = /^https?:\/\//i.test(href) && !isHostOf(href, 'valentin-fiess.fr');
  const attributes = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
  return `<a href="${href}"${attributes}>${label}</a>`;
};

// Applique les marques de niveau ligne. L'ordre compte : le code littéral est
// traite en dernier pour que son contenu ne soit pas re-interprete. Les emails
// sont obfusses juste apres l'echappement, avant les liens : un éventuel
// [label](mailto:x@y.z) voit son href casse par les espaces et tombe en texte
// brut au lieu de fuiter l'adresse dans un attribut href.
const renderInline = (text) => {
  let html = obfuscateEmails(escapeHtml(text));
  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => renderLink(label, href));
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  return html;
};

// Blocs de code clotures (```langue ... ```). Extraits AVANT le decoupage en
// paragraphes : une ligne vide a l'interieur d'un bloc de code ne doit pas le
// couper en deux. Un bloc jamais referme n'est pas extrait : il reste du texte
// plutot que d'avaler tout le reste du document.
const FENCE = /^```([A-Za-z0-9_+-]*)[ \t]*\n([\s\S]*?)\n```[ \t]*$/gm;
const CODE_PLACEHOLDER = /^\u0000CODE(\d+)\u0000$/;

// Le contenu d'un bloc de code est echappe et jamais interprete en Markdown. Les
// emails y sont obfusques comme partout ailleurs : la regle anti-harvest ne
// fait pas d'exception pour le code.
const renderCodeBlock = ({ lang, code }) =>
  `<pre tabindex="0"><code${lang ? ` class="language-${lang}"` : ''}>${obfuscateEmails(escapeHtml(code))}</code></pre>`;

// Tableaux (syntaxe GFM). Un pipe litteral s'ecrit \|.
const SEPARATOR_CELL = /^:?-+:?$/;

const splitTableRow = (line) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .replace(/\\\|/g, '\u0001')
    .split('|')
    .map((cell) => cell.replace(/\u0001/g, '|').trim());

const alignmentOf = (cell) => {
  if (cell.startsWith(':') && cell.endsWith(':')) return 'center';
  if (cell.endsWith(':')) return 'right';
  return null;
};

// Renvoie le HTML du tableau, ou null si le bloc n'en est pas un : sans ligne
// de separation (|---|---|), il reste un paragraphe.
const renderTable = (lines) => {
  if (lines.length < 2 || !lines.every((line) => line.includes('|'))) return null;

  const header = splitTableRow(lines[0]);
  const separator = splitTableRow(lines[1]);
  if (separator.length !== header.length || !separator.every((cell) => SEPARATOR_CELL.test(cell))) {
    return null;
  }

  const aligns = separator.map(alignmentOf);
  const attr = (index) => (aligns[index] ? ` data-align="${aligns[index]}"` : '');
  const cells = (row, tag, scope) =>
    header
      .map((_, index) => `<${tag}${scope}${attr(index)}>${renderInline(row[index] ?? '')}</${tag}>`)
      .join('');

  const head = `<thead><tr>${cells(header, 'th', ' scope="col"')}</tr></thead>`;
  const body = lines
    .slice(2)
    .map((line) => `<tr>${cells(splitTableRow(line), 'td', '')}</tr>`)
    .join('');

  // Conteneur focusable : un tableau large defile au clavier sur mobile.
  return `<div class="doc-table-scroll" tabindex="0"><table>${head}<tbody>${body}</tbody></table></div>`;
};

// Le rendu est volontairement sans classes : chaque vue habille le resultat via
// une classe parente, ce qui evite de dupliquer la charte dans ce fichier.
export const renderMarkdown = (markdown) => {
  if (typeof markdown !== 'string' || markdown.trim() === '') {
    return '';
  }

  const codeBlocks = [];
  const withoutFences = markdown.replace(FENCE, (_, lang, code) => {
    codeBlocks.push({ lang, code });
    return `\n\n\u0000CODE${codeBlocks.length - 1}\u0000\n\n`;
  });

  const blocks = withoutFences.trim().split(/\n{2,}/);
  const html = [];

  for (const block of blocks) {
    const lines = block.split('\n');

    const placeholder = block.match(CODE_PLACEHOLDER);
    if (placeholder) {
      html.push(renderCodeBlock(codeBlocks[Number(placeholder[1])]));
      continue;
    }

    const heading = block.match(/^(#{2,4})\s+(.+)$/);
    if (heading && lines.length === 1) {
      const level = heading[1].length;
      html.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
      continue;
    }

    // Listes a puces et listes numerotees. Le meme traitement s'applique aux
    // deux : seuls le marqueur reconnu et la balise produite changent.
    const listKinds = [
      { marker: /^[-*]\s+/, tag: 'ul' },
      { marker: /^\d+\.\s+/, tag: 'ol' },
    ];

    const kind = listKinds.find(({ marker }) => marker.test(lines[0]));
    if (kind && lines.every((line) => kind.marker.test(line) || /^\s+/.test(line))) {
      // Une puce peut courir sur plusieurs lignes : on recolle avant de rendre,
      // sinon la continuation devient un item vide.
      const items = [];
      for (const line of lines) {
        if (kind.marker.test(line)) {
          items.push(line.replace(kind.marker, ''));
        } else if (items.length > 0) {
          items[items.length - 1] += ` ${line.trim()}`;
        }
      }
      if (items.length > 0) {
        html.push(
          `<${kind.tag}>${items.map((item) => `<li>${renderInline(item)}</li>`).join('')}</${kind.tag}>`,
        );
        continue;
      }
    }

    const table = renderTable(lines);
    if (table) {
      html.push(table);
      continue;
    }

    // Tout bloc non reconnu est rendu en texte : l'ignorer masquerait du contenu.
    html.push(`<p>${renderInline(lines.join(' '))}</p>`);
  }

  return html.join('\n');
};
