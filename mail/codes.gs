// Sixth Gear: праща 6-цифрени кодове по имейл и пуска играча в акаунта му.
// Стои в Google Apps Script на sixthgearcontact@gmail.com. Не трий този проект: без него никой не може да влезе.
var KEY = 'AIzaSyD4crTClf0hCUWcD_2WTSSiecNBI5gjIos', PROJECT = 'sixth-gear-63cf3';
var LIVE = 600, TRIES = 5, PAUSE = 45, HOURLY = 5; // кодът важи 10 минути, 5 опита, нов код след 45 секунди, най-много 5 на час за имейл

function doGet() { return out({ ok: true, left: MailApp.getRemainingDailyQuota() }); }
function doPost(e) {
  try {
    var q = JSON.parse(e.postData.contents), mail = String(q.mail || '').trim().toLowerCase();
    if (mail.length > 80 || !/^[^\s@,;<>"()]+@[^\s@,;<>"()]+\.[^\s@,;<>"()]{2,}$/.test(mail)) return out({ error: 'INVALID_EMAIL' });
    if (q.what === 'send') return out(send(mail, q.lang));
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

function send(mail, l) {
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
  var w = words(l);
  try {
    MailApp.sendEmail({
      to: mail, name: 'Sixth Gear', subject: w.subject.replace('#', code),
      body: w.title + ': ' + code + '\n\n' + w.valid + '\n' + w.ignore, // за пощи, които не показват картинки
      htmlBody: letter(code, w),
    });
  } catch (x) {
    console.error(x);
    return { error: 'MAIL' };
  }
  return { ok: true };
}

function words(l) {
  return l === 'bg'
    ? { lang: 'bg', subject: '# е твоят код за Sixth Gear', title: 'Твоят код', how: 'Напиши го в играта, за да продължиш.', valid: 'Важи 10 минути и само веднъж. Не го давай на никого.', ignore: 'Ако не си го искал ти, просто не обръщай внимание на това писмо.', game: 'Към играта', law: 'Поверителност' }
    : l === 'de'
    ? { lang: 'de', subject: '# ist dein Code für Sixth Gear', title: 'Dein Code', how: 'Gib ihn im Spiel ein, um weiterzumachen.', valid: 'Er gilt 10 Minuten und nur einmal. Gib ihn niemandem.', ignore: 'Wenn du keinen Code angefordert hast, kannst du diese E-Mail einfach ignorieren.', game: 'Zum Spiel', law: 'Datenschutz' }
    : l === 'ru'
    ? { lang: 'ru', subject: '# — твой код для Sixth Gear', title: 'Твой код', how: 'Введи его в игре, чтобы продолжить.', valid: 'Он действует 10 минут и только один раз. Никому его не давай.', ignore: 'Если ты не запрашивал код, просто не обращай внимания на это письмо.', game: 'К игре', law: 'Конфиденциальность' }
    : l === 'tr'
    ? { lang: 'tr', subject: '# Sixth Gear kodun', title: 'Kodun', how: 'Devam etmek için oyunda yaz.', valid: '10 dakika ve yalnızca bir kez geçerlidir. Kimseyle paylaşma.', ignore: 'Bu kodu sen istemediysen bu e-postayı görmezden gelebilirsin.', game: 'Oyuna git', law: 'Gizlilik' }
    : l === 'fr'
    ? { lang: 'fr', subject: '# est ton code pour Sixth Gear', title: 'Ton code', how: 'Tape-le dans le jeu pour continuer.', valid: 'Il est valable 10 minutes et une seule fois. Ne le donne à personne.', ignore: "Si tu n'as pas demandé de code, ignore simplement cet e-mail.", game: 'Ouvrir le jeu', law: 'Confidentialité' }
    : l === 'es'
    ? { lang: 'es', subject: '# es tu código de Sixth Gear', title: 'Tu código', how: 'Escríbelo en el juego para continuar.', valid: 'Vale 10 minutos y una sola vez. No se lo des a nadie.', ignore: 'Si no pediste ningún código, ignora este correo.', game: 'Abrir el juego', law: 'Privacidad' }
    : { lang: 'en', subject: '# is your Sixth Gear code', title: 'Your code', how: 'Type it in the game to continue.', valid: "It works once, for 10 minutes. Don't share it with anyone.", ignore: "If you didn't ask for this code, you can safely ignore this email.", game: 'Open the game', law: 'Privacy' };
}
function letter(code, w) {
  var site = 'https://playsixthgear.com/', font = 'font-family:Helvetica,Arial,sans-serif;';
  return '<!doctype html><html lang="' + w.lang + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>' +
    '<body style="margin:0;padding:0;background:#f3eef0">' +
    '<div style="display:none;max-height:0;overflow:hidden">' + w.how + '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f3eef0"><tr><td align="center" style="padding:24px 12px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px">' +
    '<tr><td align="center" bgcolor="#3d0c1b" style="background:#3d0c1b;border-radius:12px 12px 0 0;padding:28px 24px 24px">' +
    '<img src="' + site + 'icons/icon-192.png" width="72" height="72" alt="" style="display:block;border:0;border-radius:16px">' +
    '<div style="' + font + 'font-size:22px;line-height:28px;font-weight:900;letter-spacing:2px;color:#ffffff;padding-top:12px">SIXTH GEAR</div></td></tr>' +
    '<tr><td align="center" bgcolor="#ffffff" style="background:#ffffff;border-radius:0 0 12px 12px;padding:32px 24px 30px">' +
    '<div style="' + font + 'font-size:24px;line-height:30px;font-weight:700;color:#26060f">' + w.title + '</div>' +
    '<div style="' + font + 'font-size:16px;line-height:24px;color:#5d4a50;padding-top:6px">' + w.how + '</div>' +
    '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px auto"><tr><td align="center" bgcolor="#ffb21e" style="background:#ffb21e;border-radius:10px;padding:16px 18px 16px 26px;' + font + 'font-size:38px;line-height:44px;font-weight:700;letter-spacing:8px;color:#26060f">' + code + '</td></tr></table>' +
    '<div style="' + font + 'font-size:15px;line-height:22px;color:#5d4a50">' + w.valid + '</div>' +
    '<div style="' + font + 'font-size:15px;line-height:22px;color:#5d4a50;padding-top:10px">' + w.ignore + '</div></td></tr>' +
    '<tr><td align="center" style="padding:20px 24px;' + font + 'font-size:13px;line-height:20px;color:#6f5c62">' +
    '<a href="' + site + '" style="color:#6f5c62">' + w.game + '</a> &nbsp;·&nbsp; <a href="' + site + 'privacy.html' + (w.lang === 'bg' ? '#bg' : '') + '" style="color:#6f5c62">' + w.law + '</a></td></tr>' +
    '</table></td></tr></table></body></html>';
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
