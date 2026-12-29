// Светът около колата: небе при изгрев, планина, писта. Всичко се смята в браузъра.
import * as THREE from 'three';

export function noiseTex(n = 256, seed = 7) {
  // RGBA: 3 мащаба шум + ситно зърно, плочка без шев
  const d = new Uint8Array(n * n * 4);
  let s = seed;
  const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const lay = f => {
    const g = new Float32Array(f * f);
    for (let i = 0; i < g.length; i++) g[i] = R();
    return (x, y) => {
      const X = x * f,
        Y = y * f,
        i = Math.floor(X),
        j = Math.floor(Y);
      let a = X - i,
        b = Y - j;
      a = a * a * (3 - 2 * a);
      b = b * b * (3 - 2 * b);
      const v = (p, q) => g[(((q % f) + f) % f) * f + (((p % f) + f) % f)];
      return (v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b;
    };
  };
  const L = [4, 8, 16, 32, 64, 128].map(lay),
    fb = (x, y, a, b) => {
      let t = 0,
        w = 1,
        k = 0;
      for (let i = a; i < b; i++) {
        t += L[i](x, y) * w;
        k += w;
        w *= 0.55;
      }
      return t / k;
    };
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = i / n,
        y = j / n,
        o = (j * n + i) * 4;
      d[o] = fb(x, y, 0, 5) * 255;
      d[o + 1] = fb(x, y, 2, 6) * 255;
      d[o + 2] = fb((x + 0.37) % 1, (y + 0.61) % 1, 0, 6) * 255;
      d[o + 3] = R() * 255;
    }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
export const SKY = `
uniform vec3 sunDir, zenC, midC, horC, oppC, sunC; uniform float cloudK, night; uniform sampler2D nTex;
vec3 skyColor(vec3 d, float disc){
  float e=max(d.y,0.0); vec2 hd=normalize(d.xz+1e-5), hs=normalize(sunDir.xz); float az=.5+.5*dot(hd,hs);
  float h=exp(-e*7.0), m=exp(-e*2.4);
  vec3 c=mix(zenC,midC,m); vec3 hz=mix(oppC,horC,smoothstep(.35,1.0,az)); c=mix(c,hz,h);
  // розовият пояс срещу слънцето и сянката на земята под него
  float bv=exp(-pow((e-.13)/.075,2.0))*(1.0-smoothstep(.2,.75,az)); c+=vec3(.30,.07,.09)*bv*(1.0-night);
  float sh=(1.0-smoothstep(0.0,.075,e))*(1.0-smoothstep(.25,.7,az)); c=mix(c,vec3(.17,.20,.30)*(1.0-.85*night),sh*.6);
  float sd=max(dot(d,sunDir),0.0); c+=sunC*(pow(sd,6.0)*.22+pow(sd,60.0)*.55);
  // тънки перести облаци, осветени отдолу
  vec2 p=d.xz/(e+.16); vec2 q=vec2(p.x*.055+p.y*.02,p.y*.17-p.x*.03); float n=texture2D(nTex,q).r*.6+texture2D(nTex,q*2.7+.31).g*.4; float cl=smoothstep(.50,.78,n)*smoothstep(.015,.16,e)*cloudK;
  vec3 cc=mix(vec3(.62,.44,.52),vec3(1.9,.95,.62),smoothstep(.3,1.0,az))*mix(1.0,.55,e); cc=mix(cc,vec3(.05,.06,.09),night); c=mix(c,cc,cl*.8);
  if(night>0.0){ vec3 sp=floor(d*190.0); float st=fract(sin(dot(sp,vec3(12.9898,78.233,37.719)))*43758.5453); c+=step(.9975,st)*night*(1.0-cl)*smoothstep(.05,.3,e)*.8; }
  c+=sunC*disc*smoothstep(.99915,.99965,sd)*60.0; return c;
}`;
const PAL = {
  dawn: {
    zen: [0.085, 0.155, 0.335],
    mid: [0.27, 0.36, 0.58],
    hor: [1.55, 0.72, 0.34],
    opp: [0.62, 0.43, 0.5],
    sun: [2.6, 1.35, 0.72],
    cloud: 1,
    night: 0,
    key: '#ffc39a',
    keyI: 4.6,
    exp: 0.92,
    env: 1,
  },
  night: {
    zen: [0.016, 0.027, 0.062],
    mid: [0.04, 0.062, 0.125],
    hor: [0.26, 0.17, 0.18],
    opp: [0.085, 0.095, 0.155],
    sun: [0.24, 0.24, 0.34],
    cloud: 0.8,
    night: 1,
    key: '#a9bdf5',
    keyI: 0.75,
    exp: 1.3,
    env: 1,
  },
};
export function makeWorld(renderer, o = {}) {
  const scene = new THREE.Scene(),
    nTex = noiseTex(),
    W = { scene, nTex };
  const sun = new THREE.Vector3(...(o.sun || [-0.9, 0.25, 0.2])).normalize();
  W.sun = sun;
  const V = a => ({ value: new THREE.Vector3(...a) }),
    P0 = PAL.dawn;
  const U = (W.U = {
    sunDir: { value: sun },
    zenC: V(P0.zen),
    midC: V(P0.mid),
    horC: V(P0.hor),
    oppC: V(P0.opp),
    sunC: V(P0.sun),
    cloudK: { value: 1 },
    night: { value: 0 },
    nTex: { value: nTex },
    disc: { value: 1 },
  });
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(9000, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: U,
      vertexShader:
        'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.0); gl_Position=p.xyww; }',
      fragmentShader:
        'varying vec3 vD; uniform float disc;' +
        SKY +
        'void main(){ gl_FragColor=vec4(skyColor(normalize(vD),disc),1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    }),
  );
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  scene.add(dome);
  W.dome = dome;
  // планина: пръстен от височини; главният връх е пирамида, до него е по-нисък близнак
  const terr = (W.terrain = makeTerrain(U, o));
  scene.add(terr);
  // светлини
  const key = (W.key = new THREE.DirectionalLight(P0.key, P0.keyI));
  key.position.copy(sun).multiplyScalar(12);
  key.castShadow = true;
  const c = key.shadow.camera;
  c.left = c.bottom = -4.2;
  c.right = c.top = 4.2;
  c.near = 2;
  c.far = 24;
  key.shadow.mapSize.set(o.shadow || 2048, o.shadow || 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 3;
  scene.add(key, key.target);
  // карта на обкръжението
  const pm = new THREE.PMREMGenerator(renderer);
  let rt;
  W.bakeEnv = () => {
    const es = new THREE.Scene();
    const g = new THREE.Mesh(
      new THREE.CircleGeometry(4000, 48),
      new THREE.ShaderMaterial({
        uniforms: { ...U },
        vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} ',
        fragmentShader:
          'varying vec3 vP; uniform float night; void main(){ float r=length(vP.xy); vec3 a=mix(vec3(.105,.10,.115),vec3(.07,.085,.055),smoothstep(6.0,14.0,abs(vP.x))); gl_FragColor=vec4(mix(a,a*.05,night),1.0);} ',
      }),
    );
    g.rotation.x = -Math.PI / 2;
    g.position.y = -0.9;
    const vis = U.disc.value;
    U.disc.value = 0.35;
    const d2 = dome.clone(),
      t2 = terr.clone();
    es.add(d2, t2, g);
    for (const [x, y, z, w, l, i, r] of o.strips || [
      [-3.0, 5.2, 0, 1.5, 11, 2.6, 0.35],
      [2.4, 6, -0.5, 2.4, 12, 1.5, -0.3],
      [0, 4.6, 8.5, 7, 1.6, 1.4, 0],
    ]) {
      const q = new THREE.Mesh(
        new THREE.PlaneGeometry(w, l),
        new THREE.ShaderMaterial({
          side: THREE.DoubleSide,
          transparent: true,
          depthWrite: false,
          uniforms: { k: { value: i * (1 - 0.85 * U.night.value) } },
          vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
          fragmentShader:
            'varying vec2 u; uniform float k; void main(){ vec2 a=1.-u*u; float f=smoothstep(0.,.9,a.x)*smoothstep(0.,.7,a.y); gl_FragColor=vec4(vec3(1.,.93,.90)*k*f,f); }',
        }),
      );
      q.position.set(x, y, z);
      q.rotation.set(-Math.PI / 2, r, 0);
      es.add(q);
    }
    const old = rt;
    rt = pm.fromScene(es, 0, 0.1, 12000, { size: o.envSize || 512 });
    U.disc.value = vis;
    scene.environment = rt.texture;
    if (old) old.dispose();
  };
  W.setMood = k => {
    // 0 изгрев .. 1 нощ
    const a = PAL.dawn,
      b = PAL.night,
      L = (x, y) => x.map((v, i) => v + (y[i] - v) * k);
    U.zenC.value.set(...L(a.zen, b.zen));
    U.midC.value.set(...L(a.mid, b.mid));
    U.horC.value.set(...L(a.hor, b.hor));
    U.oppC.value.set(...L(a.opp, b.opp));
    U.sunC.value.set(...L(a.sun, b.sun));
    U.cloudK.value = a.cloud + (b.cloud - a.cloud) * k;
    U.night.value = k;
    key.color.set(a.key).lerp(new THREE.Color(b.key), k);
    key.intensity = a.keyI + (b.keyI - a.keyI) * k;
    renderer.toneMappingExposure = a.exp + (b.exp - a.exp) * k;
  };
  W.setMood(0);
  return W;
}
export function makeTerrain(U, o) {
  const hs = o.hs ?? 1;
  const NA = 640,
    NR = 64,
    pos = [],
    idx = [];
  let sd = o.seed || 11;
  const perm = new Uint8Array(512);
  {
    const p = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) {
      sd = (sd * 16807) % 2147483647;
      const j = sd % (i + 1);
      [p[i], p[j]] = [p[j], p[i]];
    }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  }
  const gr = (h, x, y) => (h & 1 ? x : -x) * (h & 4 ? 1 : 0.5) + (h & 2 ? y : -y) * (h & 4 ? 0.5 : 1),
    fd = t => t * t * t * (t * (t * 6 - 15) + 10);
  const pn = (x, y) => {
    const X = Math.floor(x),
      Y = Math.floor(y),
      a = x - X,
      b = y - Y,
      i = X & 255,
      j = Y & 255,
      u = fd(a),
      v = fd(b),
      A = perm[i] + j,
      B = perm[i + 1] + j;
    const l = (p, q, t) => p + (q - p) * t;
    return l(l(gr(perm[A], a, b), gr(perm[B], a - 1, b), u), l(gr(perm[A + 1], a, b - 1), gr(perm[B + 1], a - 1, b - 1), u), v);
  };
  const rid = (x, y) => {
    let t = 0,
      w = 1,
      k = 0,
      pr = 1;
    for (let i = 0; i < 6; i++) {
      let n = 1 - Math.abs(pn(x, y)) * 1.7;
      n *= n;
      t += n * w * pr;
      pr = Math.min(1, Math.max(0, n * 1.6));
      k += w;
      w *= 0.5;
      x = x * 2.03 + 3.1;
      y = y * 2.03 - 1.7;
    }
    return t / k;
  };
  const pk = o.peak || [0.46, -0.89],
    px = pk[0] * 4700,
    pz = pk[1] * 4700;
  const hgt = (x, z) => {
    const r = Math.hypot(x, z),
      far = THREE.MathUtils.smoothstep(r, 500, 4300);
    let h = rid(x * 0.00046 + 9, z * 0.00046 + 4) * 270 * far + pn(x * 0.004, z * 0.004) * 26 * THREE.MathUtils.smoothstep(r, 90, 500);
    const cone = (cx, cz, H, R, s) => {
      const dx = x - cx,
        dz = z - cz,
        a = Math.atan2(dz, dx),
        d = Math.hypot(dx, dz) * (1 + 0.16 * Math.cos(a * 3 + s) + 0.08 * Math.cos(a * 7 + s * 2));
      return H * Math.pow(Math.max(0, 1 - d / R), 1.25);
    };
    h = Math.max(h, 0) + cone(px, pz, 400, 1500, 0.6) + cone(px + 1050, pz + 520, 230, 1000, 2.1);
    const sl = Math.max(0, (x * U.sunDir.value.x + z * U.sunDir.value.z) / r);
    return h * (1 - 0.72 * Math.pow(sl, 1.5)) - 6 * THREE.MathUtils.smoothstep(r, 60, 160);
  };
  for (let j = 0; j <= NR; j++) {
    const r = (o.r0 || 70) * Math.pow(7600 / (o.r0 || 70), j / NR);
    for (let i = 0; i < NA; i++) {
      const a = (i / NA) * Math.PI * 2,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r;
      // half: планини само от едната страна, от другата е морето
      const k = o.half ? THREE.MathUtils.clamp((x / r + 0.02) / 0.22, 0, 1) : 1;
      pos.push(x, (j ? hgt(x, z) * hs : -1.2) * k - 60 * (1 - k), z);
    }
  }
  for (let j = 0; j < NR; j++)
    for (let i = 0; i < NA; i++) {
      const a = j * NA + i,
        b = j * NA + ((i + 1) % NA),
        c = a + NA,
        d = b + NA;
      idx.push(a, b, c, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: U,
      vertexShader: 'varying vec3 vP,vN; void main(){ vP=position; vN=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} ',
      fragmentShader:
        'varying vec3 vP,vN;' +
        SKY +
        `void main(){ vec3 n=normalize(vN); if(n.y<0.0)n=-n; float d=length(vP.xz); vec3 t1=texture2D(nTex,vP.xz*.0016).rgb, t2=texture2D(nTex,vP.xz*.011+vP.y*.004).rgb; n=normalize(n+vec3(t2.r-.5,0.0,t2.b-.5)*1.15+vec3(t1.g-.5,0.0,t1.r-.5)*.8);
      float hh=vP.y+(t2.g-.5)*90.0+(t1.r-.5)*120.0; vec3 meadow=vec3(.075,.085,.045)*(.7+.6*t2.r), forest=vec3(.020,.034,.026), rock=vec3(.40,.39,.41)*(.72+.55*t2.b);
      float fo=smoothstep(.42,.55,t1.g+t2.r*.25)*step(150.0,d); vec3 c=mix(meadow,forest,fo); c=mix(c,rock,smoothstep(70.0,170.0,hh)); c=mix(c,vec3(.80,.79,.82),smoothstep(190.0,300.0,hh)*smoothstep(.35,.75,n.y));
      float nl=max(dot(n,sunDir),0.0); float up=.5+.5*n.y; vec3 L=sunC*vec3(1.0,.86,.86)*nl*1.05*smoothstep(-20.0,190.0,vP.y+t1.r*60.0)+mix(vec3(.10,.13,.20),midC*.95,up)*(1.0-.9*night);
      vec3 col=c*L; vec3 dir=normalize(vec3(vP.x,40.0,vP.z)); vec3 fog=skyColor(dir,0.0)*.92; float f=1.0-exp(-d*.00011-max(0.0,1.0-vP.y/140.0)*d*.00010); col=mix(col,fog,f); gl_FragColor=vec4(col,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    });
  // на резени като торта: рисуват се само тези, които са пред камерата
  const all = new THREE.Group(),
    CUT = 16,
    n = NA / CUT,
    at = g.attributes;
  for (let c = 0; c < CUT; c++) {
    const p = [],
      no = [],
      uv = [],
      ix = [];
    for (let j = 0; j <= NR; j++)
      for (let i = 0; i <= n; i++) {
        const k = j * NA + ((c * n + i) % NA),
          q = j * (n + 1) + i;
        p.push(at.position.getX(k), at.position.getY(k), at.position.getZ(k));
        no.push(at.normal.getX(k), at.normal.getY(k), at.normal.getZ(k));
        uv.push((c * n + i) / NA, j / NR);
        if (j < NR && i < n) ix.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1);
      }
    const s = new THREE.BufferGeometry();
    s.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    s.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3));
    s.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    s.setIndex(ix);
    all.add(new THREE.Mesh(s, mat));
  }
  g.dispose();
  return all;
}

// Далечните планини вървят с камерата и цветът им не се мени: смята се веднъж в картина и после само се чете.
// w е колко точки е картината по ширина
export function bakeRing(R, ring, w = 4096) {
  const mat = (ring.userData.mat ||= ring.children[0].material),
    rt = (ring.userData.rt ||= new THREE.WebGLRenderTarget(w, 512, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, anisotropy: 4 })),
    paint = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      depthTest: false,
      uniforms: mat.uniforms,
      vertexShader: 'varying vec3 vP,vN; void main(){ vP=position; vN=normal; gl_Position=vec4(uv*2.0-1.0,0.0,1.0); }',
      fragmentShader: mat.fragmentShader.replace('gl_FragColor=vec4(col,1.0);', 'gl_FragColor=vec4(sqrt(min(col,vec3(4.0))*.25),1.0);').replace(/#include <\w+>/g, ''),
    }),
    sc = new THREE.Scene(),
    old = R.getRenderTarget();
  for (const c of ring.children) {
    const m = new THREE.Mesh(c.geometry, paint);
    m.frustumCulled = false;
    sc.add(m);
  }
  R.setRenderTarget(rt);
  R.render(sc, new THREE.Camera());
  R.setRenderTarget(old);
  paint.dispose();
  const show = (ring.userData.show ||= new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { t: { value: rt.texture } },
    vertexShader: 'varying vec2 vT; void main(){ vT=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec2 vT; uniform sampler2D t; void main(){ vec3 c=texture2D(t,vT).rgb; gl_FragColor=vec4(c*c*4.0,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  }));
  for (const c of ring.children) c.material = show;
}
// асфалт с разметка на стартова решетка; ao: печена сянка под колата
export function makeGround(W, aoData, o = {}) {
  const aoT = new THREE.DataTexture(aoData, 224, 112, THREE.RedFormat);
  aoT.magFilter = aoT.minFilter = THREE.LinearFilter;
  aoT.needsUpdate = true;
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 2048;
  const mk = new THREE.CanvasTexture(cv);
  mk.anisotropy = 16;
  mk.flipY = false;
  mk.colorSpace = THREE.NoColorSpace;
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });
  mat.envMapIntensity = 1;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { nTex: { value: W.nTex }, aoT: { value: aoT }, mkT: { value: mk } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform sampler2D nTex,aoT,mkT; float wet, gAO;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 w=vW.xz; vec4 a1=texture2D(nTex,w*.9), a2=texture2D(nTex,w*.061), a3=texture2D(nTex,w*.31+.4); float asp=smoothstep(8.4,8.25,abs(w.x-2.0)+ (a3.r-.5)*.25);
        vec3 ac=vec3(.047,.047,.052)*(.62+.55*a1.a+.35*a1.g)*(.75+.5*a2.r); vec3 gc=mix(vec3(.050,.058,.026),vec3(.105,.094,.052),a3.r)*(.5+.9*a1.g);
        vec3 gv=vec3(.17,.155,.145)*(.45+.95*a1.a); float gs=smoothstep(11.5,8.6,abs(w.x-2.0)+(a3.g-.5)*2.4); gc=mix(gc,gv,gs); vec2 mu=vec2((w.x+6.4)/12.8,(w.y+12.8)/25.6); float mv=(mu.x>0.0&&mu.x<1.0&&mu.y>0.0&&mu.y<1.0)?texture2D(mkT,mu).r:0.0; mv*=smoothstep(.12,.5,a1.g*.55+a3.r*.35+a1.a*.22);
        ac=mix(ac,vec3(.62,.61,.60)*(.75+.35*a1.g),mv*.92); diffuseColor.rgb=mix(gc,ac,asp); wet=asp*smoothstep(.50,.66,a2.r+.10*a3.g); diffuseColor.rgb*=mix(1.0,.55,wet*(1.0-mv));
        vec2 gu=vec2(.5-w.y/6.4,.5-w.x/3.2); gAO=(gu.x>0.0&&gu.x<1.0&&gu.y>0.0&&gu.y<1.0)?mix(1.0,texture2D(aoT,gu).r,smoothstep(0.0,.06,min(min(gu.x,1.0-gu.x),min(gu.y,1.0-gu.y)))):1.0;`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.98,.80,asp),.22,wet*.85);')
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n{ vec3 nn=vec3(a1.a-.5,0.0,a1.g-.5)*.55*(1.0-wet*.93)*clamp(1.5-length(fwidth(w))*26.0,0.0,1.0); normal=normalize(normal+(viewMatrix*vec4(nn,0.0)).xyz); }',
      )
      .replace(
        '#include <aomap_fragment>',
        'reflectedLight.indirectDiffuse*=gAO; reflectedLight.indirectSpecular*=gAO*gAO; reflectedLight.directDiffuse*=mix(.35,1.0,gAO);',
      );
  };
  const m = new THREE.Mesh(new THREE.CircleGeometry(150, 72), mat);
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  m.userData.marks = f => {
    f(cv.getContext('2d'), cv);
    mk.needsUpdate = true;
  };
  return m;
}

