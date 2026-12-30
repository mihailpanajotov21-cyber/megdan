// Екранът „Място“: къде да е магистралата в Traffic. Две места са за всички, другите се отключват с монети.
import { VIEWS } from './views.js';
import { save, money, can, hasPlace, buyPlace, PLACE } from './store.js';
import { t } from './lang.js';

// A: помощните неща от main.js; pick(id): избрано място, stay(): прерисува екрана (монетите са се сменили)
export function spots({ el, btn, snd, purses }) {
  const pic = id => {
    const i = el('img');
    i.src = `icons/p/${id}.webp`;
    i.alt = '';
    i.draggable = false;
    return i;
  };
  const nameOf = id => t(VIEWS.find(v => v.id === id).name);
  return {
    // бутонът при колата: малка снимка и името на мястото
    field(now, open) {
      const f = el('div', 'fld'),
        b = btn('bt', '', open);
      f.id = 's-look';
      b.replaceChildren(pic(now), el('span', '', nameOf(now)));
      f.append(el('span', '', t('Къде караш')), b);
      return f;
    },
    draw(box, now, pick) {
      const at = box.children.length ? box.scrollLeft : -1;
      box.replaceChildren(
        ...VIEWS.map(v => {
          const mine = hasPlace(v.id),
            c = el('div', 'spot' + (mine ? '' : ' shut') + (v.id === now ? ' on' : '')),
            b = btn('spotb', '', () => mine && pick(v.id));
          b.setAttribute('aria-pressed', v.id === now);
          b.disabled = !mine;
          b.replaceChildren(pic(v.id), el('b', '', nameOf(v.id)));
          c.append(b);
          if (!mine) {
            const ok = can(PLACE),
              q = btn('buy', '', () => {
                if (!buyPlace(v.id)) return;
                snd.coins();
                purses();
                pick(v.id, true);
              });
            q.disabled = !ok;
            q.append(el('i', 'coin'), money(PLACE));
            q.setAttribute('aria-label', t('Отключи за {0}', money(PLACE)));
            c.append(q);
            if (!ok) c.append(el('small', '', PLACE - save.coins === 1 ? t('Още 1 монета') : t('Още {0} монети', money(PLACE - save.coins))));
          }
          return c;
        }),
      );
      if (at >= 0) box.scrollLeft = at;
      else {
        const on = box.querySelector('.on');
        if (on) box.scrollLeft = on.offsetLeft - box.offsetLeft - (box.clientWidth - on.offsetWidth) / 2;
      }
    },
  };
}
