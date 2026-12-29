// Акаунт с имейл и парола през Firebase (без тяхната библиотека, само четири адреса). Включва се, когато в account.json има
// { "apiKey": "...", "projectId": "..." }. Докато е празен, профилът стои само на телефона.
// С "code": адресът на mail/codes.gs, вместо с парола се влиза с 6-цифрен код по имейл.
import { save, sync, first } from './store.js';
import { lang } from './lang.js';

const KEY = 'megdan2.acc',
  AUTH = 'https://identitytoolkit.googleapis.com/v1/accounts:',
  WAIT = 15000; // промените се качват най-много на толкова време: безплатният план има дневен лимит
export const acc = { cfg: null, uid: '', email: '', state: '', coded: false }; // coded: влязъл е с код; state: '' | 'ok' | 'wait' | 'off' (няма връзка)
let refresh = '',
  token = '',
  until = 0,
  timer = 0,
  sent = 0; // часът на последния запис, който е еднакъв тук и в акаунта

const keep = () => {
  try {
    if (acc.uid) localStorage.setItem(KEY, JSON.stringify({ uid: acc.uid, email: acc.email, refresh, coded: acc.coded, sent }));
    else localStorage.removeItem(KEY);
  } catch {
    /* няма място */
  }
};
async function call(url, body, o = {}) {
  let r;
  try {
    r = await fetch(url, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), signal: AbortSignal.timeout?.(12000), ...o, headers: { 'Content-Type': 'application/json', ...o.headers } });
  } catch {
    throw new Error('NET');
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(String(j.error?.message || j.error?.status || r.status).split(' ')[0]), { status: r.status });
  return j;
}
const auth = (what, body) => call(AUTH + what + '?key=' + acc.cfg.apiKey, body);
const mine = j => {
  acc.uid = j.localId || j.user_id || acc.uid;
  if (!acc.coded) acc.email = j.email || acc.email; // с код имейлът във Firebase е шифър, помни се написаният
  refresh = j.refreshToken || j.refresh_token;
  token = j.idToken || j.id_token;
  until = Date.now() + (+(j.expiresIn || j.expires_in) - 120) * 1000;
  keep();
};
export async function bearer() {
  if (!token || Date.now() > until)
    try {
      mine(await call('https://securetoken.googleapis.com/v1/token?key=' + acc.cfg.apiKey, { grant_type: 'refresh_token', refresh_token: refresh }));
    } catch (e) {
      if (e.message !== 'NET' && e.status < 500) out(); // акаунтът е изтрит или паролата е сменена другаде
      throw e;
    }
  return { Authorization: 'Bearer ' + token };
}
// Пропускът за сървъра на Ranked: с него Google му потвърждава кой съм
export const pass = async () => {
  await bearer();
  return token;
};
const doc = () => `https://firestore.googleapis.com/v1/projects/${acc.cfg.projectId}/databases/(default)/documents/players/${acc.uid}`;

// Записът в акаунта: { t, save } или null
export async function pull() {
  try {
    const f = (await call(doc(), null, { headers: await bearer() })).fields,
      d = JSON.parse(f.save.stringValue);
    acc.state = 'ok';
    return { t: +f.t.integerValue || 0, save: d };
  } catch (e) {
    if (e.status === 404) return null;
    acc.state = 'off';
    throw e;
  }
}
export async function push(last) {
  clearTimeout(timer);
  timer = 0;
  if (!acc.uid) return;
  const t = save.t || Date.now();
  if (t === sent) return;
  const { mail: _, ...opt } = save.opt, // имейлът е в самия вход, в записа не се повтаря
    s = JSON.stringify({ ...save, opt });
  try {
    await call(doc(), null, {
      method: 'PATCH',
      headers: await bearer(),
      keepalive: !!last && s.length < 50000,
      body: JSON.stringify({ fields: { name: { stringValue: save.opt.name || '' }, t: { integerValue: String(t) }, save: { stringValue: s } } }),
    });
    sent = t;
    acc.state = 'ok';
    keep();
  } catch {
    acc.state = 'off'; // остава на телефона и се качва със следващата промяна
  }
}
const watch = () => {
  sync.fn = () => {
    acc.state = acc.state === 'off' ? 'off' : 'wait';
    timer ||= setTimeout(push, WAIT);
  };
};
addEventListener('visibilitychange', () => {
  if (document.hidden && timer) push(true);
});

