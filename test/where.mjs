// На какъв език започва нов играч: по часовата зона на телефона. Пуска се и сам, и от test/lang.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { byPlace, auto, LANGS } from '../js/lang.js';
let bad = 0;
const no = (...a) => { bad++; console.log('ГРЕШКА:', ...a); };

// [зона, език на телефона, какво трябва да излезе]
const T = [
  ['Europe/Paris', 'en-US', 'fr'], ['Europe/Monaco', 'it-IT', 'fr'], ['Indian/Reunion', 'fr-FR', 'fr'], ['America/Martinique', 'fr-FR', 'fr'],
  ['Europe/Berlin', 'en-GB', 'de'], ['Europe/Busingen', 'de-DE', 'de'], ['Europe/Vienna', 'tr-TR', 'de'],
  ['Europe/Sofia', 'bg-BG', 'bg'], ['Europe/Sofia', 'en-US', 'bg'],
  ['Europe/Moscow', 'en-US', 'ru'], ['Europe/Kaliningrad', 'ru-RU', 'ru'], ['Asia/Novosibirsk', 'ru-RU', 'ru'], ['Asia/Vladivostok', 'ru-RU', 'ru'], ['Europe/Minsk', 'be-BY', 'ru'],
  ['Europe/Istanbul', 'tr-TR', 'tr'], ['Asia/Istanbul', 'en-US', 'tr'],
  ['Europe/Madrid', 'es-ES', 'es'], ['Atlantic/Canary', 'en-GB', 'es'], ['Africa/Ceuta', 'es-ES', 'es'],
  ['America/Mexico_City', 'es-MX', 'es'], ['America/Tijuana', 'en-US', 'es'], ['America/Bogota', 'es-CO', 'es'], ['America/Lima', 'es-PE', 'es'], ['America/Santiago', 'es-CL', 'es'],
  ['America/Buenos_Aires', 'es-AR', 'es'], ['America/Argentina/Buenos_Aires', 'es-AR', 'es'], ['America/Argentina/Ushuaia', 'es-AR', 'es'], ['America/Caracas', 'es-VE', 'es'], ['America/Havana', 'es-CU', 'es'], ['America/Montevideo', 'es-UY', 'es'], ['America/Panama', 'es-PA', 'es'],
  // всички останали: английски, каквото и да пише на телефона
  ['Europe/London', 'en-GB', 'en'], ['America/New_York', 'es-US', 'en'], ['America/Los_Angeles', 'en-US', 'en'], ['America/Sao_Paulo', 'pt-BR', 'en'], ['Europe/Copenhagen', 'bg-BG', 'en'], ['Europe/Rome', 'it-IT', 'en'], ['Europe/Athens', 'el-GR', 'en'],
  ['Europe/Kyiv', 'ru-UA', 'en'], ['Asia/Almaty', 'ru-KZ', 'en'], ['Asia/Tokyo', 'ja-JP', 'en'], ['Asia/Calcutta', 'hi-IN', 'en'], ['Australia/Sydney', 'en-AU', 'en'], ['Africa/Casablanca', 'fr-MA', 'en'], ['America/Port-au-Prince', 'fr-HT', 'en'],
  // няколко езика: решава телефонът
  ['Europe/Brussels', 'fr-BE', 'fr'], ['Europe/Brussels', 'nl-BE', 'en'], ['Europe/Zurich', 'de-CH', 'de'], ['Europe/Zurich', 'fr-CH', 'fr'], ['Europe/Zurich', 'it-CH', 'en'], ['Europe/Luxembourg', 'de-LU', 'de'],
  ['America/Toronto', 'fr-CA', 'fr'], ['America/Toronto', 'en-CA', 'en'], ['America/Vancouver', 'zh-CN', 'en'], ['Canada/Eastern', 'fr-CA', 'fr'],
  // зона, от която не личи държава: пак телефонът
  ['UTC', 'fr-FR', 'fr'], ['Etc/GMT-2', 'bg-BG', 'bg'], ['', 'es-MX', 'es'], [undefined, 'ja-JP', 'en'], [undefined, undefined, 'en'],
];
for (const [z, p, v] of T) if (byPlace(z, p) !== v) no(z, p, 'излиза', byPlace(z, p), 'а трябва', v);

// Кой какво вижда: нов играч, играл без избор, връщане от друга държава, без памет
const real = Object.fromEntries(['localStorage', 'navigator', 'Intl'].map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
const put = (k, value) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
const box = o => ({ getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = String(v); } });
const phone = (zone, lang, mem) => {
  put('navigator', { languages: [lang], language: lang });
  put('Intl', { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: zone }) }) });
  put('localStorage', mem);
};
const is = (what, a, b) => a !== b && no(what, 'излиза', a, 'а трябва', b);
let m = {};
phone('Europe/Paris', 'en-US', box(m));
is('нов във Франция', auto(), 'fr');
m.megdan2 = '{"opt":{"lang":""}}'; // вече е играл, но не е избирал
is('второ отваряне', auto(), 'fr');
phone('Europe/Berlin', 'en-US', box(m));
is('пътува до Германия', auto(), 'fr');
m = { megdan2: '{"opt":{"lang":""}}' };
phone('Europe/Copenhagen', 'bg-BG', box(m));
is('стар играч без избор', auto(), 'bg');
is('на стар играч не се записва нищо', m.sgLang, undefined);
phone('Europe/Madrid', 'en-US', { getItem() { throw 1; }, setItem() { throw 1; } });
is('без памет', auto(), 'es');
phone('Europe/Madrid', 'en-US', box({ sgLang: 'xx' }));
is('повреден запис', auto(), 'es');

// Надписът „Зареждам колите“ излиза преди играта, от малкия скрипт в index.html: той трябва да познава същия език
const code = /<script>(\{ ?\/\/ още преди[\s\S]*?)<\/script>/.exec(readFileSync(new URL('../index.html', import.meta.url), 'utf8'))?.[1] || '';
if (code.includes('sgLang')) {
  const say = (zone, lang, mem) => {
    const p = { textContent: 'Зареждам колите' }, d = { documentElement: { lang: 'bg' }, getElementById: () => p };
    vm.runInNewContext(code, { document: d, navigator: { languages: [lang], language: lang }, localStorage: box(mem), sessionStorage: box({}), Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: zone }) }) } });
    return d.documentElement.lang + (d.documentElement.lang === 'bg' ? '' : p.textContent === 'Зареждам колите' ? ' без превод' : '');
  };
  for (const [z, p, v] of T) if (p && say(z, p, {}) !== v) no('index.html', z, p, 'излиза', say(z, p, {}), 'а трябва', v);
  for (const [v] of LANGS) is('index.html, избран ' + v, say('Asia/Tokyo', 'ja-JP', { megdan2: `{"opt":{"lang":"${v}"}}` }), v);
  is('index.html, стар без избор', say('Europe/Copenhagen', 'bg-BG', { megdan2: '{"opt":{"lang":""}}' }), 'bg');
} else console.log('index.html още познава езика по стария начин: виж GOTOVO-ezici.md');
for (const k in real) if (real[k]) Object.defineProperty(globalThis, k, real[k]); else delete globalThis[k];
console.log('Език според държавата:', T.length, 'проверки,', new Set(T.map(q => q[0])).size, 'часови зони,', bad ? bad + ' грешни' : 'всички верни');
if (bad) process.exitCode = 1;
