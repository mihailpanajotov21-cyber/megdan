// Тест за бавен телефон (speed.html): една и съща картина с 8 коли в няколко вида графика, колко кадъра в секунда дава всеки,
// и дали звукът на двигателя спира. Играта не се променя: записът се връща, както е бил.
import * as THREE from 'three';
import { sync } from './store.js';

const KEY = 'megdan2',
  was = localStorage.getItem(KEY),
  put = () => (was === null ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, was)),
  wait = ms => new Promise(r => setTimeout(r, ms)),
  el = (t, x, css) => {
    const e = document.createElement(t);
    e.textContent = x || '';
    e.style.cssText = css || '';
    return e;
  };
addEventListener('pagehide', put);

// Лек вид на трасето: небето се рисува веднъж и после е картинка, околността се осветява с два цвята вместо с пълно отражение,
// отражения имат само колите и металът.
export function lite(R, play) {
  const S = play.S,
    Sc = S.scene,
    env = Sc.environment,
    I = Sc.environmentIntensity,
    tm = R.toneMapping,
    dome = Sc.children.find(o => o.renderOrder === -10);
  R.toneMapping = THREE.NoToneMapping;
  const cube = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType }),
    eye = new THREE.CubeCamera(1, 20000, cube),
    sky = new THREE.Scene();
  sky.add(dome.clone());
  eye.update(R, sky);
  // цветът на светлината отгоре и отдолу
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }),
    sc = new THREE.Scene(),
    pl = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshStandardMaterial({ color: '#fff', roughness: 1 }));
  sc.environment = env;
  sc.environmentIntensity = I;
  sc.add(pl);
  const see = y => {
    const c = new THREE.PerspectiveCamera(40, 1, 0.1, 10),
      b = new Uint16Array(64);
    c.position.set(0, 3 * y, 0);
    c.up.set(0, 0, 1);
    c.lookAt(0, 0, 0);
    pl.quaternion.copy(c.quaternion);
    R.setRenderTarget(rt);
    R.render(sc, c);
    R.readRenderTargetPixels(rt, 0, 0, 4, 4, b);
    R.setRenderTarget(null);
    return new THREE.Color(...[20, 21, 22].map(i => THREE.DataUtils.fromHalfFloat(b[i])));
  };
  const up = see(1),
    dn = see(-1);
  R.toneMapping = tm;
  const old = dome.material;
  dome.material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { t: { value: cube.texture } },
    vertexShader: old.vertexShader,
    fragmentShader:
      'varying vec3 vD; uniform samplerCube t; void main(){ gl_FragColor=vec4(textureCube(t,vec3(-vD.x,vD.yz)).rgb,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  });
  const cars = new Set();
  for (const k of play.cars)
    k.c.root.traverse(o => {
      for (const m of [].concat(o.material || [])) cars.add(m);
    });
  const seen = new Set();
  Sc.traverse(o => {
    for (const m of [].concat(o.material || [])) {
      if (!m.isMeshStandardMaterial || seen.has(m)) continue;
      seen.add(m);
      if (cars.has(m) || m.metalness > 0.25) {
        m.envMap = env;
        m.envMapIntensity = (m.envMapIntensity ?? 1) * I;
      } else {
        const f = m.onBeforeCompile,
          key = m.customProgramCacheKey();
        m.onBeforeCompile = (s, r) => {
          f.call(m, s, r);
          s.uniforms.hU = { value: up };
          s.uniforms.hD = { value: dn };
          s.fragmentShader = s.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform vec3 hU,hD;')
            .replace(
              '#include <lights_fragment_begin>',
              '#include <lights_fragment_begin>\nirradiance+=3.14159*mix(hD,hU,.5+.5*dot(geometryNormal,(viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz));',
            );
        };
        m.customProgramCacheKey = () => key + 'lite';
      }
      m.needsUpdate = true;
    }
  });
  Sc.environment = null;
}

