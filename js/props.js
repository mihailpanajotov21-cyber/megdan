// Мрежи за вихрушки, дупки, локви, конуси и пориви върху готово трасе
import * as THREE from 'three';
import { makeThings, rng, STEP } from './track.js';
const tex = (w, h, f, srgb = true) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
export function addThings(S, cfg, L) {
  const P = S.P,
    h = S.h,
    T = (S.things = makeThings(P, cfg)),
    R = rng(cfg.seed + 99),
    scene = S.scene,
    V = (x, y, z) => new THREE.Vector3(x, y, z);
  const crown = l => {
    const a = Math.min(1, Math.abs(l) / h);
    return a < 0.5 ? 0.05 - 0.03 * a : 0.035 - 0.07 * (a - 0.5);
  };
  const pt = (s, l, up) => {
    const f = s / STEP,
      i = Math.min(P.n - 2, Math.floor(f));
    return S.at(i, l)
      .lerp(S.at(i + 1, l), f - i)
      .add(V(0, crown(l) + up, 0));
  };
  const sheet = (list, rl, rs, nl, ns, up, mat, extra) => {
    if (!list.length) return null;
    const p = [],
      uv = [],
      ex = [],
      ix = [];
    for (const t of list) {
      const b = p.length / 3,
        a = rl(t),
        c = rs(t),
        f = R() < 0.5 ? -1 : 1;
      for (let j = 0; j <= ns; j++)
        for (let i = 0; i <= nl; i++) {
          const u = i / nl,
            v = j / ns,
            q = pt(t.s + (v * 2 - 1) * c, t.l + (u * 2 - 1) * a, up);
          p.push(q.x, q.y, q.z);
          uv.push(f > 0 ? u : 1 - u, v);
          if (extra) ex.push(...extra(t, u, v, a, c));
          if (i < nl && j < ns) {
            const k = b + j * (nl + 1) + i;
            ix.push(k, k + nl + 1, k + 1, k + 1, k + nl + 1, k + nl + 2);
          }
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (extra) g.setAttribute('ex', new THREE.Float32BufferAttribute(ex, 4));
    g.setIndex(ix);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.frustumCulled = false;
    scene.add(m);
    return m;
  };
  // вихрушка: прашен стълб, който се върти, и светло петно под него
  {
    const g = new THREE.CylinderGeometry(1.75, 0.34, 4.4, 24, 18, true).translate(0, 2.2, 0),
      u = { tm: { value: 0 }, c: { value: new THREE.Color(L.night ? '#ffd9a0' : '#fff6e6') } },
      m = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: u,
        vertexShader:
          'varying vec2 vU; uniform float tm; void main(){ vU=uv; vec3 p=position; float y=uv.y, a=y*5.0-tm*5.5; p.xz*=1.0+.16*sin(y*9.0-tm*7.0); p.xz+=vec2(sin(a),cos(a))*.42*y*y; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }',
        fragmentShader:
          'varying vec2 vU; uniform float tm; uniform vec3 c; void main(){ float a=vU.x*6.2832, s=sin(a*3.0+vU.y*10.0-tm*12.0)*.5+.5, s2=sin(a*2.0-vU.y*17.0+tm*9.0)*.5+.5; float l=smoothstep(.62,1.0,s)*.85+smoothstep(.82,1.0,s2)*.45; float f=smoothstep(0.0,.10,vU.y)*(1.0-smoothstep(.55,1.0,vU.y)); gl_FragColor=vec4(c,min(1.0,(l*1.15+.20)*f));\n#include <colorspace_fragment>\n }',
      });
    const disc = new THREE.MeshBasicMaterial({
        map: tex(128, 128, (x, w) => {
          const q = x.createRadialGradient(64, 64, 6, 64, 64, 64);
          q.addColorStop(0, 'rgba(255,255,255,.75)');
          q.addColorStop(0.55, 'rgba(255,255,255,.30)');
          q.addColorStop(0.8, 'rgba(255,255,255,.42)');
          q.addColorStop(1, 'rgba(255,255,255,0)');
          x.fillStyle = q;
          x.fillRect(0, 0, w, w);
        }),
        color: u.c.value,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -5,
        polygonOffsetUnits: -5,
      }),
      dg = new THREE.PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2);
    for (const t of T)
      if (t.k === 'v') {
        const o = new THREE.Group(),
          a = new THREE.Mesh(g, m),
          b = new THREE.Mesh(dg, disc);
        a.renderOrder = 5;
        b.renderOrder = 2;
        b.position.y = 0.03;
        b.rotation.set(-Math.atan((P.y[t.i + 1] - P.y[t.i]) / STEP), 0, -Math.atan(S.bank(t.i)));
        o.rotation.y = P.h[t.i];
        o.rotation.order = 'YXZ';
        o.position.copy(pt(t.s, t.l, 0));
        o.add(a, b);
        scene.add(o);
        t.o = o;
      }
    S.tick.push(x => {
      u.tm.value = x;
    });
  }
  // дупки с конус пред тях
  const D = T.filter(t => t.k === 'd');
  if (D.length) {
    const m = new THREE.MeshStandardMaterial({
      map: tex(256, 256, (x, w) => {
        const ring = (r, j, col) => {
          x.fillStyle = col;
          x.beginPath();
          for (let i = 0; i <= 22; i++) {
            const a = (i / 22) * 6.2832,
              q = r * (1 + 0.13 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 7 + j) + 0.05 * Math.sin(a * 11));
            x[i ? 'lineTo' : 'moveTo'](128 + Math.cos(a) * q * 98, 128 + Math.sin(a) * q * 98);
          }
          x.fill();
        };
        ring(1, 0, L.night ? '#d9c6a6' : '#a59a8a');
        ring(0.86, 0, '#4a4138');
        ring(0.8, 0.4, '#0b0a09');
        x.fillStyle = '#2b2622';
        for (let i = 0; i < 60; i++) {
          const a = i * 2.4,
            q = 12 + ((i * 37) % 58);
          x.fillRect(128 + Math.cos(a) * q, 128 + Math.sin(a) * q, 5, 4);
        }
      }),
      transparent: true,
      roughness: 1,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      depthWrite: false,
    });
    const o = sheet(
      D,
      t => t.r + 0.28,
      t => (t.r + 0.28) * 1.25,
      3,
      3,
      0.012,
      m,
    );
    o.renderOrder = 1;
    const g = (() => {
      const a = new THREE.CylinderGeometry(0.035, 0.17, 0.62, 12, 6).translate(0, 0.33, 0),
        b = new THREE.BoxGeometry(0.42, 0.04, 0.42).translate(0, 0.02, 0),
        pos = [],
        nor = [],
        col = [];
      for (const q of [a, b]) {
        const n = q.toNonIndexed(),
          p = n.attributes.position,
          k = n.attributes.normal;
        for (let i = 0; i < p.count; i++) {
          pos.push(p.getX(i), p.getY(i), p.getZ(i));
          nor.push(k.getX(i), k.getY(i), k.getZ(i));
        }
        for (let i = 0; i < p.count; i += 3) {
          const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3,
            w = q === a && ((y > 0.24 && y < 0.33) || (y > 0.43 && y < 0.53));
          for (let j = 0; j < 3; j++) col.push(...(w ? [1, 1, 1] : [1, 0.16, 0.02]));
        }
      }
      const o = new THREE.BufferGeometry();
      o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      return o;
    })();
    const k = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, color: L.night ? '#d8c4ae' : '#ffffff' }), D.length),
      M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      E = new THREE.Euler(),
      one = V(1.25, 1.25, 1.25);
    k.frustumCulled = false;
    D.forEach((t, i) => {
      t.c = { i, p: pt(t.s - t.r - 0.75, t.l, 0), v: V(0, 0, 0), a: [0, R() * 6, 0], w: [0, 0, 0], y0: 0 };
      t.c.y0 = t.c.p.y;
      M.compose(t.c.p, Q.setFromEuler(E.set(...t.c.a)), one);
      k.setMatrixAt(i, M);
    });
    scene.add(k);
    const fly = new Set();
    let last = 0;
    S.knock = (t, vx, vz) => {
      const c = t.c;
      if (!c || c.fl) return;
      c.fl = 1;
      c.v.set(vx * 0.75 + (Math.random() - 0.5) * 7, 5 + Math.random() * 5, vz * 0.75 + (Math.random() - 0.5) * 7);
      c.w = [Math.random() * 16 - 8, Math.random() * 8, Math.random() * 16 - 8];
      c.t = 2.6;
      fly.add(c);
    };
    S.tick.push(x => {
      const dt = Math.min(0.05, Math.max(0, x - last));
      last = x;
      if (!fly.size) return;
      for (const c of fly) {
        c.t -= dt;
        c.v.y -= 14 * dt;
        c.p.addScaledVector(c.v, dt);
        if (c.p.y < c.y0 + 0.1 && c.v.y < 0) {
          c.v.y *= -0.4;
          c.v.x *= 0.6;
          c.v.z *= 0.6;
          c.p.y = c.y0 + 0.1;
        }
        for (let j = 0; j < 3; j++) c.a[j] += c.w[j] * dt;
        M.compose(c.p, Q.setFromEuler(E.set(...c.a)), one);
        k.setMatrixAt(c.i, M);
        if (c.t < 0) fly.delete(c);
      }
      k.instanceMatrix.needsUpdate = true;
    });
  }
  // локви
  const W = T.filter(t => t.k === 'l');
  if (W.length) {
    const m = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: tex(256, 256, (x, w) => {
        const q = x.createRadialGradient(128, 128, 10, 128, 128, 118);
        q.addColorStop(0, '#4c3a24');
        q.addColorStop(0.72, '#6f5637');
        q.addColorStop(0.9, '#94785080');
        q.addColorStop(1, '#94785000');
        x.fillStyle = '#7d633f';
        x.fillRect(0, 0, w, w);
        x.fillStyle = q;
        x.fillRect(0, 0, w, w);
        x.strokeStyle = 'rgba(226,214,190,.55)';
        x.lineWidth = 2;
        for (let i = 0; i < 9; i++) {
          const X = 60 + ((i * 53) % 140),
            Y = 60 + ((i * 89) % 140);
          for (const e of [5, 11]) {
            x.beginPath();
            x.arc(X, Y, e, 0, 7);
            x.stroke();
          }
        }
      }),
      roughness: 0.1,
      metalness: 0,
      envMapIntensity: 1.5,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      alphaMap: tex(
        256,
        256,
        (x, w) => {
          x.fillStyle = '#000';
          x.fillRect(0, 0, w, w);
          x.filter = 'blur(5px)';
          x.fillStyle = '#e8e8e8';
          x.beginPath();
          for (let i = 0; i <= 40; i++) {
            const a = (i / 40) * 6.2832,
              q = 92 * (1 + 0.12 * Math.sin(a * 3 + 2) + 0.09 * Math.sin(a * 5));
            x[i ? 'lineTo' : 'moveTo'](128 + Math.cos(a) * q, 128 + Math.sin(a) * q);
          }
          x.fill();
        },
        false,
      ),
    });
    const o = sheet(
      W,
      t => t.r + 0.5,
      t => t.len + 0.5,
      4,
      5,
      0.012,
      m,
    );
    o.renderOrder = 1;
  }
  // пориви: прах, който пресича пътя, и ветропоказател
  const G = T.filter(t => t.k === 'p');
  if (G.length) {
    const u = { tm: { value: 0 } },
      m = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: u,
        vertexShader: 'attribute vec4 ex; varying vec4 vE; void main(){ vE=ex; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
        fragmentShader:
          'varying vec4 vE; uniform float tm; void main(){ float q=vE.y*1.25+sin(vE.x*.35+tm)*.35, row=floor(q), r=fract(sin(row*12.9898)*43758.5453), x=vE.x*vE.z*-.105-tm*(1.3+r*1.2)+r*9.0, f=fract(-x); f=1.0-f; float ln=smoothstep(.0,.62,f)*(1.0-smoothstep(.90,1.0,f)), th=smoothstep(.42,.06,abs(fract(q)-.5)); gl_FragColor=vec4(.97,.92,.80,ln*th*sin(3.1416*vE.w)*.62*step(.38,r)); }',
      });
    const w = h + 4;
    const o = sheet(
      G,
      () => w,
      t => t.len,
      6,
      24,
      0.3,
      m,
      (t, a, v, A, c) => [(a * 2 - 1) * A, t.s + (v * 2 - 1) * c, t.dir, v],
    );
    o.renderOrder = 4;
    S.tick.push(x => {
      u.tm.value = x;
    });
    const pole = new THREE.CylinderGeometry(0.05, 0.07, 5.2, 8).translate(0, 2.2, 0),
      pm = new THREE.MeshStandardMaterial({ color: '#e9e9e6', roughness: 0.5 }),
      sg = new THREE.CylinderGeometry(0.42, 0.2, 2.7, 14, 5, true).rotateZ(Math.PI / 2).translate(-1.4, 0, 0),
      sm = new THREE.MeshStandardMaterial({
        side: THREE.DoubleSide,
        roughness: 0.8,
        map: tex(8, 160, (x, a, b) => {
          for (let i = 0; i < 5; i++) {
            x.fillStyle = i % 2 ? '#fff' : '#e2451c';
            x.fillRect(0, (i * b) / 5, a, b / 5 + 1);
          }
        }),
      }),
      socks = [];
    for (const t of G)
      for (const e of [-1, 1]) {
        const i = Math.max(1, Math.round((t.s - t.len + 14) / STEP)),
          a = new THREE.Mesh(pole, pm),
          b = new THREE.Mesh(sg, sm);
        a.position.copy(S.at(i, e * (h + 3.4), -0.6));
        a.rotation.y = P.h[i];
        b.position.y = 4.7;
        b.rotation.y = t.dir > 0 ? Math.PI : 0;
        a.add(b);
        scene.add(a);
        socks.push(b);
      }
    S.tick.push(x => {
      socks.forEach((b, i) => {
        b.rotation.z = Math.sin(x * 7 + i) * 0.1;
      });
    });
  }
}