// мури: два-три конуса на дърво, инстанцирани
export function makePines(W, place, n = 500, o = {}) {
  let s = o.seed || 5;
  const R = () => (s = (s * 16807) % 2147483647) / 2147483647,
    pos = [],
    nor = [],
    col = [],
    idx = [];
  const K = 7;
  const cone = (y0, y1, r, c) => {
    const b = pos.length / 3;
    for (let i = 0; i <= K; i++) {
      const a = (i / K) * Math.PI * 2,
        x = Math.cos(a),
        z = Math.sin(a),
        q = 1 + 0.12 * Math.sin(i * 2.7 + y0 * 3);
      pos.push(x * r * q, y0, z * r * q, 0, y1, 0);
      nor.push(x * 0.85, 0.5, z * 0.85, x * 0.85, 0.5, z * 0.85);
      col.push(c * 0.55, c * 0.55, c * 0.55, c * 1.25, c * 1.25, c * 1.25);
      if (i < K) {
        const k = b + i * 2;
        idx.push(k, k + 1, k + 2);
      }
    }
  };
  cone(0, 2.2, 0.16, 0.5);
  cone(0.7, 2.9, 1.0, 1);
  cone(1.7, 3.9, 0.78, 1);
  cone(2.8, 5.0, 0.52, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const m = new THREE.InstancedMesh(
      g,
      new THREE.MeshStandardMaterial({ color: o.color || '#1d3327', roughness: 1, vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 0.8 }),
      n,
    ),
    M = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    c = new THREE.Color();
  let k = 0,
    tr = 0;
  while (k < n && tr++ < n * 6) {
    const p = place(R(), R(), R);
    if (!p) continue;
    const h = (o.h || 1.35) * (0.7 + R() * 0.9);
    e.set((R() - 0.5) * 0.07, R() * 6.28, (R() - 0.5) * 0.07);
    q.setFromEuler(e);
    M.compose(new THREE.Vector3(p[0], (p[2] || 0) - 0.1, p[1]), q, new THREE.Vector3(h * (0.8 + R() * 0.45), h, h * (0.8 + R() * 0.45)));
    m.setMatrixAt(k, M);
    c.setHSL(0.36 + R() * 0.05, 0.25 + R() * 0.2, 0.42 + R() * 0.3);
    m.setColorAt(k, c);
    k++;
  }
  m.count = k;
  m.frustumCulled = false;
  return m;
}