if (document.documentElement.dataset.speed) (async () => {
  while (!window.app || app.mode !== 'home') await wait(200);
  sync.fn = null; // нищо от теста не отива в акаунта
  const box = document.body.appendChild(
    el('div', '', 'position:fixed;inset:0;z-index:99;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:rgba(20,6,10,.93);color:#fff;font:600 18px/1.35 system-ui,sans-serif;text-align:center;padding:16px'),
  );
  box.append(el('b', 'Тест за бавен телефон', 'font-size:28px'), el('span', 'Трае около минута. Пусни звука на телефона и не пипай екрана. Записът ти в играта не се променя.', 'max-width:34em'));
  const go = el('button', 'Започни', 'font:700 22px system-ui;padding:14px 34px;border:0;border-radius:12px;background:#ffb21e;color:#26060f');
  box.append(go);
  await new Promise(r => (go.onclick = r));
  const { save, R, snd } = app;
  snd.start();
  box.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:99;background:rgba(20,6,10,.85);color:#fff;font:700 20px/1.3 system-ui,sans-serif;text-align:center;padding:10px 20px;border-radius:12px;white-space:nowrap';
  box.replaceChildren('Зарежда…');
  Object.assign(save.opt, { q: 'low', mode: 'race', riv: 7, lvl: 1, view: 0 });
  save.opt.stage.race = 'okolovrastno';
  save.tracks = ['okolovrastno', 'magistralata', 'lunapark'];
  app.start();
  while (!app.play || app.mode !== 'race') await wait(100);
  const P = app.play,
    me = P.me,
    race = document.getElementById('race');
  race.style.visibility = 'hidden';
  // колите стоят на старта: всички измервания са на една и съща картина, а двигателите работят
  let cpu = 0,
    n = 0;
  const fr = P.frame.bind(P);
  P.frame = (dt, now) => {
    const a = performance.now();
    P.t = -2.5;
    me.r.inp.g = 0.8;
    fr(dt, now);
    cpu += performance.now() - a;
    n++;
  };
  const rr = R.render.bind(R);
  R.render = (s, c) => {
    const a = performance.now();
    rr(s, c);
    cpu += performance.now() - a;
  };
  // звукът: силата на двигателите и дали контекстът върви
  const C = snd.ctx,
    an = C?.createAnalyser(),
    buf = new Float32Array(2048),
    S = [];
  an && snd.power.connect(an);
  const t0 = performance.now(),
    ear = setInterval(() => {
      if (!an) return;
      an.getFloatTimeDomainData(buf);
      let s = 0;
      for (const v of buf) s += v * v;
      S.push([(performance.now() - t0) / 1000, Math.sqrt(s / buf.length), C.currentTime]);
    }, 250);
  let k = 1;
  const ratio = v => {
    k = Math.min(devicePixelRatio, v);
    R.setPixelRatio(k);
    R.setSize(innerWidth, innerHeight, false);
  };
  const out = [],
    test = async (name, v, sec = 4) => {
      box.textContent = name;
      ratio(v);
      await wait(1500);
      const T = [];
      cpu = n = 0;
      let last = performance.now(),
        on = true;
      const tick = t => {
        T.push(t - last);
        last = t;
        on && requestAnimationFrame(tick);
      };
      requestAnimationFrame(t => {
        last = t;
        requestAnimationFrame(tick);
      });
      await wait(sec * 1000);
      on = false;
      T.sort((a, b) => a - b);
      const avg = T.reduce((a, b) => a + b, 0) / (T.length || 1);
      out.push([name, Math.round(1000 / avg), Math.round(T[Math.floor(T.length * 0.95)] || 0), (cpu / Math.max(1, n)).toFixed(1), Math.round(innerHeight * k)]);
    };
  // размерът да не се сменя сам, докато мери
  save.opt.q = 'low';
  await test('1. Сега на Low', 1);
  await test('2. Low, съвсем размазано', 0.5);
  await test('3. Low, по-остро', 1.6);
  for (const c of P.cars) if (!c.me) c.c.root.visible = false;
  await test('4. Без другите коли', 1);
  for (const c of P.cars) if (!c.me) c.c.root.visible = true;
  lite(R, P);
  await test('5. Нов лек вид', 1);
  await test('6. Нов лек вид, по-остър', 1.4);
  await test('7. Нов лек вид, най-остър', 1.8);
  clearInterval(ear);
  const dead = S.filter((q, i) => q[0] > 3 && q[1] < 1e-4),
    still = S.length > 8 && S.at(-1)[2] - S[4][2] < 1,
    g = R.getContext(),
    d = g.getExtension('WEBGL_debug_renderer_info');
  put();
  box.style.cssText = 'position:fixed;inset:0;z-index:99;overflow:auto;background:rgba(20,6,10,.8);color:#fff;font:600 16px/1.4 system-ui,sans-serif;padding:14px 24px';
  const tb = el('table', '', 'border-spacing:18px 2px;margin-left:-18px');
  for (const [i, r] of [['Вид', 'кадри в сек', 'най-бавен, ms', 'процесор, ms', 'височина'], ...out].entries()) {
    const tr = tb.insertRow();
    for (const x of r) tr.append(el(i ? 'td' : 'th', String(x), 'text-align:left'));
  }
  box.replaceChildren(
    el('b', 'Готово. Направи снимка на екрана и я прати в чата', 'font-size:20px;display:block'),
    tb,
    el('div', !an ? 'Звук: няма' : `Звук на двигателя: ${dead.length ? 'спря на ' + dead[0][0].toFixed(0) + '-ата секунда, тих ' + dead.length + ' от ' + S.length + ' пъти' : 'не спря'}, сила ${(S.reduce((a, q) => a + q[1], 0) / S.length).toFixed(3)}, ${still ? 'часовникът му е спрял' : 'часовникът му върви'}, ${C.state}, ${C.sampleRate} Hz, буфер ${((C.baseLatency || 0) * 1000).toFixed(0)}+${((C.outputLatency || 0) * 1000).toFixed(0)} ms`),
    el('div', `${d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : ''}, екран ${innerWidth}×${innerHeight} ×${devicePixelRatio}, ядра ${navigator.hardwareConcurrency}, памет ${navigator.deviceMemory || '?'} GB, рисува ${R.info.render.calls} неща, ${Math.round(R.info.render.triangles / 1000)}K триъгълника`, 'font-size:14px;opacity:.85'),
  );
})();
