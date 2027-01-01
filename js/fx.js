// Сенки, фарове, прах, искри, следи от гуми
import { badgeSvg } from './badge.js';
import { plate } from './mastery.js';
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
// Фаровете на играча между колите: меки лъчи по пътя, а колите отпред ги спират и зад тях остава сянка.
// uB: обикновените (само по тъмно), uF: дългите при присветване, тесни и далече напред; blk: колите отпред [настрани, на колко метра, половин ширина]
const FAR = 95;
export const BLOCKS = 6;
export function lights() {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(16, FAR)
      .rotateX(-Math.PI / 2)
      .rotateY(Math.PI)
      .translate(0, 0.08, FAR / 2 + 1.9),
    new THREE.ShaderMaterial({
      uniforms: { uB: { value: 0 }, uF: { value: 0 }, blk: { value: Array.from({ length: BLOCKS }, () => new THREE.Vector3(0, -1, 0)) } },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -7,
      polygonOffsetUnits: -7,
      vertexShader: 'varying vec2 vP; void main(){ vP=vec2(position.x,position.z-1.9); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `varying vec2 vP; uniform float uB,uF; uniform vec3 blk[${BLOCKS}];
        vec2 lamp(float lx){
          float z=max(vP.y,.01), dx=vP.x-lx, sh=1.0;
          for(int i=0;i<${BLOCKS};i++){ vec3 b=blk[i];
            if(b.y>0.0&&z>b.y){ float x=lx+dx*(b.y/z), e=.06+.35*min(1.0,(z-b.y)/30.0);
              sh*=smoothstep(b.z-e,b.z+e,abs(x-b.x)); } }
          float w=.17+.0045*z, h=.55+.02*z, t=1.0-z/${FAR}.0,
            far=(exp(-dx*dx/(w*w))+.34*exp(-dx*dx/(h*h)))*smoothstep(0.0,2.5,z)*t*sqrt(t);
          float q=.55+.055*z, n=max(0.0,1.0-z/46.0),
            near=(exp(-dx*dx/(q*q))+.18*exp(-dx*dx/(q*q*7.0)))*smoothstep(0.0,3.0,z)*n*n;
          return vec2(near,far)*sh;
        }
        void main(){ vec2 a=lamp(.64)+lamp(-.64); float side=smoothstep(8.0,6.0,abs(vP.x)), n=a.x*uB*.4*side, f=a.y*uF*side;
          vec3 c=vec3(1.0,.94,.82)*n+vec3(.95,.98,1.0)*f; gl_FragColor=vec4(c,1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  m.renderOrder = 3;
  m.frustumCulled = false;
  m.visible = false;
  m.userData.keep = true;
  return m;
}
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
// Златната табелка от поредицата (365 дни): злато с релеф, пламъче и броят дни
export function goldTag(name, days) {
  const c = document.createElement('canvas'),
    x = c.getContext('2d'),
    F = '800 58px SofiaX, "Arial Narrow", sans-serif',
    H = 104;
  x.font = F;
  const w = Math.ceil(x.measureText(name).width);
  x.font = '800 40px Tektur, SofiaX, sans-serif';
  const dw = Math.ceil(x.measureText(String(days)).width),
    W = w + dw + 168;
  c.width = W;
  c.height = H;
  const rr = (a, b, ww, hh, r) => {
    x.beginPath();
    x.roundRect(a, b, ww, hh, r);
  };
  const g = x.createLinearGradient(0, 0, 0, H);
  [['0', '#fff3bf'], ['.18', '#ffd34f'], ['.5', '#d08a12'], ['.54', '#ffe28a'], ['1', '#b06e08']].forEach(([o, q]) => g.addColorStop(+o, q));
  x.fillStyle = '#3a1c02';
  rr(0, 0, W, H, 22);
  x.fill();
  x.fillStyle = g;
  rr(4, 4, W - 8, H - 8, 19);
  x.fill();
  x.strokeStyle = 'rgba(70,34,2,.75)';
  x.lineWidth = 3;
  rr(12, 12, W - 24, H - 24, 13);
  x.stroke();
  x.strokeStyle = 'rgba(255,250,220,.8)';
  x.lineWidth = 2;
  rr(14, 15, W - 28, H - 26, 12);
  x.stroke();
  // пламъчето с дните в тъмен медальон
  const q = dw + 78;
  x.fillStyle = '#2a0a04';
  rr(20, 20, q, H - 40, 12);
  x.fill();
  const f = x.createLinearGradient(0, 26, 0, 80);
  f.addColorStop(0, '#ff5a1e');
  f.addColorStop(1, '#ffd24a');
  x.fillStyle = f;
  x.save();
  x.translate(48, 52);
  x.scale(1.06, 1.06);
  x.beginPath();
  x.moveTo(0, -25);
  x.bezierCurveTo(4, -12, 17, -6, 17, 8);
  x.bezierCurveTo(17, 20, 8, 25, 0, 25);
  x.bezierCurveTo(-9, 25, -17, 19, -17, 7);
  x.bezierCurveTo(-17, -1, -11, -5, -9, -13);
  x.bezierCurveTo(-5, -9, -4, -6, -4, -3);
  x.bezierCurveTo(0, -9, 1, -17, 0, -25);
  x.fill();
  x.restore();
  x.font = '800 40px Tektur, SofiaX, sans-serif';
  x.textAlign = 'left';
  x.textBaseline = 'middle';
  x.fillStyle = '#ffe9a6';
  x.fillText(String(days), 74, 55);
  x.font = F;
  x.textAlign = 'center';
  const tx = q + 20 + (W - q - 40) / 2;
  x.fillStyle = 'rgba(255,250,220,.85)';
  x.fillText(name, tx, 57);
  x.fillStyle = '#3a1802';
  x.fillText(name, tx, 54);
  const m = new THREE.CanvasTexture(c);
  m.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: m, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  s.k = W / H;
  s.renderOrder = 6;
  return s;
}
// ms: [кола, ниво], значката от Mastery
export function tag(name, rank = -1, ms) {
  const c = document.createElement('canvas'),
    x = c.getContext('2d'),
    F = '800 58px SofiaX, "Arial Narrow", sans-serif';
  x.font = F;
  const w = Math.ceil(x.measureText(name).width),
    r0 = rank >= 0 ? 84 : 0, // място за иконата на ранга
    b = r0 + (ms ? 74 : 0);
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
  if (ms) {
    const im = new Image();
    im.onload = () => {
      x.drawImage(im, r0 + 14, 5, 67, 74);
      m.needsUpdate = true;
    };
    im.src = 'data:image/svg+xml,' + encodeURIComponent(plate(...ms).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="134" height="148" '));
  }
  if (r0) {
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

export function makeDust(scene, lum = 1, snow = 0, n = 420) {
  // lum: колко е светло, нощем прахта и димът не светят; snow: край пътя хвърчи сняг, а не прах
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
      uniforms: { ph: { value: 700 }, lum: { value: lum }, dirt: { value: snow ? new THREE.Vector3(0.86, 0.9, 1) : new THREE.Vector3(0.47, 0.4, 0.32) } },
      vertexShader:
        'attribute vec4 a; varying vec4 vA; uniform float ph; void main(){ vA=a; vec4 q=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*q; float s=a.y<.5?(a.z>1.5?mix(.55,4.6,pow(min(a.x,1.0),.8)):mix(.35,2.6,min(a.x,1.0))):.04; gl_PointSize=a.x>1.0?0.0:s*ph/max(-q.z,.5); }',
      fragmentShader:
        'varying vec4 vA; uniform float lum; uniform vec3 dirt; void main(){ vec2 u=gl_PointCoord*2.-1.; float d=1.-dot(u,u); if(d<0.||vA.x>1.)discard; vec3 c=vA.y<.5?(vA.z>1.5?.5+.5*cos(6.2832*((vA.z-2.0)+vec3(0.0,.67,.33))):mix(vec3(.78,.77,.76),dirt,vA.z)*lum):vec3(3.0,1.7,.5); if(vA.z>1.5){ float gl=.80+.45*u.y*-1.0; c=mix(c,vec3(1.0),.16)*gl*1.25; } gl_FragColor=vec4(c,vA.y<.5?d*(1.-vA.x)*(vA.z>1.5?.40:.34)*vA.w:1.-vA.x);} ',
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
export function makeSkid(scene, snow = 0, n = 700) {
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
      fragmentShader: `varying float vA; void main(){ gl_FragColor=vec4(${snow ? '.20,.215,.27,vA*.85' : '.012,.012,.014,vA'}); }`, // по снега следата е сива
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
