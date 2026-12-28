// Къде стоят ранговете: Firestore, колекция ranks. Пише само този сървър, със свой акаунт (RANK_MAIL и RANK_PASS в Render).
// Без тях или без връзка всички карат като без акаунт: рангът им стои само на телефона.
const SITE = process.env.SITE || 'https://playsixthgear.com/',
  FAKE = process.env.FIRE_BASE; // за проверките: вместо Google отговаря местен сървър
const AUTH = (FAKE || 'https://identitytoolkit.googleapis.com') + '/v1/accounts:',
  FIRE = (FAKE || 'https://firestore.googleapis.com') + '/v1/projects/';
let cfg = null, token = '', until = 0, signing = null;
export const base = { on: false, uid: '' };

async function call(url, body, o = {}) {
  const r = await fetch(url, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), signal: AbortSignal.timeout(10000), ...o, headers: { 'content-type': 'application/json', ...o.headers } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(String(j.error?.message || j[0]?.error?.message || r.status).slice(0, 120)), { status: r.status });
  return j;
}
async function config() {
  cfg ||= FAKE ? { apiKey: 'k', projectId: 'p' } : await call(SITE + 'account.json');
  if (!cfg.apiKey) throw new Error('няма account.json');
  return cfg;
}
// Влиза като сървъра; първия път сам си прави акаунта
async function sign() {
  const { RANK_MAIL: email, RANK_PASS: password } = process.env;
  if (!email || !password) throw new Error('няма RANK_MAIL и RANK_PASS');
  const { apiKey } = await config(), body = { email, password, returnSecureToken: true };
  const j = await call(AUTH + 'signInWithPassword?key=' + apiKey, body).catch(e => {
    if (/EMAIL_NOT_FOUND|INVALID_LOGIN_CREDENTIALS/.test(e.message)) return call(AUTH + 'signUp?key=' + apiKey, body);
    throw e;
  });
  token = j.idToken;
  until = Date.now() + (+j.expiresIn - 300) * 1000;
  base.uid = j.localId;
}
async function fire(path, body, o = {}) {
  if (Date.now() > until) await (signing ||= sign().finally(() => { signing = null; }));
  return call(`${FIRE}${cfg.projectId}/databases/(default)/documents${path}`, body, { ...o, headers: { authorization: 'Bearer ' + token } });
}
export async function start() {
  try {
    await sign();
    await top(0);
    base.on = true;
    console.log('Ranked: ранговете се пазят, сървърът е', base.uid);
  } catch (e) {
    base.on = false;
    console.log('Ranked: без световна класация:', e.message, base.uid && 'сървърът е ' + base.uid);
    if (process.env.RANK_PASS) setTimeout(start, 60000).unref?.();
  }
}
// Кой е играчът: Google потвърждава, че пропускът е истински
export async function who(idToken) {
  const { apiKey } = await config(), j = await call(AUTH + 'lookup?key=' + apiKey, { idToken });
  return j.users?.[0]?.localId || null;
}

// r: сезонът и точките в едно число, за да стига едно подреждане
const key = q => q.s * 1e6 + q.pts;
const val = v => (typeof v === 'number' ? { integerValue: String(v) } : { stringValue: v });
const read = f => ({
  pts: +f.pts.integerValue, s: +f.s.integerValue, w: +f.w.integerValue, l: +f.l.integerValue, best: +f.best.integerValue,
  gift: f.gift?.stringValue ? JSON.parse(f.gift.stringValue) : null, name: f.name?.stringValue || '',
});
export async function get(uid) {
  try {
    const f = (await fire('/ranks/' + uid)).fields;
    return f?.pts ? read(f) : null; // може да има само времена по трасетата
  } catch (e) {
    if (e.status === 404) return null;
    throw e;
  }
}
export async function put(uid, q) {
  const fields = Object.fromEntries(Object.entries({ name: q.name, pts: q.pts, s: q.s, w: q.w, l: q.l, best: q.best, gift: q.gift ? JSON.stringify(q.gift) : '', r: key(q) }).map(([k, v]) => [k, val(v)]));
  await fire('/ranks/' + uid + '?' + mask(fields), { fields }, { method: 'PATCH' }); // само тези полета: времената по трасетата си остават
}
const mask = f => Object.keys(f).map(k => 'updateMask.fieldPaths=' + k).join('&');

// --- Топ 100 по трасета (times.js): t_трасе е времето в хилядни, c_трасе колата
export async function times(uid) {
  try {
    const f = (await fire('/ranks/' + uid)).fields || {};
    return Object.fromEntries(Object.keys(f).filter(k => k.startsWith('t_')).map(k => [k.slice(2), [+f[k].integerValue, f['c_' + k.slice(2)]?.stringValue || '']]));
  } catch (e) {
    if (e.status === 404) return null;
    throw e;
  }
}
export async function putTimes(uid, name, set) {
  const fields = { name: val(name) };
  for (const st in set) {
    fields['t_' + st] = val(set[st][0]);
    fields['c_' + st] = val(set[st][1]);
  }
  await fire('/ranks/' + uid + '?' + mask(fields), { fields }, { method: 'PATCH' });
}
const from = st => ({ from: [{ collectionId: 'ranks' }], orderBy: [{ field: { fieldPath: 't_' + st }, direction: 'ASCENDING' }] });
export async function fastest(st, n) {
  const L = await fire(':runQuery', { structuredQuery: { ...from(st), where: { fieldFilter: { field: { fieldPath: 't_' + st }, op: 'GREATER_THAN', value: val(0) } }, limit: n } });
  return L.filter(d => d.document).map(({ document: { fields: f } }) => ({ name: f.name?.stringValue || '', time: +f['t_' + st].integerValue, car: f['c_' + st]?.stringValue || '' }));
}
// Колко са по-бързи от това време
export async function faster(st, ms) {
  const L = await fire(':runAggregationQuery', { structuredAggregationQuery: { aggregations: [{ alias: 'n', count: {} }], structuredQuery: { from: [{ collectionId: 'ranks' }], where: { fieldFilter: { field: { fieldPath: 't_' + st }, op: 'LESS_THAN', value: val(ms) } } } } });
  return +L[0].result.aggregateFields.n.integerValue;
}
const over = n => ({ fieldFilter: { field: { fieldPath: 'r' }, op: 'GREATER_THAN', value: val(n) } });
export async function top(s, n = 100) {
  const L = await fire(':runQuery', { structuredQuery: { from: [{ collectionId: 'ranks' }], where: over(s * 1e6), orderBy: [{ field: { fieldPath: 'r' }, direction: 'DESCENDING' }], limit: n } });
  return L.filter(d => d.document).map(d => ({ uid: d.document.name.split('/').pop(), ...read(d.document.fields) }));
}
// Кой поред е в света
export async function place(q) {
  if (!q.pts) return 0;
  const L = await fire(':runAggregationQuery', { structuredAggregationQuery: { aggregations: [{ alias: 'n', count: {} }], structuredQuery: { from: [{ collectionId: 'ranks' }], where: over(key(q)) } } });
  return 1 + +L[0].result.aggregateFields.n.integerValue;
}
