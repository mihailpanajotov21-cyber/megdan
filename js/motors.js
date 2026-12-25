// Звукът на всяка кола. Вместо гладки тонове: всеки цилиндър гърми отделно, газта минава през ауспуха и резонира, а накрая се чува изкривено, както от истински двигател.
// Записите се смятат на телефона при зареждане на състезанието: по три оборота (ниски, средни, високи), с газ и без газ. Няма звукови файлове.
// fire: кога в цикъла гърми всеки цилиндър [фаза, тръба, сила]; revs: на колко оборота е цикълът; hi: най-високите обороти
// pipe: дължина на двете тръби, м; echo: колко се връща от края им; mix: колко се чува втората тръба
// snap: колко остър е гърмежът; air: шум на газта; vary: колко е неравен; body: резонанси [Hz, острота, сила]; dirt: изкривяване; dark: над колко Hz заглъхва
// turbo, whine, jet: колко силно свири; pop: пукане при пусната газ; crack: изстрел при смяна на предавка; flut: турбото се дави на пресекулки
const even = (n, bank = i => i % 2, g = () => 1) => Array.from({ length: n }, (_, i) => [i / n, bank(i), g(i)]);
// V8 с кръстат вал: от всяка страна гърми неравно, оттам е ръмженето „поту-поту“
const CROSS = [0, 1, 1, 0, 1, 0, 0, 1].map((b, i) => [i / 8, b, [1, 0.86, 1.05, 0.93, 0.9, 1.06, 0.84, 1][i]]);
const FLAT4 = [[0, 0, 1], [0.25, 0, 0.78], [0.5, 1, 1.04], [0.75, 1, 0.82]];

