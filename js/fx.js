// Сенки, фарове, прах, искри, следи от гуми
import { badgeSvg } from './badge.js';
import * as THREE from 'three';

const canvasTex = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  return new THREE.CanvasTexture(c);
};
let blobT, beamT, twinT, geoP;

// Печена сянка под колата (от модела) и мека сянка по посока на слънцето
export function shade(fleet, car, id, sun) {
  geoP ||= new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  blobT ||= canvasTex(128, 128, x => {
    const g = x.createRadialGradient(64, 64, 6, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.55, 'rgba(0,0,0,.72)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
  });
  const c = fleet.by[id];
  c.tx ||= (() => {
    const t = new Uint8Array(112 * 56 * 4);
    for (let i = 0; i < 112 * 56; i++) {
      const x = (i % 112) / 111,
        y = Math.floor(i / 112) / 55,
        e = Math.min(1, Math.min(x, 1 - x) * 9, Math.min(y, 1 - y) * 7);
      t[i * 4 + 3] = (255 - c.g[i]) * e;
    }
    const q = new THREE.DataTexture(t, 112, 56);
    q.magFilter = q.minFilter = THREE.LinearFilter;
    q.needsUpdate = true;
    return q;
  })();
  const mat = (map, opacity, off) =>
    new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      opacity,
      depthWrite: false,
      color: '#000',
      polygonOffset: true,
      polygonOffsetFactor: off,
      polygonOffsetUnits: off,
    });
  const g = new THREE.Group(),
    m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), mat(c.tx, 1, -4));
  m.position.y = 0.03;
  m.renderOrder = 2;
  m.material.userData.keepMap = true;
  g.add(m);
  if (sun) {
    const b = new THREE.Mesh(geoP, mat(blobT, sun, -3));
    b.scale.set(3.0, 1, 5.9);
    b.position.y = 0.02;
    b.renderOrder = 1;
    b.userData.keep = true;
    g.add(b);
    car.sunB = b;
  }
  car.root.add(g);
  return g;
}

// Светлина на фаровете по пътя: ширина и дължина, м
const BEAM = [6.6, 46];
export function beam() {
  beamT ||= canvasTex(128, 256, x => {
    // два тесни и дълги лъча, които почти не се разтварят
    x.filter = 'blur(4px)';
    for (const s of [-1, 1]) {
      const g = x.createLinearGradient(0, 250, 0, 6);
      g.addColorStop(0, 'rgba(255,248,230,.46)');
      g.addColorStop(0.2, 'rgba(255,246,224,.34)');
      g.addColorStop(0.55, 'rgba(255,244,220,.16)');
      g.addColorStop(1, 'rgba(255,240,210,0)');
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(64 + s * 25, 252);
      x.lineTo(64 + s * 11, 252);
      x.lineTo(64 - s * 4, 6);
      x.lineTo(64 + s * 50, 6);
      x.fill();
    }
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(BEAM[0], BEAM[1])
      .rotateX(-Math.PI / 2)
      .rotateY(Math.PI)
      .translate(0, 0.07, BEAM[1] / 2 + 1.9),
    new THREE.MeshBasicMaterial({
      map: beamT,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -6,
      polygonOffsetUnits: -6,
    }),
  );
  m.renderOrder = 3;
  m.userData.keep = true;
  return m;
}

// Сиянието пред колата при присветване: вижда се около нея и отзад
export function glow() {
  const t = canvasTex(128, 128, x => {
    const g = x.createRadialGradient(64, 64, 2, 64, 64, 63);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.18, 'rgba(255,248,228,.62)');
    g.addColorStop(0.5, 'rgba(255,240,208,.17)');
    g.addColorStop(1, 'rgba(255,236,200,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
  });
  const m = new THREE.SpriteMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0 }),
    g = new THREE.Group();
  for (const s of [-1, 1]) {
    const q = new THREE.Sprite(m);
    q.position.set(s * 0.78, 0.62, 2.45);
    q.scale.set(4.6, 2.5, 1);
    q.userData.keep = true;
    g.add(q);
  }
  g.visible = false;
  g.set = k => {
    g.visible = k > 0.02;
    m.opacity = k;
  };
  g.dispose = () => {
    t.dispose();
    m.dispose();
  };
  return g;
}

