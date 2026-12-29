// Екранът „Профил“: име, имейл и, ако е включен, акаунт
import { t } from './lang.js';
import { save, store, adopt, joinBook } from './store.js';
import { tidyName, tidyMail, likelyMail } from './tidy.js';
import { acc, signUp, signIn, forgot, leave, erase, pull, push, begin, ask, enter, why } from './account.js';

// Докато човек чете писмото, телефонът често затваря страницата. Помни се, че кодът е пратен, за да продължи оттам
const WAITS = 'megdan-code',
  LIVE = 10 * 60000; // колкото важи кодът
const waiting = () => {
  try {
    const q = JSON.parse(localStorage.getItem(WAITS) || 'null');
    return q && tidyMail(q.mail) && Date.now() - q.at < LIVE ? q : null;
  } catch {
    return null;
  }
};
const wait = q => {
  try {
    q ? localStorage.setItem(WAITS, JSON.stringify(q)) : localStorage.removeItem(WAITS);
  } catch {
    /* няма памет */
  }
  return q;
};

export function profile({ $, el, btn, row, snd, go, money, fresh, badges, cups }) {
  let sent = waiting(), // { mail, age, make, at } докато чакаме кода от писмото
    make = sent?.make ?? true,
    clash = null;
  const field = (type, label, value, fn, o = {}) => {
    const i = el('input');
    Object.assign(i, { type, value: value || '', placeholder: label, spellcheck: false, ...o });
    i.setAttribute('aria-label', label);
    if (fn) i.onchange = () => fn(i);
    i.onkeydown = e => {
      e.stopPropagation();
      if (e.key === 'Enter' && !i.form) i.blur();
    };
    return i;
  };
  const mail = v => field('email', t('Имейл'), v, null, { maxLength: 80, autocomplete: 'email', inputMode: 'email', autocapitalize: 'none' });
  const code = () => field('text', t('6-цифрен код'), '', null, { maxLength: 7, autocomplete: 'one-time-code', inputMode: 'numeric' });
  const digits = i => {
    const v = i.value.replace(/\D/g, '');
    if (v.length !== 6) throw new Error('BAD_CODE');
    return v;
  };
  // Влязъл е: взима записа от акаунта, качва този от телефона или пита кой да остане
  const enterWith = async isNew => {
    const q = isNew ? null : await pull();
    if (q && save.t && save.races > 0 && q.t !== save.t) clash = q;
    else {
      if (q) {
        adopt(q.save);
        fresh();
      }
      begin(q?.t);
      if (!q) {
        store();
        await push();
      }
    }
    snd.coins();
  };
  const pass = nw => field('password', t('Парола'), '', null, { maxLength: 64, autocomplete: nw ? 'new-password' : 'current-password' });

  function open(msg = '') {
    if (document.body.dataset.mode !== 'profile') go('profile');
    const note = el('p', '', msg),
      tell = x => {
        note.textContent = x;
        note.scrollIntoView({ block: 'nearest' });
      };
    note.setAttribute('role', 'status');
    const run = (b, f) => async e => {
      e?.preventDefault?.();
      snd.tick();
      b.disabled = true;
      [...$('prof').children].find(q => q.contains(b))?.after(note); // отговорът е точно под копчето, а не най-долу
      tell(t('Момент…'));
      try {
        await f();
      } catch (x) {
        snd.no();
        tell(t(why(x)));
      }
      b.disabled = false;
    };
    const name = field(
      'text',
      t('Без име'),
      save.opt.name,
      i => {
        i.value = save.opt.name = tidyName(i.value);
        store();
      },
      { maxLength: 10, autocomplete: 'off' },
    );
    name.setAttribute('aria-label', t('Твоето име'));
    const L = [badges(), cups(), row(t('Твоето име'), t('Виждат го другите, когато карате заедно.'), name)];

    if (!acc.cfg) {
      const m = mail(save.opt.mail);
      m.onchange = () => {
        const v = tidyMail(m.value);
        if (m.value.trim() && !v) return tell(t('Този имейл не е изписан вярно.'));
        m.value = save.opt.mail = v;
        store();
        tell('');
      };
      L.push(row(t('Имейл'), t('По желание. Стои само на този телефон и не се праща никъде.'), m));
    } else if (clash) {
      const q = clash,
        say = s => t('{0} монети, {1} коли', money(s.coins || 0), (s.cars || []).length),
        a = btn('go red', t('Този от акаунта'), () => {}),
        b = btn('bt', t('Този от телефона'), () => {});
      a.onclick = run(a, async () => {
        clash = null;
        adopt(q.save);
        fresh();
        begin(q.t);
        open(t('Готово, взех записа от акаунта.'));
      });
      b.onclick = run(b, async () => {
        clash = null;
        save.book = joinBook(save.book, q.save?.book); // километрите и печатите от акаунта не се губят
        store();
        begin();
        await push();
        open(t('Готово, записът от телефона вече е и в акаунта.'));
      });
      L.length = 0;
      L.push(
        el('p', '', t('Имаш запис и в акаунта, и на този телефон. Кой да остане? Другият се губи.')),
        row(t('В акаунта'), say(q.save), a),
        row(t('На телефона'), say(save), b),
      );
    } else if (acc.uid) {
      const bye = btn('bt', t('Излез от акаунта'), () => {}),
        del = btn('bt', t('Изтрий акаунта'), () => {});
      bye.onclick = run(bye, async () => {
        await leave();
        open(t('Излезе. Записът остава на този телефон.'));
      });
      const wipe = p => {
        const yes = btn('go red', t('Изтрий завинаги'), () => {}),
          f = el('form', 'inline');
        f.append(p, yes);
        f.onsubmit = run(yes, async () => {
          await erase(acc.coded ? digits(p) : p.value);
          open(t('Акаунтът и записът в него са изтрити. На този телефон играта ти остава.'));
        });
        del.replaceWith(f);
        p.focus();
      };
      del.onclick = acc.coded
        ? run(del, async () => {
            await ask(acc.email);
            wipe(code());
            tell(t('Пратих код на {0}. Напиши го, за да изтриеш акаунта.', acc.email));
          })
        : () => {
            snd.tick();
            wipe(pass());
          };
      L.push(
        row(t('Акаунт'), acc.state === 'off' ? t('Няма връзка: пази се на телефона и ще се качи после.') : t('Монетите и колите ти се пазят и тук.'), el('b', 'mail', acc.email)),
        row('', '', bye, del),
      );
    } else if (acc.cfg.code) {
      const age = el('label', 'age'),
        box = el('input');
      box.type = 'checkbox';
      box.checked = !!sent?.age;
      age.append(box, el('span', '', t('На 16 или повече години съм, или родител ми помага.')));
      const aged = () => {
        const ok = !make || box.checked;
        age.classList.toggle('miss', !ok);
        return ok;
      };
      box.onchange = () => age.classList.remove('miss');
      if (sent) {
        const q = sent,
          c = code(),
          ok = btn('go red', make ? t('Направи акаунт') : t('Влез'), () => {}),
          again = btn('bt', t('Прати нов код'), () => {}),
          back = btn('bt', t('Друг имейл'), () => {
            snd.tick();
            sent = wait(null);
            open();
          }),
          f = el('form', 'inline');
        f.append(c, ok);
        f.onsubmit = run(ok, async () => {
          const v = digits(c);
          if (!aged()) return tell(t('Първо отметни възрастта.'));
          let isNew;
          try {
            isNew = await enter(q.mail, v, make);
          } catch (x) {
            if (x.message !== 'NO_ACCOUNT') throw x;
            // кодът още важи: само отмята възрастта и потвърждава
            make = true;
            q.code = v;
            snd.no();
            return open(t(why(x)));
          }
          sent = wait(null);
          save.opt.mail = q.mail;
          await enterWith(isNew);
          open(clash ? '' : isNew ? t('Акаунтът е готов.') : t('Влезе.'));
        });
        again.onclick = run(again, async () => {
          await ask(q.mail);
          c.value = '';
          q.at = Date.now();
          wait(q);
          tell(t('Пратих нов код. Старият вече не важи.'));
        });
        if (q.code) c.value = q.code;
        L.push(row(t('Код от имейла'), t('Пратих го на {0}. Виж и в спам.', q.mail), f));
        L.push(row('', t('Идва до минута от sixthgearcontact@gmail.com. Няма ли го, провери дали имейлът е верен.')));
        if (make && !q.age) L.push(row('', '', age));
        else box.checked = true;
        L.push(row('', '', again, back));
      } else {
        const m = mail(save.opt.mail),
          ok = btn('go red', t('Прати ми код'), () => {}),
          f = el('form', 'inline'),
          other = btn('bt', make ? t('Имам акаунт') : t('Нямам акаунт'), () => {
            snd.tick();
            make = !make;
            save.opt.mail = tidyMail(m.value) || save.opt.mail;
            open();
          });
        f.append(m, ok);
        f.onsubmit = run(ok, async () => {
          const v = tidyMail(m.value).toLowerCase(),
            hint = likelyMail(v);
          if (!v) throw new Error('INVALID_EMAIL');
          if (!aged()) return tell(t('Още не съм пратил код. Първо отметни възрастта.'));
          if (hint && hint !== v && asked !== v) {
            // gmial.com и подобни: пита веднъж, преди да прати код на грешно място
            asked = v;
            const yes = btn('go red', t('Да, поправи го'), () => {
                m.value = hint;
                fix.remove();
                f.requestSubmit();
              }),
              no = btn('bt', t('Не, прати така'), () => {
                fix.remove();
                f.requestSubmit();
              }),
              fix = row('', t('Може би е {0}?', hint), yes, no);
            tell('');
            [...$('prof').children].find(q => q.contains(f)).after(fix);
            return;
          }
          await ask(v);
          sent = wait({ mail: v, age: make, make, at: Date.now() });
          open();
        });
        let asked = '';
        L.push(row(make ? t('Нов акаунт') : t('Влизане'), make ? t('По желание. Пази монетите и колите ти и на друг телефон. Без парола.') : t('Пращам ти код на имейла. Без парола.'), f));
        if (make) L.push(row('', '', age));
        L.push(row('', '', other));
      }
    } else {
      const m = mail(save.opt.mail),
        p = pass(make),
        ok = btn('go red', make ? t('Направи акаунт') : t('Влез'), () => {}),
        f = el('form', 'inline'),
        age = el('label', 'age'),
        box = el('input'),
        other = btn('bt', make ? t('Имам акаунт') : t('Нямам акаунт'), () => {
          snd.tick();
          make = !make;
          save.opt.mail = tidyMail(m.value) || save.opt.mail;
          open();
        });
      box.type = 'checkbox';
      age.append(box, el('span', '', t('На 16 или повече години съм, или родител ми помага.')));
      f.append(m, p, ok);
      f.onsubmit = run(ok, async () => {
        const v = tidyMail(m.value);
        if (!v) throw new Error('INVALID_EMAIL');
        if (make && p.value.length < 8) throw new Error('WEAK_PASSWORD');
        if (make && !box.checked) return tell(t('Първо отметни възрастта.'));
        await (make ? signUp : signIn)(v, p.value);
        await enterWith(make);
        open(clash ? '' : make ? t('Акаунтът е готов.') : t('Влезе.'));
      });
      L.push(row(make ? t('Нов акаунт') : t('Влизане'), t('По желание. Пази монетите и колите ти и на друг телефон.'), f));
      if (make) L.push(row('', '', age));
      const lost = btn('bt', t('Забравена парола'), () => {});
      lost.onclick = run(lost, async () => {
        const v = tidyMail(m.value);
        if (!v) throw new Error('INVALID_EMAIL');
        await forgot(v).catch(e => {
          if (e.message !== 'EMAIL_NOT_FOUND') throw e; // не издава кой имейл има акаунт
        });
        tell(t('Ако има такъв акаунт, пратих писмо за нова парола.'));
      });
      L.push(row('', '', other, ...(make ? [] : [lost])));
    }
    const law = el('a', 'bt link');
    law.href = 'privacy.html';
    law.target = '_blank';
    law.rel = 'noopener';
    law.append(el('span', '', t('Какво се пази за теб')));
    if (acc.cfg && !clash) L.push(row('', '', law));
    $('prof').replaceChildren(...L, note);
  }
  // записът тук и този в акаунта са различни: пита кой да остане
  open.choose = q => {
    clash = q;
    open();
  };
  return open;
}
