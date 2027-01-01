// Трасета и писти: средна линия на пътя през STEP метра.
// Отворените трасета се редят от прави и завои по зърно (seed), пистите за обиколки са затворени криви през точки.

export const STEP = 4;
export const LANES = [6, 2, -2, -6]; // средите на четирите ленти по магистралата, отляво надясно, м

// Малък генератор на случайни числа със зърно: едно и също трасе всеки път
export const rng = s => () => (
  (s = Math.imul(s ^ (s >>> 15), 1 | s)),
  (s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s),
  ((s ^ (s >>> 14)) >>> 0) / 4294967296
);

// mode: race от точка до точка, laps обиколки, traffic между колите, drift само плъзгане
// w ширина, grip сцепление, wet мокро, bump хълмистост
export const STAGES = [
  {
    id: 'yazovira',
    mode: 'laps',
    name: 'Язовира',
    sub: 'Плавни завои около водата.',
    seed: 21,
    w: 14,
    grip: 1,
    wet: 0,
    bump: 5,
    laps: 3,
    pts: [
      [0, 0],
      [0, 190],
      [-42, 330],
      [-150, 392],
      [-262, 352],
      [-330, 420],
      [-440, 452],
      [-540, 372],
      [-548, 240],
      [-470, 142],
      [-486, 20],
      [-420, -92],
      [-300, -112],
      [-212, -40],
      [-116, -96],
      [-28, -110],
    ],
  },
  {
    id: 'letishte',
    mode: 'laps',
    sh: 6,
    name: 'Старото летище',
    sub: 'Широко и бързо, с две обратни.',
    seed: 33,
    w: 18,
    grip: 1.03,
    wet: 0,
    bump: 0.6,
    laps: 3,
    pts: [
      [0, 0],
      [0, 330],
      [0, 640],
      [-26, 706],
      [-84, 716],
      [-116, 660],
      [-112, 560],
      [-160, 480],
      [-250, 470],
      [-330, 520],
      [-420, 500],
      [-446, 410],
      [-400, 330],
      [-300, 300],
      [-236, 230],
      [-250, 140],
      [-330, 60],
      [-318, -40],
      [-226, -84],
      [-110, -92],
      [-30, -84],
    ],
  },
  {
    id: 'karierata',
    mode: 'laps',
    sh: 2.6,
    cell: 6.5,
    name: 'Кариерата',
    sub: 'Тясно между мраморни стени.',
    seed: 45,
    w: 12,
    grip: 0.98,
    wet: 0,
    bump: 9,
    laps: 3,
    pts: [
      [0, 0],
      [0, 120],
      [-6, 226],
      [-62, 262],
      [-112, 222],
      [-104, 140],
      [-146, 92],
      [-202, 124],
      [-212, 214],
      [-262, 270],
      [-330, 246],
      [-346, 160],
      [-306, 84],
      [-330, 4],
      [-296, -66],
      [-214, -68],
      [-176, -8],
      [-120, 6],
      [-84, -48],
      [-32, -78],
    ],
  },
  {
    id: 'solnitsite',
    mode: 'laps',
    sh: 8,
    bar: 'rope',
    name: 'Солниците',
    sub: 'Широко и равно, чак до края на света.',
    seed: 61,
    w: 22,
    grip: 1.02,
    wet: 0,
    bump: 0.35,
    laps: 3,
    pts: [
      [0, 0],
      [0, 260],
      [0, 520],
      [-60, 640],
      [-190, 690],
      [-330, 650],
      [-420, 540],
      [-540, 500],
      [-660, 540],
      [-760, 470],
      [-770, 330],
      [-690, 220],
      [-560, 190],
      [-470, 110],
      [-450, -30],
      [-360, -130],
      [-220, -150],
      [-80, -120],
    ],
  },
  {
    id: 'dyunite',
    mode: 'laps',
    sh: 8,
    bar: 'rope',
    name: 'Дюните',
    sub: 'Бързи завои между пясъчни хълмове.',
    seed: 77,
    w: 26,
    grip: 0.99,
    wet: 0,
    bump: 8,
    laps: 3,
    pts: [
      [0, 0],
      [0, 200],
      [0, 400],
      [-30, 530],
      [-140, 600],
      [-280, 580],
      [-400, 610],
      [-500, 700],
      [-640, 690],
      [-710, 570],
      [-680, 420],
      [-600, 290],
      [-590, 140],
      [-640, 0],
      [-600, -150],
      [-470, -210],
      [-310, -180],
      [-160, -190],
      [-40, -130],
    ],
  },
  {
    id: 'gradat',
    mode: 'laps',
    sh: 2.2,
    tight: 1, // стените са до самия път: без колчета и табели
    bar: 'conc',
    barC: '#8b7d6a',
    name: 'Старият град',
    sub: 'Широки улици между старите къщи.',
    seed: 83,
    w: 17.5,
    grip: 0.97,
    wet: 0,
    bump: 5,
    laps: 3,
    pts: [
      [0, 0],
      [0, 157],
      [0, 314],
      [0, 448],
      [-27, 526],
      [-101, 560],
      [-213, 560],
      [-302, 538],
      [-347, 459],
      [-358, 358],
      [-403, 280],
      [-493, 263],
      [-571, 213],
      [-588, 112],
      [-588, -22],
      [-582, -146],
      [-526, -218],
      [-426, -230],
      [-302, -230],
      [-202, -202],
      [-123, -168],
      [-45, -123],
      [-9, -67],
    ],
  },
  {
    id: 'kanyona',
    mode: 'laps',
    sh: 2.4,
    tight: 1,
    bar: 'conc',
    barC: '#a8694a',
    name: 'Каньонът',
    sub: 'Високи скали и три тунела.',
    seed: 95,
    w: 13,
    grip: 1,
    wet: 0,
    bump: 9,
    laps: 3,
    pts: [
      [0, 0],
      [0, 170],
      [40, 290],
      [0, 390],
      [-100, 410],
      [-160, 330],
      [-140, 220],
      [-200, 140],
      [-300, 160],
      [-340, 260],
      [-430, 330],
      [-530, 290],
      [-550, 180],
      [-480, 90],
      [-500, -20],
      [-430, -110],
      [-310, -100],
      [-230, -20],
      [-130, -60],
      [-50, -100],
    ],
  },
  {
    id: 'predela',
    mode: 'race',
    name: 'Предела',
    sub: 'Сух асфалт през мурова гора.',
    seed: 1263,
    turns: 15,
    a: [38, 92],
    r: [58, 125],
    s: [40, 150],
    hair: 0.16,
    same: 0.22,
    maxH: 118,
    w: 13,
    up: 0.018,
    bump: 7,
    grip: 1,
    wet: 0,
  },
  {
    id: 'prohoda',
    mode: 'race',
    name: 'Снежният проход',
    sub: 'Надолу по снега, чак до коледното село.',
    seed: 3916,
    turns: 15,
    a: [42, 100],
    r: [54, 125],
    s: [40, 150],
    hair: 0.3,
    same: 0.2,
    maxH: 124,
    w: 13,
    up: -0.03,
    bump: 6,
    grip: 0.92,
    wet: 0.22,
  },
  {
    id: 'koncheto',
    mode: 'race',
    name: 'Кончето',
    sub: 'Мраморен гребен над облаците.',
    seed: 3127,
    turns: 17,
    a: [22, 66],
    r: [85, 190],
    s: [30, 130],
    hair: 0,
    same: 0.3,
    maxH: 92,
    w: 10.5,
    up: 0.012,
    bump: 12,
    grip: 0.97,
    wet: 0,
  },
  {
    id: 'kaliakra',
    mode: 'race',
    name: 'Калиакра',
    sub: 'Дълги прави край морето.',
    seed: 7,
    turns: 6,
    a: [24, 74],
    r: [150, 330],
    s: [190, 480],
    hair: 0,
    same: 0.25,
    maxH: 90,
    w: 13.5,
    up: 0,
    bump: 4,
    grip: 1.02,
    wet: 0,
  },
  {
    id: 'defileto',
    mode: 'race',
    name: 'Дефилето',
    sub: 'Дъжд и хлъзгав път.',
    seed: 399,
    turns: 17,
    a: [40, 108],
    r: [46, 105],
    s: [35, 120],
    hair: 0.12,
    same: 0.2,
    maxH: 120,
    w: 12,
    up: -0.008,
    bump: 4,
    grip: 0.84,
    wet: 1,
  },
  {
    id: 'okolovrastno',
    mode: 'race',
    name: 'Околовръстното',
    sub: 'Нощ и пълна газ.',
    seed: 5,
    turns: 7,
    a: [30, 86],
    r: [170, 300],
    s: [220, 460],
    hair: 0,
    same: 0.35,
    maxH: 130,
    w: 15,
    up: 0,
    bump: 2.2,
    grip: 1.03,
    wet: 0.25,
  },
  // glide: колата се плъзга по-дълго и по-меко, а стрелката на другата страна я прехвърля, без да прекъсва плъзгането
  {
    id: 'lunapark',
    mode: 'drift',
    glide: 1,
    sh: 5,
    name: 'Лунапаркът',
    sub: 'Широки завои и светлини по здрач.',
    seed: 57,
    w: 26,
    grip: 1,
    wet: 0,
    bump: 1.4,
    laps: 0,
    pts: [
      [0, 0],
      [-18, -66],
      [-37, -133],
      [-64, -207],
      [-128, -249],
      [-207, -229],
      [-265, -184],
      [-314, -168],
      [-383, -170],
      [-460, -145],
      [-508, -81],
      [-504, 0],
      [-455, 65],
      [-395, 102],
      [-360, 142],
      [-336, 216],
      [-279, 287],
      [-199, 284],
      [-144, 213],
      [-115, 146],
      [-71, 111],
      [-17, 67],
    ],
  },
  // jet: спринт от една миля срещу изтребител, сам на пистата
  {
    id: 'pistata',
    mode: 'race',
    jet: 1,
    look: 'letishte',
    name: 'Срещу изтребителя',
    sub: 'Една миля само право. Кой ще е пръв?',
    seed: 33,
    turns: 0,
    run: 1323,
    w: 30,
    sh: 8,
    grip: 1.03,
    wet: 0,
    up: 0,
    bump: 0,
  },
  {
    id: 'magistralata',
    mode: 'traffic',
    gone: 1, // махната е от менюто на 31.12.2026: в Traffic остава само полицията
    sh: 0.55,
    far: 150,
    cell: 12.5,
    name: 'Магистралата',
    sub: 'Разминаванията носят точки само над 200 км/ч: 100, 200, 300…',
    seed: 71,
    w: 16,
    grip: 1.03,
    wet: 0.12,
    laps: 0,
    loop: 2000,
    view: 2240,
  },
  // two: двете леви ленти идват срещу играча
  {
    id: 'nasreshto',
    mode: 'traffic',
    gone: 1,
    two: 1,
    sh: 0.55,
    far: 150,
    cell: 12.5,
    name: 'Насрещно',
    sub: 'Две ленти идват срещу теб. Монетите са двойни. Разминаванията носят точки само над 200 км/ч.',
    seed: 93,
    w: 16,
    grip: 1.03,
    wet: 0.12,
    laps: 0,
    loop: 2000,
    view: 2240,
  },
  // cop: полиция зад теб
  {
    id: 'potera',
    mode: 'traffic',
    cop: 1,
    look: 'magistralata',
    sh: 0.55,
    far: 150,
    cell: 12.5,
    name: 'Полицейско преследване',
    sub: 'Полицията те гони по магистралата. Колко дълго ще издържиш?',
    seed: 71,
    w: 16,
    grip: 1.03,
    wet: 0.12,
    laps: 0,
    loop: 2000,
    view: 2240,
  },
];