export async function signUp(email, pass) {
  mine(await auth('signUp', { email, password: pass, returnSecureToken: true }));
}
export async function signIn(email, pass) {
  mine(await auth('signInWithPassword', { email, password: pass, returnSecureToken: true }));
}
// Сървърът с кодовете. text/plain, защото той не отговаря на предварителната проверка на браузъра
async function codes(body) {
  const j = await call(acc.cfg.code, body, { headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: AbortSignal.timeout?.(30000) });
  if (j.error) throw new Error(j.error);
  return j;
}
export const ask = mail => codes({ what: 'send', mail, lang: lang() });
export async function enter(mail, code, make) {
  const j = await codes({ what: 'enter', mail, code, make });
  acc.coded = true;
  acc.email = mail;
  mine(j);
  return j.fresh;
}
// След избора кой запис остава; t: часът му, ако е дошъл от акаунта
export const begin = t => {
  if (t) {
    sent = t;
    keep();
  }
  watch();
};
export const forgot = email => auth('sendOobCode', { requestType: 'PASSWORD_RESET', email });
export function out() {
  clearTimeout(timer);
  timer = sent = 0;
  sync.fn = null;
  Object.assign(acc, { uid: '', email: '', state: '', coded: false });
  refresh = token = '';
  keep();
}
export async function leave() {
  await push();
  out();
}
// Изтрива първо записа, после входа. Firebase иска скорошно влизане, затова паролата или нов код се пише пак
export async function erase(word) {
  await (acc.coded ? enter(acc.email, word) : signIn(acc.email, word));
  await call(doc(), null, { method: 'DELETE', headers: await bearer() });
  await call(doc().replace('/players/', '/ranks/'), null, { method: 'DELETE', headers: await bearer() }).catch(() => {}); // и от класацията на Ranked
  await auth('delete', { idToken: token });
  out();
}
// При отваряне на играта: чете настройките и връща { t, save } от акаунта, ако там има по-нов запис. Тогава нищо не се качва, докато не извикат begin(t).
// clash: сменени са и двата (карано е на два телефона, единия път без интернет), затова се пита кой да остане
export async function wake() {
  try {
    const r = await fetch('account.json', { cache: 'no-store' }),
      j = r.ok ? await r.json() : null;
    if (j?.apiKey && j.projectId) acc.cfg = j;
  } catch {
    /* няма връзка */
  }
  if (!acc.cfg) return null;
  let newer = false;
  try {
    const k = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!k?.uid || !k.refresh) return null;
    Object.assign(acc, { uid: k.uid, email: k.email, coded: !!k.coded });
    refresh = k.refresh;
    sent = k.sent || 0;
    const was = first.t, // от отварянето: монетите за деня и пипнатото междувременно не правят стария запис по-нов
      q = await pull();
    if (q && q.t !== was) {
      const clash = !!sent && was !== sent && q.t !== sent && save.races > 0;
      if (clash || q.t > was) {
        newer = true;
        return { ...q, clash };
      }
    }
    if (save.t && (!q || q.t < save.t)) push();
  } catch {
    /* кара се с това, което е на телефона */
  } finally {
    if (acc.uid && !newer) watch();
  }
  return null;
}
export const why = e =>
  ({
    NET: 'Няма връзка. Пробвай пак.',
    EMAIL_EXISTS: 'С този имейл вече има акаунт. Влез с него.',
    INVALID_EMAIL: 'Този имейл не е изписан вярно.',
    MISSING_EMAIL: 'Този имейл не е изписан вярно.',
    WEAK_PASSWORD: 'Паролата трябва да е поне 8 знака.',
    INVALID_LOGIN_CREDENTIALS: 'Грешен имейл или парола.',
    INVALID_PASSWORD: 'Грешен имейл или парола.',
    EMAIL_NOT_FOUND: 'Грешен имейл или парола.',
    BAD_CODE: 'Кодът не е верен. Виж го пак в писмото.',
    OLD_CODE: 'Този код вече не важи. Поискай нов.',
    TOO_MANY_TRIES: 'Твърде много грешни кодове. Поискай нов.',
    NO_ACCOUNT: 'Няма акаунт с този имейл. Направи си нов.',
    WAIT: 'Току-що пратих код. Изчакай минута за нов.',
    TOO_MANY: 'Твърде много кодове за този имейл. Пробвай пак след час.',
    FULL: 'За днес кодовете свършиха. Пробвай пак утре.',
    MAIL: 'Не успях да пратя писмо на този имейл.',
    TOO_MANY_ATTEMPTS_TRY_LATER: 'Твърде много опити. Изчакай малко и пробвай пак.',
  })[e.message] || 'Не стана. Пробвай пак след малко.';
