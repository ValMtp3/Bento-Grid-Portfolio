// Le CSV public accepte des retours a la ligne dans des cellules entre guillemets.
const readCsv = (source) => {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (quoted) {
      if (character !== '"') field += character;
      else if (source[index + 1] === '"') {
        field += '"';
        index += 1;
      } else quoted = false;
    } else if (character === '"' && !field) quoted = true;
    else if (character === ',') {
      row.push(field);
      field = '';
    } else if (character === '\r' || character === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      if (character === '\r' && source[index + 1] === '\n') index += 1;
    } else field += character;
  }
  if (row.length || field) rows.push([...row, field]);
  return rows;
};

const setPath = (root, path, value) => {
  const parts = [...path.matchAll(/([^.[\]]+)|\[(\d+)\]/g)]
    .map(([, key, index]) => index === undefined ? key : Number(index));
  if (!parts.length || parts.some((key) =>
    ['__proto__', 'prototype', 'constructor'].includes(key) || (typeof key === 'number' && key > 10_000))) {
    throw new Error('Chemin CSV invalide');
  }
  let target = root;
  for (const [index, key] of parts.entries()) {
    if (Array.isArray(target) && typeof key === 'number') {
      while (target.length <= key) target.push(null);
    }
    if (index === parts.length - 1) target[key] = value;
    else {
      target[key] ??= typeof parts[index + 1] === 'number' ? [] : {};
      target = target[key];
    }
  }
};

export const parseSheet = (csv) => {
  const [headers = [], ...rows] = readCsv(csv);
  const pathIndex = headers.indexOf('path');
  const frenchPathIndex = headers.indexOf('chemin');
  const valueIndex = headers.includes('value') ? headers.indexOf('value') : headers.indexOf('valeur');
  if ((pathIndex < 0 && frenchPathIndex < 0) || valueIndex < 0) throw new Error('Colonnes CSV absentes');

  const result = {};
  for (const row of rows) {
    const path = (row[pathIndex] || row[frenchPathIndex] || '').trim();
    if (!path || row[valueIndex] === undefined) continue;
    const cell = row[valueIndex].trim();
    let value = cell;
    if (cell.startsWith('{') || cell.startsWith('[')) {
      try { value = JSON.parse(cell); } catch { /* Le Space conserve les valeurs textuelles invalides. */ }
    }
    setPath(result, path, value);
  }
  if (!Object.keys(result).length) throw new Error('CSV vide');
  return result;
};

export const loadRemoteData = async (url, fetchImpl) => {
  const response = await fetchImpl(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error('Source CV indisponible');
  const type = response.headers.get('Content-Type') || '';
  return type.includes('json') || url.endsWith('.json') ? response.json() : parseSheet(await response.text());
};
