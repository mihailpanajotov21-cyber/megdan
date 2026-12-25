// Sixth Gear: праща 6-цифрени кодове по имейл и пуска играча в акаунта му.
// Стои в Google Apps Script на sixthgearcontact@gmail.com. Не трий този проект: без него никой не може да влезе.
var KEY = 'AIzaSyD4crTClf0hCUWcD_2WTSSiecNBI5gjIos', PROJECT = 'sixth-gear-63cf3';
var LIVE = 600, TRIES = 5, PAUSE = 45, HOURLY = 5; // кодът важи 10 минути, 5 опита, нов код след 45 секунди, най-много 5 на час за имейл

function doGet() { return out({ ok: true, left: MailApp.getRemainingDailyQuota() }); }
function doPost(e) {
  try {
    var q = JSON.parse(e.postData.contents), mail = String(q.mail || '').trim().toLowerCase();
    if (mail.length > 80 || !/^[^\s@,;<>"()]+@[^\s@,;<>"()]+\.[^\s@,;<>"()]{2,}$/.test(mail)) return out({ error: 'INVALID_EMAIL' });
    if (q.what === 'send') return out(send(mail, q.lang === 'bg'));
    if (q.what === 'enter') return out(enter(mail, String(q.code || '').replace(/\D/g, ''), q.make === true));
    return out({ error: 'FAIL' });
  } catch (x) {
    console.error(x);
    return out({ error: 'FAIL' });
  }
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// Тайната се прави сама при първото пускане и не излиза оттук
function secret() {
  var P = PropertiesService.getScriptProperties(), s = P.getProperty('secret');
  if (!s) P.setProperty('secret', (s = Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid()));
  return s;
}
function hash(text) {
  return Utilities.computeHmacSha256Signature(text, secret()).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function locked(f) {
  var L = LockService.getScriptLock();
  L.waitLock(10000);
  try { return f(CacheService.getScriptCache()); } finally { L.releaseLock(); }
}

function send(mail, bg) {
  var now = Date.now(), id = hash('box:' + mail), code;
  var no = locked(function (C) {
    var n = JSON.parse(C.get('n' + id) || '[]').filter(function (t) { return now - t < 3600000; });
    if (n.length && now - n[n.length - 1] < PAUSE * 1000) return 'WAIT';
    if (n.length >= HOURLY) return 'TOO_MANY';
    if (MailApp.getRemainingDailyQuota() < 1) return 'FULL';
    code = ('00000' + (parseInt(hash('new:' + Utilities.getUuid()).slice(0, 12), 16) % 1000000)).slice(-6);
    n.push(now);
    C.put('n' + id, JSON.stringify(n), 3600);
    C.put('c' + id, JSON.stringify({ h: hash(mail + ':' + code), n: 0, t: now }), LIVE);
  });
  if (no) return { error: no };
  var text = bg
    ? 'Твоят код за Sixth Gear: ' + code + '\n\nВажи 10 минути. Не го давай на никого.\nАко не си го искал ти, не прави нищо.'
    : 'Your Sixth Gear code: ' + code + "\n\nIt works for 10 minutes. Don't share it with anyone.\nIf you didn't ask for it, just ignore this email.";
  try {
    MailApp.sendEmail({ to: mail, name: 'Sixth Gear', subject: bg ? code + ' е твоят код за Sixth Gear' : code + ' is your Sixth Gear code', body: text });
  } catch (x) {
    console.error(x);
    return { error: 'MAIL' };
  }
  return { ok: true };
}

function enter(mail, code, make) {
  var id = hash('box:' + mail), good = hash(mail + ':' + code);
  var no = locked(function (C) {
    var c = JSON.parse(C.get('c' + id) || 'null'), left = c ? LIVE - (Date.now() - c.t) / 1000 : 0;
    if (left < 1) return 'OLD_CODE';
    if (c.n >= TRIES) return 'TOO_MANY_TRIES';
    if (c.h === good) return '';
    c.n++;
    C.put('c' + id, JSON.stringify(c), Math.ceil(left));
    return c.n >= TRIES ? 'TOO_MANY_TRIES' : 'BAD_CODE';
  });
  if (no) return { error: no };
  var me = login(mail), r = auth('signInWithPassword', me), fresh = false;
  if (r.error === 'INVALID_LOGIN_CREDENTIALS' || r.error === 'EMAIL_NOT_FOUND') {
    if (!make) return { error: 'NO_ACCOUNT' }; // кодът остава, за да може веднага да си направи акаунт
    r = auth('signUp', me);
    fresh = true;
  }
  if (!r.idToken) { console.error(r.error); return { error: 'FAIL' }; }
  locked(function (C) { C.remove('c' + id); }); // кодът важи само веднъж
  return { fresh: fresh, localId: r.localId, idToken: r.idToken, refreshToken: r.refreshToken, expiresIn: r.expiresIn };
}
// Входът във Firebase се смята от имейла и тайната, затова никой не може да заеме чужд имейл, без да му е дошъл кодът
function login(mail) {
  return { email: 'p' + hash('id:' + mail).slice(0, 40) + '@' + PROJECT + '.firebaseapp.com', password: hash('pw:' + mail), returnSecureToken: true };
}
function auth(what, body) {
  var r = JSON.parse(UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:' + what + '?key=' + KEY, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true,
  }).getContentText());
  return r.error ? { error: String(r.error.message).split(' ')[0] } : r;
}

// Ако някой пише да му изтриеш акаунта: сложи имейла му тук, избери removePlayer горе и натисни Run
var REMOVE = '';
function removePlayer() {
  var r = auth('signInWithPassword', login(REMOVE.trim().toLowerCase()));
  if (!r.idToken) return console.log('Няма акаунт с този имейл.');
  UrlFetchApp.fetch('https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents/players/' + r.localId, {
    method: 'delete', headers: { Authorization: 'Bearer ' + r.idToken },
  });
  auth('delete', { idToken: r.idToken });
  console.log('Изтрит.');
}
