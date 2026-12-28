// Всеки български надпис в кода трябва да има превод на всички езици
import { readFileSync, readdirSync } from 'node:fs';
import { missing, extra, words, LANGS } from '../js/lang.js';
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
const skip = new Set(['Български', 'Пети Sixth Gear 29', ' място', 'време']), raw = [];
for (const f of readdirSync(J)) {
  if (['stats.js', 'speed.js', 'units.js'].includes(f)) continue; // статистиката и тестът за бавен телефон са само за собственика и са само на български
  if (!f.endsWith('.js') || f === 'lang.js' || f === 'dress.js' || f === 'autos.js' || LANGS.some(([v]) => f === v + '.js')) continue; // билбордовете, табелите и надписите по колите остават на български
  const s = readFileSync(new URL(f, J), 'utf8');
  for (const [i, x, tpl] of lits(s)) if (cyr.test(x) && !skip.has(x)) { if (tpl) raw.push(f + ': ' + x.slice(0, 70)); else list.add(/^(Първо|Второ|Трето|Четвърто|Пето|Шесто|Седмо|Осмо)$/.test(x) ? x + ' място' : x); }
}
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/<script[\s\S]*?<\/script>|<head>[\s\S]*?<\/head>/g, '');
for (const m of html.matchAll(/>([^<>]+)<|aria-label="([^"]+)"/g)) { const x = (m[1] || m[2]).trim(); if (cyr.test(x)) list.add(x); }
let bad = 0;
for (const [v, n] of LANGS.slice(1)) {
  const no = missing([...list], v), old = extra(v);
  bad += no.length + old.length;
  console.log(n, 'надписи', list.size, no.length ? 'БЕЗ ПРЕВОД ИЛИ С ДРУГИ СТОЙНОСТИ: ' + JSON.stringify(no) : 'всички имат превод', old.length ? 'излишни: ' + JSON.stringify(old) : '');
}
// Буквите, които ги няма в шрифтовете (fonts.css), излизат с друг шрифт и личат: например „œ“
const has = [...readFileSync(new URL('../fonts.css', import.meta.url), 'utf8').matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/g)].map(m => [parseInt(m[1], 16), parseInt(m[2] || m[1], 16)]);
for (const [v, n] of LANGS.slice(1)) {
  const odd = new Set(Object.values(words(v)).flatMap(s => [...s]).filter(c => !has.some(([a, b]) => c.codePointAt(0) >= a && c.codePointAt(0) <= b)));
  if (odd.size) { bad++; console.log(n, 'букви, които ги няма в шрифта:', [...odd].join(' ')); }
}
if (raw.length) console.log('шаблони: ' + JSON.stringify(raw));
process.exitCode = bad ? 1 : 0;
await import('./where.mjs'); // и на какъв език започва нов играч