const lerp = (a, b, t) => a + (b - a) * t;

export function makePath(c) {
  return c.loop ? straightPath(c) : c.pts ? closedPath(c) : openPath(c);
}

// Права без край: всичко по нея се повтаря през loop метра, а колата се връща с толкова назад, без да се забележи.
function straightPath(c) {
  const N = (c.loop + c.view) / STEP + 1,
    z = Float64Array.from({ length: N }, (_, i) => i * STEP),
    O = () => new Float64Array(N);
  const P = { x: O(), y: O(), z, h: O(), k: O(), n: N, len: (N - 1) * STEP, line: 17, end: N - 3, w: c.w, closed: false, loop: c.loop };
  P.at = j => (j < 0 ? 0 : j > N - 1 ? N - 1 : j);
  return P;
}

// Отворено трасе: права, завой, права. Кривината се заглажда и се интегрира до път.
function openPath(c) {
  const R = rng(c.seed * 7919 + 13),
    L = (a, b) => a + (b - a) * R(),
    seg = [[190, 0]];
  let head = 0,
    last = 1;
  for (let i = 0; i < c.turns; i++) {
    let a = L(...c.a);
    const hp = R() < c.hair;
    if (hp) a = L(128, 168);
    let sg = R() < c.same ? last : -last;
    if (Math.abs(head + sg * a) > c.maxH) sg = head > 0 ? -1 : 1;
    const r = hp ? L(25, 31) : L(...c.r);
    if (hp) seg.push([60, 0]);
    seg.push([((a * Math.PI) / 180) * r + 24, sg / r]);
    head += sg * a;
    last = sg;
    seg.push([L(...c.s) + (hp ? 30 : 0), 0]);
  }
  if (c.run) seg.push([c.run, 0]);
  seg.push([380, 0]);
  const k = [];
  for (const [l, q] of seg) for (let i = 0; i < l; i++) k.push(q);
  let K = Float64Array.from(k);
  const n = K.length;
  for (let p = 0; p < 2; p++) {
    const o = new Float64Array(n),
      w = 12;
    let s = 0;
    for (let i = -w; i < n; i++) {
      if (i + w < n) s += K[i + w];
      if (i - w - 1 >= 0) s -= K[i - w - 1];
      if (i >= 0) o[i] = s / (2 * w + 1);
    }
    K = o;
  }
  let x = 0,
    z = 0,
    h = 0;
  const X = [],
    Z = [],
    H = [],
    C = [];
  for (let i = 0; i < n; i++) {
    if (i % STEP === 0) {
      X.push(x);
      Z.push(z);
      H.push(h);
      C.push(K[i]);
    }
    h += K[i];
    x += Math.sin(h);
    z += Math.cos(h);
  }
  const N = X.length,
    Y = new Float64Array(N),
    ph = [R() * 6, R() * 6, R() * 6];
  let y = 0;
  for (let i = 0; i < N; i++) {
    const s = i * STEP;
    const e = Math.min(1, Math.max(0, (s - 120) / 260)) * Math.min(1, Math.max(0, (N * STEP - 160 - s) / 240));
    const g =
      c.up + e * c.bump * (Math.cos(s * 0.0131 + ph[0]) * 0.0052 + Math.cos(s * 0.0243 + ph[1]) * 0.004 + Math.cos(s * 0.0071 + ph[2]) * 0.0045);
    Y[i] = y;
    y += Math.max(-0.1, Math.min(0.1, g)) * STEP;
  }
  const P = {
    x: Float64Array.from(X),
    y: Y,
    z: Float64Array.from(Z),
    h: Float64Array.from(H),
    k: Float64Array.from(C),
    n: N,
    len: (N - 1) * STEP,
    line: 17,
    end: N - 54,
    w: c.w,
    closed: false,
  };
  P.at = j => (j < 0 ? 0 : j > N - 1 ? N - 1 : j);
  return P;
}

