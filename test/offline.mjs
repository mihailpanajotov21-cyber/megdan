// Всеки модул, който играта зарежда, и всяка картинка от icons/ да е в списъка на sw.js: иначе без интернет тя не тръгва
import fs from 'node:fs';
import path from 'node:path';
const sw = fs.readFileSync('sw.js', 'utf8'),
  has = new Set([...sw.slice(sw.indexOf('const FILES'), sw.indexOf('};')).matchAll(/^ {2}"([^"]+)":/gm)].map(m => m[1])),
  seen = new Set(),
  bad = [];
const walk = f => {
  if (seen.has(f) || !fs.existsSync(f)) return;
  seen.add(f);
  if (!has.has(f)) bad.push(f);
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) walk(path.posix.join(path.posix.dirname(f), m[1]));
};
walk('js/main.js');
for (const d of ['icons/b', 'icons/p', 'icons/c', 'icons/ride']) if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) if (!has.has(`${d}/${f}`)) bad.push(`${d}/${f}`);
if (bad.length) {
  console.log('без интернет липсват:', bad.join(' '));
  process.exit(1);
}
console.log(`без интернет: ${seen.size} модула и картинките са в sw.js`);