// Два насрещни фара отдалече: материал за сиянието им
export function twin() {
  twinT ||= canvasTex(128, 80, x => {
    for (const [X, r, a] of [
      [44, 40, 0.85],
      [84, 40, 0.85],
      [64, 62, 0.3],
    ]) {
      const g = x.createRadialGradient(X, 40, 0, X, 40, r);
      g.addColorStop(0, `rgba(255,250,238,${a})`);
      g.addColorStop(0.12, `rgba(255,246,226,${a * 0.62})`);
      g.addColorStop(0.38, `rgba(255,238,206,${a * 0.16})`);
      g.addColorStop(1, 'rgba(255,232,196,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 80);
    }
  });
  return new THREE.MeshBasicMaterial({ map: twinT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
}

// Частици: 0 прах и дим, 1 искри
// Табелка с името над колата на друг играч
export function tag(name, rank = -1) {
  const c = document.createElement('canvas'),
    x = c.getContext('2d'),
    F = '800 58px SofiaX, "Arial Narrow", sans-serif';
  x.font = F;
  const w = Math.ceil(x.measureText(name).width),
    b = rank >= 0 ? 84 : 0; // място за иконата на ранга
  c.width = w + 44 + b;
  c.height = 84;
  x.fillStyle = 'rgba(38,6,15,.72)';
  x.beginPath();
  x.roundRect ? x.roundRect(0, 0, c.width, 84, 14) : x.rect(0, 0, c.width, 84);
  x.fill();
  x.font = F;
  x.fillStyle = '#f3e9ea';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(name, 22 + b + w / 2, 45);
  const m = new THREE.CanvasTexture(c);
  m.colorSpace = THREE.SRGBColorSpace;
  if (b) {
    const im = new Image();
    im.onload = () => {
      x.drawImage(im, 12, 4, 82, 76);
      m.needsUpdate = true;
    };
    im.src = 'data:image/svg+xml,' + encodeURIComponent(badgeSvg(rank, 152));
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: m, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  s.k = c.width / c.height;
  s.renderOrder = 6;
  return s;
}

export function makeDust(scene, lum = 1, n = 420) {
  // lum: колко е светло, нощем прахта и димът не светят
  const p = new Float32Array(n * 3),
    a = new Float32Array(n * 4).fill(9),
    v = new Float32Array(n * 3),
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('a', new THREE.BufferAttribute(a, 4));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ph: { value: 700 }, lum: { value: lum } },
      vertexShader:
        'attribute vec4 a; varying vec4 vA; uniform float ph; void main(){ vA=a; vec4 q=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*q; float s=a.y<.5?mix(.35,2.6,min(a.x,1.0)):.04; gl_PointSize=a.x>1.0?0.0:s*ph/max(-q.z,.5); }',
      fragmentShader:
        'varying vec4 vA; uniform float lum; void main(){ vec2 u=gl_PointCoord*2.-1.; float d=1.-dot(u,u); if(d<0.||vA.x>1.)discard; vec3 c=vA.y<.5?mix(vec3(.78,.77,.76),vec3(.47,.40,.32),vA.z)*lum:vec3(3.0,1.7,.5); gl_FragColor=vec4(c,vA.y<.5?d*(1.-vA.x)*.34*vA.w:1.-vA.x);} ',
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 7;
  scene.add(m);
  let k = 0;
  return {
    m,
    add(x, y, z, vx, vy, vz, kind, tone, al = 1) {
      p.set([x, y, z], k * 3);
      v.set([vx, vy, vz], k * 3);
      a.set([0, kind, tone, al], k * 4);
      k = (k + 1) % n;
    },
    shift(T) {
      for (let i = 0; i < n; i++) p[i * 3 + 2] -= T;
    },
    tick(dt) {
      for (let i = 0; i < n; i++) {
        if (a[i * 4] > 1) continue;
        const spark = a[i * 4 + 1] > 0.5;
        a[i * 4] += dt * (spark ? 2.6 : 1.15);
        for (let j = 0; j < 3; j++) p[i * 3 + j] += v[i * 3 + j] * dt;
        if (spark) v[i * 3 + 1] -= 11 * dt;
        else {
          v[i * 3] *= 0.97;
          v[i * 3 + 2] *= 0.97;
        }
      }
      g.attributes.position.needsUpdate = true;
      g.attributes.a.needsUpdate = true;
    },
  };
}

// Следи от гуми: пръстен от къси лентички
export function makeSkid(scene, n = 700) {
  const p = new Float32Array(n * 12),
    a = new Float32Array(n * 4),
    ix = new Uint32Array(n * 6),
    g = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    ix.set([o, o + 1, o + 2, o + 2, o + 1, o + 3], i * 6);
  }
  const pa = new THREE.BufferAttribute(p, 3),
    aa = new THREE.BufferAttribute(a, 1);
  pa.setUsage(THREE.DynamicDrawUsage);
  aa.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', pa);
  g.setAttribute('a', aa);
  g.setIndex(new THREE.BufferAttribute(ix, 1));
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      vertexShader: 'attribute float a; varying float vA; void main(){ vA=a; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'varying float vA; void main(){ gl_FragColor=vec4(.012,.012,.014,vA); }',
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 1;
  scene.add(m);
  let k = 0,
    dirty = false;
  return {
    // prev и now: { x, y, z, nx, nz } точка и страничен вектор
    seg(prev, now, w, al) {
      const o = k * 12,
        e = k * 4;
      p.set(
        [
          prev.x + prev.nx * w,
          prev.y,
          prev.z + prev.nz * w,
          prev.x - prev.nx * w,
          prev.y,
          prev.z - prev.nz * w,
          now.x + now.nx * w,
          now.y,
          now.z + now.nz * w,
          now.x - now.nx * w,
          now.y,
          now.z - now.nz * w,
        ],
        o,
      );
      a.set([prev.a, prev.a, al, al], e);
      k = (k + 1) % n;
      dirty = true;
    },
    shift(T) {
      for (let i = 0; i < n * 4; i++) p[i * 3 + 2] -= T;
      dirty = true;
    },
    flush() {
      if (dirty) {
        pa.needsUpdate = aa.needsUpdate = true;
        dirty = false;
      }
    },
  };
}
