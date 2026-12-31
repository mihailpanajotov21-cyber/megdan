// Рисунките за колите, табелите и сградите. Смениш ли приложението, телефонът може да вземе паметта на видеокартата
// и всички те се изтриват: след връщането колите са черни. Затова при излизане се пазят копия, а при връщане се рисуват пак.
const make = HTMLCanvasElement.prototype.getContext,
  all = new Set(), // слаби връзки към всички рисунки
  kept = new WeakMap(), // рисунка -> копие
  jobs = new Set();
HTMLCanvasElement.prototype.getContext = function (kind, o) {
  const x = make.call(this, kind, o);
  if (x && kind === '2d' && !this.kept) {
    this.kept = true;
    all.add(new WeakRef(this));
    this.addEventListener('contextrestored', () => {
      const p = redraw(this, x).finally(() => jobs.delete(p));
      jobs.add(p);
    });
  }
  return x;
};
async function redraw(c, x) {
  const b = await kept.get(c);
  if (!b) return;
  const i = await createImageBitmap(b);
  if (i.width !== c.width || i.height !== c.height) return; // междувременно е нарисувана наново
  x.save();
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalAlpha = 1;
  x.filter = 'none';
  x.shadowColor = 'transparent';
  x.globalCompositeOperation = 'copy';
  x.drawImage(i, 0, 0);
  x.restore();
  i.close();
}
const keep = () => {
  for (const w of all) {
    const c = w.deref();
    if (!c) all.delete(w);
    else if (c.width && c.height && !make.call(c, '2d')?.isContextLost?.()) kept.set(c, new Promise(ok => c.toBlob(ok)));
  }
};
document.addEventListener('visibilitychange', () => document.hidden && keep());
addEventListener('pagehide', keep);
// готово е, когато всичко е нарисувано пак; най-много 4 секунди
export async function back() {
  const till = performance.now() + 4000,
    wait = ms => new Promise(r => setTimeout(r, ms));
  await wait(60);
  while (performance.now() < till) {
    if ([...all].some(w => w.deref() && make.call(w.deref(), '2d')?.isContextLost?.())) await wait(60);
    else if (jobs.size) await Promise.race([Promise.allSettled([...jobs]), wait(till - performance.now())]);
    else break;
  }
}
