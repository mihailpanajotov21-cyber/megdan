// Звукът на всяка кола идва от запис на истински двигател (data/snd, откъде е всеки: data/snd/README.md).
// Във файла има по седем откъса с газ и четири без газ, всеки на точни обороти; audio.js ги прелива според оборотите и газта.
// vol: сила; turbo: шум на турбото; jet: реактивен шум; ev: електрическа, без запис (volts в audio.js)
export const MOTORS = {
  petrohan: { vol: 1.18, turbo: 0.6 },
  tenekiata: { vol: 0.97 },
  sharkolia: { vol: 1.02 },
  brasnach: { vol: 1.08 },
  donka: { vol: 0.92 },
  vihren: { vol: 1 },
  krivets: { vol: 1.02 },
  tok: { vol: 1.5, ev: true },
  smyana: { vol: 0.9, turbo: 1 },
  glarus: { vol: 1.12 },
  trakia: { vol: 1.12 },
  sokol: { vol: 1.12 },
  zmey: { vol: 1.18 },
  hala: { vol: 1.13, turbo: 0.8 },
  musala: { vol: 1.16 },
  overkill: { vol: 1.15, jet: 1 },
};

const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
const NEXT = [-1, -1, -1, -1, 2, 4, 6, 8];

// Файлът: дължина на описанието, описанието в JSON, после откъсите, по половин байт на отчет.
// Двигателите: всеки отчет се предсказва от предишните десет (cf), записана е само грешката. Без cf: обикновен IMA ADPCM.
// read() на всеки откъс го разопакова чак когато потрябва, за да не спира играта за дълго наведнъж
export function unpack(buf) {
  const n = new DataView(buf).getUint32(0, true),
    h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))),
    B = new Uint8Array(buf, 4 + n);
  h.loops = h.loops.map(([tag, rpm, len, p0, q0, at, cf]) => ({ tag, rpm, read: () => {
    const d = new Float32Array(len);
    let p = p0,
      q = q0;
    if (cf) {
      const o = cf.length,
        x = new Float64Array(len + o); // първите o са тишина
      for (let i = 0; i < len; i++) {
        const c = (B[at + (i >> 1)] >> (i & 1 ? 4 : 0)) & 15,
          m = c & 7,
          e = ((m + 0.5) * STEP[q]) / 64;
        let v = 0;
        for (let k = 0; k < o; k++) v += cf[k] * x[i + o - 1 - k];
        v = c & 8 ? v - e : v + e;
        q = Math.max(0, Math.min(88, q + NEXT[m]));
        x[i + o] = v;
        d[i] = v / 32768;
      }
      return d.subarray(p); // първите p са само за да влезе в крак: краят на кръга преди началото му
    }
    for (let i = 0; i < len; i++) {
      const c = (B[at + (i >> 1)] >> (i & 1 ? 4 : 0)) & 15,
        s = STEP[q],
        e = (s >> 3) + (c & 4 ? s : 0) + (c & 2 ? s >> 1 : 0) + (c & 1 ? s >> 2 : 0);
      p = Math.max(-32768, Math.min(32767, c & 8 ? p - e : p + e));
      q = Math.max(0, Math.min(88, q + NEXT[c & 7]));
      d[i] = p / 32768;
    }
    return d;
  } }));
  return h;
}