export const MOTORS = {
  // рали, боксер с 4 цилиндъра и голямо турбо
  petrohan: { hi: 7600, fire: FLAT4, pipe: [1.5, 2.5], echo: 0.62, mix: 0.75, snap: 1, air: 0.5, vary: 0.16, body: [[210, 3, 0.9], [640, 4, 0.7], [1500, 5, 0.4]], dirt: 2.6, dark: 5200, turbo: 0.8, flut: 1, pop: 1, crack: 0.8, vol: 1 },
  // мотор от мотоциклет в ламаринена кутия: ламарината звънти
  tenekiata: { hi: 13200, fire: even(4, () => 0, i => [1, 0.9, 1.04, 0.95][i]), pipe: [0.7, 0.7], echo: 0.5, mix: 0, snap: 0.7, air: 0.35, vary: 0.1, body: [[900, 9, 0.8], [1720, 16, 0.9], [2890, 20, 0.6]], dirt: 2.2, dark: 8000, pop: 0.35, crack: 0.5, vol: 0.85 },
  // американски V8
  sharkolia: { hi: 6800, fire: CROSS, pipe: [2.1, 2.7], echo: 0.6, mix: 0.45, snap: 1.35, air: 0.4, vary: 0.22, body: [[130, 2.5, 0.9], [340, 3, 0.9], [900, 4, 0.8]], dirt: 3.4, dark: 6000, pop: 0.7, crack: 0.5, vol: 1.1 },
  // V10
  brasnach: { hi: 9000, fire: even(10, i => i % 2, i => 1 - (i % 5) * 0.045), pipe: [1.2, 1.35], echo: 0.55, mix: 0.7, snap: 0.75, air: 0.35, vary: 0.09, body: [[420, 4, 0.8], [1150, 5, 0.7], [2600, 6, 0.4]], dirt: 2.4, dark: 7200, pop: 0.6, crack: 1, vol: 0.95 },
  // стара състезателка: 6 цилиндъра в редица, права тръба, карбуратори
  donka: { hi: 8000, fire: even(6, () => 0, i => [1, 0.8, 0.95, 1.05, 0.84, 0.97][i]), pipe: [1.9, 1.9], echo: 0.66, mix: 0, snap: 0.9, air: 0.55, vary: 0.17, body: [[300, 4, 0.9], [780, 5, 0.9], [1900, 6, 0.5]], dirt: 3.2, dark: 6000, pop: 0.8, crack: 0.3, vol: 1 },
  // боксер с 6 цилиндъра
  vihren: { hi: 9000, fire: even(6, i => i % 2, i => [1, 0.88, 1.03, 0.9, 1.05, 0.86][i]), pipe: [1.0, 1.25], echo: 0.58, mix: 0.6, snap: 0.75, air: 0.45, vary: 0.12, body: [[520, 5, 0.9], [1320, 6, 0.9], [2400, 7, 0.5]], dirt: 2.7, dark: 7000, pop: 0.5, crack: 0.7, vol: 0.95 },
  // V8 с плосък вал: пищи
  krivets: { hi: 9200, fire: even(8, i => i % 2, i => (i % 4 ? 0.92 : 1.08)), pipe: [0.85, 0.95], echo: 0.52, mix: 0.85, snap: 0.6, air: 0.3, vary: 0.08, body: [[700, 5, 0.8], [1600, 6, 0.9], [3200, 7, 0.55]], dirt: 2.6, dark: 8500, pop: 0.7, crack: 1, vol: 0.9 },
  // V8 с механичен компресор: воят му е над всичко
  tok: { hi: 7600, fire: CROSS, pipe: [1.4, 1.9], echo: 0.55, mix: 0.6, snap: 1.05, air: 0.35, vary: 0.13, body: [[180, 3, 1], [560, 4, 0.8], [1400, 5, 0.45]], dirt: 3, dark: 5200, whine: 1, pop: 0.6, crack: 0.9, vol: 1 },
  // 6 в редица с две турбини
  smyana: { hi: 8400, fire: even(6, () => 0, i => [1, 0.95, 1.02, 0.96, 1.03, 0.94][i]), pipe: [1.6, 1.6], echo: 0.6, mix: 0, snap: 1, air: 0.3, vary: 0.07, body: [[250, 3.5, 0.9], [850, 5, 0.7], [1700, 6, 0.35]], dirt: 2.3, dark: 5000, turbo: 1, pop: 0.45, crack: 0.5, vol: 1 },
  // роторен двигател: „брап-брап“
  glarus: { hi: 9600, revs: 4, fire: even(8, () => 0, i => [1.15, 0.7, 1, 0.55, 1.1, 0.75, 0.9, 0.6][i]), pipe: [1.1, 1.1], echo: 0.64, mix: 0, snap: 0.55, air: 0.6, vary: 0.24, body: [[380, 4, 0.8], [1050, 6, 1], [2200, 8, 0.8]], dirt: 3.8, dark: 7600, pop: 1, crack: 0.5, vol: 0.92 },
  // голям плавен V12
  trakia: { hi: 8000, fire: even(12, i => i % 2, i => 1 - (i % 3) * 0.05), pipe: [2.0, 2.25], echo: 0.6, mix: 0.8, snap: 1.1, air: 0.3, vary: 0.07, body: [[160, 3, 1.1], [480, 4, 0.8], [1250, 5, 0.5]], dirt: 2.2, dark: 5400, pop: 0.35, crack: 0.5, vol: 1 },
  // 5 цилиндъра с турбо: жужи и се люлее
  sokol: { hi: 8600, fire: even(5, () => 0, i => [1.1, 0.8, 1, 0.72, 0.95][i]), pipe: [1.3, 1.3], echo: 0.64, mix: 0, snap: 0.85, air: 0.4, vary: 0.13, body: [[330, 4, 0.8], [980, 6, 1], [2100, 8, 0.6]], dirt: 3, dark: 6200, turbo: 0.6, flut: 1, pop: 0.8, crack: 0.8, vol: 0.98 },
  // тежък V12, който бълва огън
  zmey: { hi: 7800, fire: even(12, i => +(i % 12 > 5), i => (i % 6 === 0 ? 1.25 : 0.85)), pipe: [2.4, 3.1], echo: 0.68, mix: 0.7, snap: 1.3, air: 0.6, vary: 0.18, body: [[110, 2.5, 1.2], [290, 3, 1], [720, 4, 0.7]], dirt: 4, dark: 4600, pop: 1.4, crack: 1.2, vol: 1.08 },
  // W16 с четири турбини
  hala: { hi: 7200, fire: even(16, i => i % 2, i => [1, 0.8, 0.95, 1.1][i % 4]), pipe: [1.8, 2.6], echo: 0.62, mix: 0.65, snap: 1.25, air: 0.5, vary: 0.12, body: [[140, 3, 1.1], [410, 4, 0.9], [1000, 5, 0.5]], dirt: 2.8, dark: 4600, turbo: 1.3, pop: 0.6, crack: 0.9, vol: 1.05 },
  // пищяща като от Формула 1
  musala: { hi: 14500, fire: even(10, i => i % 2, i => 1 - (i % 5) * 0.03), pipe: [0.62, 0.7], echo: 0.48, mix: 0.8, snap: 0.42, air: 0.3, vary: 0.06, body: [[900, 5, 0.7], [2100, 6, 0.9], [3600, 7, 0.6]], dirt: 2.6, dark: 10000, pop: 0.8, crack: 1.3, vol: 0.85 },
  // V16 и реактивен двигател
  overkill: { hi: 8800, fire: even(16, i => i % 2, i => [1.1, 0.78, 1, 0.86][i % 4]), pipe: [2.2, 3], echo: 0.66, mix: 0.7, snap: 1.2, air: 0.55, vary: 0.13, body: [[95, 2.5, 1.2], [260, 3, 1], [900, 5, 0.6]], dirt: 3.6, dark: 5200, jet: 1, pop: 0.9, crack: 1.2, vol: 1 },
};