// Затворена писта: крива през точките, изгладена, с дължина точно кратна на STEP.
// Последната точка повтаря първата, за да се рисува пътят без процеп.
function closedPath(c) {
  const p = c.pts,
    m = p.length,
    D = [];
  for (let i = 0; i < m; i++) {
    const [a, b, d, e] = [-1, 0, 1, 2].map(o => p[(i + o + m) % m]),
      q = 160;
    for (let j = 0; j < q; j++) {
      const t = j / q,
        t2 = t * t,
        t3 = t2 * t;
      D.push(
        [0, 1].map(
          v => 0.5 * (2 * b[v] + (d[v] - a[v]) * t + (2 * a[v] - 5 * b[v] + 4 * d[v] - e[v]) * t2 + (3 * b[v] - a[v] - 3 * d[v] + e[v]) * t3),
        ),
      );
    }
  }
  const resample = (A, cnt) => {
    const n = A.length,
      S = [0];
    for (let i = 0; i < n; i++) S.push(S[i] + Math.hypot(A[(i + 1) % n][0] - A[i][0], A[(i + 1) % n][1] - A[i][1]));
    const len = S[n],
      N = cnt || Math.round(len),
      o = [];
    let j = 0;
    for (let i = 0; i < N; i++) {
      const s = (i / N) * len;
      while (S[j + 1] < s) j++;
      const t = (s - S[j]) / (S[j + 1] - S[j] || 1),
        a = A[j],
        b = A[(j + 1) % n];
      o.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]);
    }
    o.len = len;
    return o;
  };
  let A = resample(D);
  for (let it = 0; it < 2; it++) {
    // две минавания с прозорец 25 м
    const n = A.length,
      w = 12;
    A = resample(
      A.map((_, i) => {
        let x = 0,
          z = 0;
        for (let k = -w; k <= w; k++) {
          const q = A[(i + k + n) % n];
          x += q[0];
          z += q[1];
        }
        return [x / (2 * w + 1), z / (2 * w + 1)];
      }),
    );
  }
  const first = resample(A),
    N = Math.round(first.len / STEP),
    sc = (N * STEP) / first.len,
    B = resample(A, N).map(q => [q[0] * sc, q[1] * sc]);
  const x = new Float64Array(N + 1),
    y = new Float64Array(N + 1),
    z = new Float64Array(N + 1),
    h = new Float64Array(N + 1),
    k = new Float64Array(N + 1);
  for (let i = 0; i <= N; i++) {
    x[i] = B[i % N][0];
    z[i] = B[i % N][1];
  }
  let ph = 0;
  for (let i = 0; i <= N; i++) {
    const a = B[(i - 1 + N) % N],
      b = B[(i + 1) % N];
    let q = Math.atan2(b[0] - a[0], b[1] - a[1]);
    if (i) {
      while (q - ph > Math.PI) q -= 2 * Math.PI;
      while (q - ph < -Math.PI) q += 2 * Math.PI;
    }
    h[i] = ph = q;
  }
  const turn = h[N] - h[0];
  for (let i = 0; i <= N; i++) {
    const a = i ? h[i - 1] : h[N - 1] - turn,
      b = i < N ? h[i + 1] : h[1] + turn;
    k[i] = (b - a) / (2 * STEP);
  }
  const R = rng(c.seed * 131 + 7),
    H = [1, 2, 3, 5].map(f => [f, R() * 6.283, (c.bump * (0.35 + 0.65 * R())) / f]),
    Y = i => H.reduce((s, [f, p0, a]) => s + a * Math.cos((i / N) * 6.28318 * f + p0), 0);
  for (let i = 0; i <= N; i++) y[i] = Y(i % N);
  const P = { x, y, z, h, k, n: N + 1, len: N * STEP, line: 17, end: 0, w: c.w, closed: true };
  P.at = j => ((j % N) + N) % N;
  return P;
}

// Най-малкото разстояние между далечни части на пътя: пази пистите да не се застъпват
export function clash(P) {
  let m = 1e9;
  for (let i = 0; i < P.n; i += 2)
    for (let j = i + 30; j < P.n; j += 2) {
      if (P.closed && P.n - j + i < 30) continue;
      const d = Math.hypot(P.x[i] - P.x[j], P.z[i] - P.z[j]);
      if (d < m) m = d;
    }
  return m;
}

// Вихрушките по пътя, по една на място
export function makeThings(P, c) {
  const R = rng(c.seed * 31 + 9),
    h = P.w / 2,
    T = [];
  if (c.mode === 'traffic' || c.mode === 'drift' || c.jet) return T;
  const z = P.closed ? P.len - 120 : P.end * STEP - 200;
  for (let s = P.line * STEP + (P.closed ? 190 : 300); s < z; s += (P.closed ? 330 : 290) + R() * 150)
    T.push({ s, l: (R() * 2 - 1) * (h - 2), i: Math.round(s / STEP), got: 0 });
  return T;
}
