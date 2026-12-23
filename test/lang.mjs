// Всеки български надпис в кода трябва да има английски
import { readFileSync, readdirSync } from 'node:fs';
import { missing } from '../js/lang.js';
const cyr = /[А-Яа-я]/, list = new Set(), J = new URL('../js/', import.meta.url);
const lits = s => { // низовете извън коментарите
  const o = []; let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '/' && s[i + 1] === '/' && s[i - 1] !== ':') { i = s.indexOf('\n', i); if (i < 0) break; continue; }
    if (c === '/' && s[i + 1] === '*') { i = s.indexOf('*/', i) + 2; continue; }
    if (c === "'" || c === '"') { let j = i + 1; while (s[j] !== c) j += s[j] === '\\' ? 2 : 1; o.push([i, s.slice(i + 1, j)]); i = j + 1; continue; }
    if (c === '`') { let j = i + 1, d = 0; while (s[j] !== '`' || d) { if (s[j] === '\\') { j += 2; continue; } if (s[j] === '$' && s[j + 1] === '{') { d++; j += 2; continue; } if (s[j] === '}' && d) d--; j++; } o.push([i, s.slice(i + 1, j), true]); i = j + 1; continue; }
    i++;
  }
  return o;
};
const skip = new Set(['БВГДЖЗКЛМНПРСТФХЦЧШ', 'АЕИОУ', 'Български', 'Мегдан Megdan 29', ' място', 'време']), raw = [];
for (const f of readdirSync(J)) {
  if (!f.endsWith('.js') || f === 'lang.js' || f === 'dress.js' || f === 'autos.js') continue; // билбордовете, табелите и надписите по колите остават на български
  const s = readFileSync(new URL(f, J), 'utf8');
  for (const [i, x, tpl] of lits(s)) if (cyr.test(x) && !skip.has(x)) { if (tpl) raw.push(f + ': ' + x.slice(0, 70)); else list.add(/^(Първо|Второ|Трето|Четвърто|Пето|Шесто|Седмо|Осмо)$/.test(x) ? x + ' място' : x); }
}
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/<script[\s\S]*?<\/script>|<head>[\s\S]*?<\/head>/g, '');
for (const m of html.matchAll(/>([^<>]+)<|aria-label="([^"]+)"/g)) { const x = (m[1] || m[2]).trim(); if (cyr.test(x)) list.add(x); }
const no = missing([...list]);
console.log('надписи', list.size, no.length ? 'БЕЗ АНГЛИЙСКИ: ' + JSON.stringify(no) : 'всички имат английски', raw.length ? 'шаблони: ' + JSON.stringify(raw) : '');
process.exitCode = no.length ? 1 : 0;
