// Вихрушките върху готово трасе
import * as THREE from 'three';
import { makeThings, STEP } from './track.js';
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
    for (const t of T) {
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
}
