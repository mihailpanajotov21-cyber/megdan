// Лек вид на трасето за по-слаб телефон („Ниско“): небето се смята веднъж и после е картинка, околността се осветява с два цвята
// вместо с пълно отражение, а отражения имат само колите и металът. Спестеното отива в по-остра картина.
import * as THREE from 'three';

export function lite(R, S, cars) {
  const Sc = S.scene,
    dome = Sc.children.find(o => o.renderOrder === 10),
    paint = dome.material, // истинското небе
    cube = new THREE.WebGLCubeRenderTarget(1024),
    up = new THREE.Color(),
    dn = new THREE.Color(),
    k = { value: 1 }, // в тунел светлината отвън намалява
    glossy = [];
  let I = 1;
  // небето в картинка; пази корена от цвета, за да стигнат осем бита
  const bake = () => {
    const m = paint.clone(),
      sky = new THREE.Scene(),
      eye = new THREE.CubeCamera(1, 20000, cube),
      tm = R.toneMapping;
    m.uniforms = paint.uniforms;
    m.fragmentShader = paint.fragmentShader.replace(/gl_FragColor=vec4\((.*?),1\.0\);/, 'gl_FragColor=vec4(sqrt(min($1,vec3(4.0))*.25),1.0);').replace(/#include <\w+>/g, '');
    sky.add(new THREE.Mesh(dome.geometry, m));
    R.toneMapping = THREE.NoToneMapping;
    eye.update(R, sky);
    m.dispose();
    // цветът на светлината отгоре и отдолу: бяла плоскост, огледана от двете страни
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }),
      sc = new THREE.Scene(),
      pl = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshStandardMaterial({ color: '#fff', roughness: 1 })),
      b = new Uint16Array(64);
    I = Sc.environmentIntensity;
    sc.environment = Sc.environment;
    sc.environmentIntensity = I;
    sc.add(pl);
    for (const [y, to] of [
      [1, up],
      [-1, dn],
    ]) {
      const c = new THREE.PerspectiveCamera(40, 1, 0.1, 10);
      c.position.set(0, 3 * y, 0);
      c.up.set(0, 0, 1);
      c.lookAt(0, 0, 0);
      pl.quaternion.copy(c.quaternion);
      R.setRenderTarget(rt);
      R.render(sc, c);
      R.readRenderTargetPixels(rt, 0, 0, 4, 4, b);
      to.setRGB(...[20, 21, 22].map(i => THREE.DataUtils.fromHalfFloat(b[i])), THREE.LinearSRGBColorSpace);
    }
    R.setRenderTarget(null);
    R.toneMapping = tm;
    rt.dispose();
    pl.geometry.dispose();
    pl.material.dispose();
    for (const g of glossy) g.m.envMap = Sc.environment;
    Sc.environment = null;
  };
  bake();
  dome.material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { t: { value: cube.texture } },
    vertexShader: paint.vertexShader,
    fragmentShader:
      'varying vec3 vD; uniform samplerCube t; void main(){ vec3 c=textureCube(t,vec3(-vD.x,vD.yz)).rgb; gl_FragColor=vec4(c*c*4.0,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  });
  const own = new Map(), // боите и частите на колите: чия е
    seen = new Set();
  for (const c of cars)
    c.c.root.traverse(o => {
      for (const m of [].concat(o.material || [])) own.set(m, c.me || own.get(m));
    });
  Sc.traverse(o => {
    for (const m of [].concat(o.material || [])) {
      if (!m.isMeshStandardMaterial || seen.has(m)) continue;
      seen.add(m);
      if (own.has(m) || m.metalness > 0.25) {
        const e = m.envMapIntensity ?? 1;
        const coat = m.clearcoat;
        glossy.push({ m, e, coat });
        if (coat && own.has(m) && !own.get(m)) m.clearcoat = 0; // лакът се вижда отблизо, при съперниците остава само боята
        m.envMap = S.env.texture;
        m.envMapIntensity = e * I;
      } else {
        const f = m.onBeforeCompile,
          key = m.customProgramCacheKey();
        m.onBeforeCompile = (s, r) => {
          f.call(m, s, r);
          Object.assign(s.uniforms, { hU: { value: up }, hD: { value: dn }, hK: k });
          s.fragmentShader = s.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform vec3 hU,hD; uniform float hK;')
            .replace(
              '#include <lights_fragment_begin>',
              '#include <lights_fragment_begin>\nirradiance+=3.14159*hK*mix(hD,hU,.5+.5*dot(geometryNormal,(viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz));',
            );
        };
        m.customProgramCacheKey = () => key + 'lite';
      }
      m.needsUpdate = true;
    }
  });
  S.tick.push(() => {
    const v = Sc.environmentIntensity / I;
    if (v === k.value) return;
    k.value = v;
    for (const g of glossy) g.m.envMapIntensity = g.e * I * v;
  });
  const old = S.bake,
    end = S.dispose;
  S.bake = () => {
    old();
    bake();
  };
  S.dispose = () => {
    end();
    for (const { m, e, coat } of glossy) {
      m.envMap = null;
      m.envMapIntensity = e;
      if (coat) m.clearcoat = coat;
    }
    paint.dispose();
    cube.dispose();
  };
}
