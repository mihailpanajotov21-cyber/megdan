// Събират ли се текстовете за Google Play: заглавие до 30 знака, кратко до 80, пълно до 4000. node test/listing.mjs
import { readFileSync } from 'node:fs';
import { LANGS } from '../js/lang.js';
for (const [v, n] of LANGS) {
  const s = readFileSync(new URL(`../android/listing/${v}.md`, import.meta.url), 'utf8'), L = s.split(/^## .*$/m).slice(1).map(x => x.trim().length), bad = L.length !== 3 || L[0] > 30 || L[1] > 80 || L[2] > 4000 || L.some(x => !x) || /ranked/i.test(s);
  console.log(n, 'заглавие', L[0], 'кратко', L[1], 'пълно', L[2], bad ? 'НЕ СЕ СЪБИРА' : 'добре');
  if (bad) process.exitCode = 1;
}