const RATE = 32000;
export const AT = [0.13, 0.42, 0.86]; // на кои обороти (дял от скалата) са записите
export const rpmOf = (s, r) => 900 + r * (s.hi - 900);
// случайност, която винаги е една и съща: повторението на записа не се чува като щракване
const dice = n => () => (n = (n * 1664525 + 1013904223) >>> 0) / 4294967296;

// Един запис: s двигател, rpm обороти, on с газ ли е. Връща отчетите и точните обороти, на които е
export function bake(s, rpm, on, seed = 7) {
  const cyc = (60 / rpm) * (s.revs || 2),
    C = Math.max(5, Math.round(0.95 / cyc)),
    N = Math.round(C * cyc * RATE),
    per = N / C,
    R = dice(seed + Math.round(rpm)),
    tube = [new Float32Array(N), new Float32Array(N)],
    rise = s.snap * (0.00011 + 0.0034 * Math.pow(cyc, 1.05)) * (on ? 1 : 1.9) * RATE,
    wild = s.vary * (on ? 1 : 2) * (rpm < 2600 ? 1.5 : 1);
  for (let c = 0; c < C; c++)
    for (const [a, b, g] of s.fire) {
      const t0 = (c + a) * per + (R() - 0.5) * wild * per * 0.03,
        amp = g * (1 + (R() - 0.5) * 2 * wild) * (!on && R() < 0.12 ? 1.7 : 1),
        len = Math.ceil(rise * 11),
        i0 = Math.floor(t0),
        x = tube[b];
      let n = 0;
      for (let i = 0; i < len; i++) {
        const q = (i + 1 - (t0 - i0)) / rise;
        if (q <= 0) continue;
        n += (R() * 2 - 1 - n) * 0.62;
        // рязък скок на налягането, после подналягане; шумът идва с газта
        const p = q * Math.exp(1 - q) - 0.42 * (q / 3.2) * Math.exp(1 - q / 3.2);
        x[(((i0 + i) % N) + N) % N] += amp * (p + n * s.air * (on ? 1 : 0.55) * Math.exp(-q / 3.4) * Math.min(1, q));
      }
    }
  // ауспухът: звукът се връща от края на тръбата обърнат и притъпен
  const y = new Float32Array(N);
  tube.forEach((x, b) => {
    const D = Math.max(2, Math.round((2 * s.pipe[b] * RATE) / 480)),
      v = new Float32Array(N),
      k = b ? s.mix : 1;
    if (!k) return;
    let lp = 0;
    for (let pass = 0; pass < 3; pass++)
      for (let i = 0; i < N; i++) {
        lp += (v[(i - D + N) % N] - lp) * 0.55;
        v[i] = x[i] - s.echo * lp;
        if (pass === 2) y[i] += v[i] * k;
      }
  });
  // резонансите на колата
  const z = Float32Array.from(y);
  for (const [f, q, g] of s.body) {
    const w = (2 * Math.PI * f) / RATE,
      al = Math.sin(w) / (2 * q),
      a0 = 1 + al,
      b0 = al / a0,
      a1 = (-2 * Math.cos(w)) / a0,
      a2 = (1 - al) / a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let pass = 0; pass < 2; pass++)
      for (let i = 0; i < N; i++) {
        const v = b0 * (y[i] - x2) - a1 * y1 - a2 * y2;
        x2 = x1; x1 = y[i]; y2 = y1; y1 = v;
        if (pass) z[i] += v * g * 2.4;
      }
  }
  // без постоянно налягане и без бумтене, което телефонът не може да изсвири; после изкривяване и притъпяване
  let sum = 0;
  const edge = 1 - Math.exp((-2 * Math.PI * 900) / RATE); // над 900 Hz е по-силно: оттам идва остротата, а малкият говорител точно това чува
  for (let i = 0, e = 0, pass = 0; pass < 2; pass++)
    for (i = 0; i < N; i++) {
      e += (z[i] - e) * edge;
      if (pass) y[i] = z[i] + (z[i] - e) * (on ? 1.5 : 0.5);
    }
  z.set(y);
  const hp = 1 - Math.exp((-2 * Math.PI * 85) / RATE),
    lpk = 1 - Math.exp((-2 * Math.PI * s.dark * (on ? 1.15 : 0.5)) / RATE);
  let d = 0;
  for (let i = 0; i < N; i++) d += (z[i] - d) * hp;
  for (let i = 0; i < N; i++) { d += (z[i] - d) * hp; z[i] -= d; sum += z[i] * z[i]; }
  const drive = (s.dirt * (on ? 1 : 0.6) * 0.36) / Math.sqrt(sum / N);
  let l1 = 0, l2 = 0;
  for (let i = N - 400; i < N; i++) { l1 += (Math.tanh(z[i] * drive) - l1) * lpk; l2 += (l1 - l2) * lpk; }
  sum = 0;
  for (let i = 0; i < N; i++) {
    const v = z[i] * drive;
    l1 += (Math.tanh(v + 0.18 * v * v / (1 + Math.abs(v))) - l1) * lpk; // леко несиметрично: дава и четните обертонове
    l2 += (l1 - l2) * lpk;
    z[i] = l2 * 0.4 + l1 * 0.6;
    sum += z[i];
  }
  const dc = sum / N;
  sum = 0;
  for (let i = 0; i < N; i++) { z[i] -= dc; sum += z[i] * z[i]; }
  const n = 0.2 / Math.sqrt(sum / N);
  for (let i = 0; i < N; i++) z[i] *= n;
  return { data: z, rpm: ((60 * (s.revs || 2)) / per) * RATE, rate: RATE };
}

// Един пукот от ауспуха
export function bang(s, seed) {
  const R = dice(seed), N = Math.round(RATE * (0.09 + 0.07 * R())), z = new Float32Array(N), D = Math.round((2 * s.pipe[0] * RATE) / 480), at = RATE * (0.004 + 0.006 * R());
  let lp = 0, top = 0;
  for (let i = 0; i < N; i++) {
    const e = Math.exp(-i / at) * Math.min(1, i / 12), x = (R() * 2 - 1) * e * 1.2 + Math.sin((i / RATE) * 2 * Math.PI * (190 - i * 0.02)) * Math.exp(-i / (RATE * 0.022)) * 0.8;
    lp += ((i >= D ? z[i - D] : 0) - lp) * 0.5;
    z[i] = x - s.echo * lp;
    top = Math.max(top, Math.abs(z[i]));
  }
  for (let i = 0; i < N; i++) z[i] = Math.tanh((z[i] / top) * 2.4) * 0.9 * (1 - i / N);
  return z;
}
