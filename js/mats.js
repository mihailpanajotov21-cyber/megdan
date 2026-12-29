// Материали на сцената: небе, земя, път, вода, мрамор
import * as THREE from 'three';
import { SKY as SKY0 } from './world.js';
import { STEP } from './track.js';

export const SKY =
  'uniform vec3 cA,cB; uniform float belt;' +
  SKY0.replace('vec3(.30,.07,.09)*bv', 'vec3(.30,.07,.09)*belt*bv')
    .replace('sh*.6)', 'sh*.6*belt)')
    .replace('mix(vec3(.62,.44,.52),vec3(1.9,.95,.62),smoothstep(.3,1.0,az))', 'mix(cA,cB,smoothstep(.3,1.0,az))');

const C = h => ({ value: new THREE.Color(h) }),
  V = a => ({ value: new THREE.Vector3(...a) });
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

export const skyUniforms = (L, sun, nTex) => ({
  sunDir: { value: sun },
  zenC: V(L.zen),
  midC: V(L.mid),
  horC: V(L.hor),
  oppC: V(L.opp),
  sunC: V(L.sc),
  cloudK: { value: L.cloud },
  night: { value: L.night || 0 },
  nTex: { value: nTex },
  disc: { value: L.rain || L.night > 0.01 ? 0 : 1 },
  belt: { value: L.belt || 0 },
  cA: V(L.ca || [0.62, 0.44, 0.52]),
  cB: V(L.cb || [1.9, 0.95, 0.62]),
});

export const skyMat = U =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: U,
    vertexShader:
      'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.0); gl_Position=p.xyww; }',
    fragmentShader: 'varying vec3 vD; uniform float disc;' + SKY + 'void main(){ gl_FragColor=vec4(skyColor(normalize(vD),disc),1.0);' + END + '}',
  });

export function terrainMat(nTex, L, id) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1 });
  const U = {
    nTex: { value: nTex },
    g1: C(L.g1),
    g2: C(L.g2),
    rk: C(L.rock),
    tp: C(L.top),
    lw: C(L.low),
    st: { value: { koncheto: 0.8, kaliakra: 0.86, karierata: 0.9 }[id] || 0.74 },
    cut: { value: id === 'karierata' ? 1 : 0 },
    gv: { value: L.snow ? new THREE.Vector3(0.7, 0.75, 0.88) : new THREE.Color(L.rock).multiplyScalar(0.6).addScalar(0.55).multiply(new THREE.Color().setRGB(0.3, 0.27, 0.235, THREE.LinearSRGBColorSpace)) }, // до пътя: чакъл или сняг
    alt: { value: new THREE.Vector4(L.snowY ?? 1e6, (L.snowY ?? 1e6) + 26, L.sandY ?? -1e6, (L.sandY ?? -1e6) + 1.4) }, // над тази височина е сняг, под тази е пясък
  };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float rd; varying float vD; varying vec3 vW, vNw;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=rd; vW=position; vNw=normal;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vD; varying vec3 vW, vNw; uniform sampler2D nTex; uniform vec3 g1,g2,rk,tp,lw,gv; uniform float st,cut; uniform vec4 alt;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec4 a=texture2D(nTex,vW.xz*.09), b=texture2D(nTex,vW.xz*.0125), c2=texture2D(nTex,vW.xz*.55), v1=texture2D(nTex,vec2(vW.x+vW.z,vW.y)*.045);
        vec3 gr=mix(g1,g2,smoothstep(.35,.68,b.r*.7+a.g*.35))*(.62+.42*a.r+.36*c2.a);
        gr=mix(gr,tp*(.7+.5*a.g),smoothstep(.55,.75,b.b)*.7);
        float sl=normalize(vNw).y+(a.g-.5)*.22*(1.0-.7*cut);
        vec3 rc=mix(rk,lw,smoothstep(.4,.7,v1.r)*.5)*(.58+.62*v1.g);
        if(cut>.5){ float ly=vW.y/2.1; rc*=1.0-.38*smoothstep(.88,1.0,fract(ly+v1.g*.12))*(1.0-smoothstep(.08,.30,fwidth(ly))); }
        vec3 col=mix(rc,gr,smoothstep(st-.10,st+.08,sl));
        col=mix(col,vec3(.80,.85,.92)*(.82+.2*a.r+.1*c2.a),smoothstep(alt.x,alt.y,vW.y+(b.r-.5)*46.0+(a.g-.5)*14.0)*smoothstep(.52,.74,sl+.08));
        col=mix(vec3(.62,.50,.33)*(.78+.3*a.r+.14*c2.a),col,smoothstep(alt.z,alt.w,vW.y+(a.g-.5)*1.2));
        col=mix(gv*(.6+.7*c2.a),col,smoothstep(9.0,14.5,vD+(a.r-.5)*4.0));
        diffuseColor.rgb=col;`,
      );
  };
  return m;
}

// Пътят: асфалт или бетон, маркировка, бордюри в завоите, мокро, лампи нощем
export function roadMat(nTex, L, S) {
  const { cfg, P, h } = S,
    m = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  const U = {
    nTex: { value: nTex },
    hw: { value: h },
    wt: { value: L.wet ?? cfg.wet },
    shd: { value: L.shade || 0 },
    ngt: { value: L.night || 0 },
    gr: C(L.g2),
    rk: C(L.rock),
    sf: { value: cfg.mode === 'traffic' ? new THREE.Vector2(-1e4, -1e4) : new THREE.Vector2(P.line * STEP, P.closed ? -1e4 : P.end * STEP) },
    lanes: { value: cfg.mode === 'traffic' ? 4 : cfg.mode === 'laps' ? 0 : 2 },
    two: { value: cfg.two || 0 },
    lp: { value: new THREE.Vector2(...(cfg.loop ? [40, 20] : [36, 24])) },
    snw: { value: L.snow || 0 },
    conc: { value: (cfg.look || cfg.id) === 'letishte' ? 1 : cfg.id === 'gradat' ? 2 : 0 }, // 1 бетон, 2 павета
  };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float kv; varying vec3 vR; varying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=vec3(uv,kv); vW=position;')
      .replace('#include <uv_vertex>', '');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vR, vW; uniform sampler2D nTex; uniform float hw,wt,shd,ngt,lanes,two,conc,snw; uniform vec2 sf,lp; uniform vec3 gr,rk; float wet, lamp, dap;
        float ln(float x,float w){ float f=fwidth(x)+1e-4; return 1.0-smoothstep(w,w+f*1.3,abs(x)); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float l=vR.x, s=vR.y, al=abs(l); vec2 w=vW.xz;
        vec4 a=texture2D(nTex,w*.42), b=texture2D(nTex,w*.052), c2=texture2D(nTex,w*1.7);
        float near=clamp(1.4-length(fwidth(w))*7.0,0.0,1.0);
        float gn=(.80+.34*(a.g-.5)*2.0*near+.5*(c2.a-.5)*near)*(.80+.42*b.r);
        vec3 as=vec3(.058,.058,.063)*gn;
        if(conc>1.5){
          vec2 q=vec2(l,s)/vec2(.34,.27); q.x+=.5*mod(floor(q.y),2.0); vec2 f=abs(fract(q)-.5); float r1=fract(sin(dot(floor(q),vec2(12.9,78.2)))*437.5), j=smoothstep(.36,.49,max(f.x,f.y))*near;
          as=vec3(.120,.108,.100)*mix(1.0,.68+.62*r1,near)*(.75+.5*b.r)*(1.0-.62*j);
        } else if(conc>.5){ as=vec3(.300,.278,.242)*mix(.82,gn,.45); float jl=abs(fract(s/6.0+.5)-.5)*6.0, jw=abs(fract(l/4.5+.5)-.5)*4.5; as*=1.0-.55*max(ln(jl,.03),ln(jw,.03)); as*=.90+.2*fract(sin(dot(floor(vec2(s/6.0+.5,l/4.5+.5)),vec2(12.9,78.2)))*437.5); }
        // тъмната следа от гуми върви по състезателната линия
        float li=lanes<1.0?clamp(vR.z*190.0,-1.0,1.0)*(hw-2.8):0.0;
        float tr=lanes<1.0?exp(-pow((l-li)/1.7,2.0))*.34*(.6+.8*b.g):exp(-pow((al-1.55)/.75,2.0))*.22*(.6+.8*b.g);
        as*=1.0-tr;
        as=mix(as,as*1.45,smoothstep(.60,.70,texture2D(nTex,vec2(s*.003,l*.05)).b)*.55*max(0.0,1.0-conc));
        float ed=ln(al-hw+.28,.075), cd=0.0;
        if(lanes>3.0){ float lq=l/(hw*.5); cd=ln(abs(lq-floor(lq+.5))*hw*.5,.07)*step(al,hw*.75)*step(mod(s,12.5),4.5); if(two>.5&&al<hw*.25) cd=1.0-smoothstep(.075,.075+(fwidth(l)+1e-4)*1.3,abs(al-.17)); }
        else if(lanes>1.0) cd=ln(l,.065)*step(mod(s,9.0),3.2);
        float wear=smoothstep(.22,.55,a.r*.6+c2.g*.5), pt=max(ed,cd)*wear;
        float kb=step(hw-.02,al)*(1.0-smoothstep(hw+1.0,hw+1.06,al))*step(lanes<1.0?.0040:.0062,vR.z*sign(l))*step(lanes,3.0);
        vec3 kc=mix(vec3(.62,.05,.035),vec3(.72,.71,.69),step(.5,fract(s/3.2)))*(.7+.4*a.g);
        vec3 gv=mix(vec3(.30,.27,.235)*(rk*.6+.55),vec3(.17,.15,.13),b.g*.6)*(.55+.75*c2.a*near+.3*(1.0-near));
        vec3 col=mix(as,vec3(.70,.69,.67),pt*.9);
        col=mix(col,gv,smoothstep(hw+.02,hw+.12,al));
        col=mix(col,kc,kb);
        if(snw>0.0){
          // отъпкан сняг: по краищата и на петна, а по следите от гумите се вижда асфалт
          float sn=smoothstep(.50,.66,b.r*.55+a.g*.2+texture2D(nTex,vec2(s*.011,l*.16)).b*.28+smoothstep(hw*.35,hw,al)*.3-tr*.9);
          vec3 sc=vec3(.70,.76,.90)*(.80+.30*c2.a*near+.16*(1.0-near))*(1.0-.16*b.g);
          col=mix(col,sc,sn*snw*.92*(1.0-kb*.88)); col=mix(col,sc,smoothstep(hw+.05,hw+.5,al)*(1.0-kb));
        }
        for(int i=0;i<2;i++){ float z=s-(i==0?sf.x:sf.y); if(al<hw&&z>-.8&&z<.8){ float q=mod(floor(l/.8)+floor((z+.8)/.8),2.0); col=mix(vec3(.03),vec3(.78),q); } }
        diffuseColor.rgb=col;
        wet=wt*(1.0-smoothstep(hw,hw+.6,al)*.7)*mix(.35,1.0,smoothstep(.40,.62,b.b+.15*a.r));
        diffuseColor.rgb*=1.0-.42*wet;
        lamp=0.0; if(ngt>0.0){ float z=mod(s-lp.y+lp.x*.5,lp.x)-lp.x*.5; lamp=exp(-z*z*.0075)*(.55+.45*smoothstep(0.0,hw,al))*ngt; }
        dap=1.0; if(shd>.5){ vec2 q=w*.021; float t=texture2D(nTex,q).r*.62+texture2D(nTex,q*4.3).g*.38; dap=mix(.30,1.0,smoothstep(.47,.545,t)); }`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.88,.97,smoothstep(hw,hw+.3,abs(vR.x))),.13,wet*.92);')
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n{ vec3 nn=vec3(c2.a-.5,0.0,c2.g-.5)*.42*near*(1.0-wet*.9); normal=normalize(normal+(viewMatrix*vec4(nn,0.0)).xyz); }',
      )
      .replace(
        '#include <aomap_fragment>',
        'reflectedLight.directDiffuse*=dap; reflectedLight.directSpecular*=dap; reflectedLight.indirectDiffuse*=mix(.8,1.0,dap); reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.0,.66,.34)*lamp*2.6;',
      );
  };
  return m;
}

// Какво има в низкото: облаци, море, град, езеро, поле
export function seaMat(U, L) {
  const kd = { cloud: 0, sea: 1, city: 2, lake: 3, field: 4, plain: 5 }[L.sea];
  return new THREE.ShaderMaterial({
    uniforms: { ...U, tm: { value: 0 }, kd: { value: kd }, dp: V(L.deep || [0.02, 0.135, 0.125]), fogC: C(L.fog), gc: C(L.gc || '#1c1a1c') },
    vertexShader: 'varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:
      'varying vec3 vP; uniform float tm,kd; uniform vec3 fogC,gc,dp;' +
      SKY +
      `void main(){
      vec3 v=normalize(vP-cameraPosition); float d=length(vP-cameraPosition); vec3 c, fg; vec2 w=vP.xz; float dk;
      if(kd<.5){
        float a=texture2D(nTex,w*.00042+tm*.0004).r, b=texture2D(nTex,w*.0021-tm*.0006).g;
        float a2=texture2D(nTex,(w+sunDir.xz*60.0)*.00042+tm*.0004).r, b2=texture2D(nTex,(w+sunDir.xz*60.0)*.0021-tm*.0006).g;
        float sl=clamp(((a*.65+b*.35)-(a2*.65+b2*.35))*5.0+.55,0.0,1.0);
        c=mix(vec3(.42,.42,.58),vec3(1.25,.90,.80),sl)*(.72+.4*a); fg=skyColor(normalize(vec3(v.x,.02,v.z)),0.0); dk=.00026;
      } else if(kd<1.5||(kd>2.5&&kd<3.5)){
        float lk=step(2.0,kd);
        vec2 n=(texture2D(nTex,w*.011+tm*.012).rg-.5)*.9+(texture2D(nTex,w*.037-tm*.02).gb-.5)*.7; n*=mix(1.0,.42,lk);
        float fd=1.0/(1.0+d*.004); vec3 N=normalize(vec3(n.x*fd,1.0,n.y*fd)); vec3 r=reflect(v,N); r.y=abs(r.y);
        float f=.03+.97*pow(1.0-max(dot(-v,N),0.0),5.0);
        vec3 deep=mix(vec3(.012,.115,.155),dp,lk);
        c=mix(deep,skyColor(r,0.0)*mix(1.0,.82,lk),f); c+=sunC*pow(max(dot(r,sunDir),0.0),240.0)*3.0;
        fg=skyColor(normalize(vec3(v.x,.012,v.z)),0.0); dk=.00011;
      } else if(kd<2.5){
        vec2 g=floor(w/25.0); g.y=mod(g.y,80.0); float r1=fract(sin(dot(g,vec2(12.9898,78.233)))*43758.5453); vec2 f=fract(w/25.0)-.5;
        float on=step(.72,r1)*smoothstep(.13,.0,length(f-vec2(fract(r1*17.0)-.5,fract(r1*31.0)-.5)*.6));
        c=gc*(.6+.6*texture2D(nTex,w*.004).r)+mix(vec3(1.7,.95,.42),vec3(.9,1.0,1.3),step(.93,r1))*on*1.2*exp(-d*.00025);
        fg=fogC*.9+horC*.10; dk=.00030;
      } else if(kd>4.5){
        // равно до хоризонта; повтаря се през 2000 м
        float a=texture2D(nTex,w*.0015).r, b=texture2D(nTex,w*.021).g;
        c=gc*(.55+.5*a+.35*b)*(sunC*.34+midC*.4); fg=fogC*.86+horC*.10; dk=.00042;
      } else {
        float a=texture2D(nTex,w*.0016).r, b=texture2D(nTex,w*.02).g; vec2 g=floor(w/vec2(210.0,130.0)); float r1=fract(sin(dot(g,vec2(12.9898,78.233)))*43758.5453);
        c=gc*mix(vec3(.55,.68,.42),vec3(1.12,1.02,.86),r1)*(.62+.35*a+.3*b)*(sunC*.30+midC*.35); fg=fogC*.75+horC*.22; dk=.00032;
      }
      float k=1.0-exp(-pow(d*dk,1.5)); gl_FragColor=vec4(mix(c,fg,k),1.0);` +
      END +
      '}',
  });
}

// Далечните планини в други цветове: { meadow, forest, rock, snow, line: [откъде почва снегът, откъде е само сняг] }
export function paintRing(m, c) {
  const v = a => `vec3(${a.map(x => x.toFixed(3)).join(',')})`;
  m.fragmentShader = m.fragmentShader
    .replace('vec3(.075,.085,.045)', v(c.meadow))
    .replace('vec3(.020,.034,.026)', v(c.forest))
    .replace('vec3(.40,.39,.41)', v(c.rock))
    .replace('vec3(.80,.79,.82)', v(c.snow))
    .replace('smoothstep(190.0,300.0,hh)', `smoothstep(${c.line[0].toFixed(1)},${c.line[1].toFixed(1)},hh)`);
}

// Рязан мрамор: редове от отрези по стените и блоковете
export function marbleMat(nTex, inst) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.82, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.nTex = { value: nTex };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW,vNw;')
      .replace(
        '#include <begin_vertex>',
        inst
          ? '#include <begin_vertex>\nvW=(instanceMatrix*vec4(position,1.0)).xyz; vNw=mat3(instanceMatrix)*normal;'
          : '#include <begin_vertex>\nvW=position; vNw=normal;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vW,vNw; uniform sampler2D nTex; float cr(float x,float w){ float f=fwidth(x)+1e-4; return 1.0-smoothstep(w,w+f*1.5,abs(x)); }',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 an=abs(normalize(vNw)); vec2 q=an.y>.6?vW.xz:vec2(an.x>an.z?vW.z:vW.x,vW.y);
        vec4 a=texture2D(nTex,q*.06), b=texture2D(nTex,q*.31), c2=texture2D(nTex,vec2(q.x*.02,q.y*.11));
        float vein=smoothstep(.06,.0,abs(a.r+b.g*.25-.62));
        vec3 col=mix(vec3(.80,.78,.75),vec3(.66,.65,.65),smoothstep(.35,.7,a.b))*(.82+.28*b.a); col=mix(col,vec3(.42,.43,.46),vein*.55);
        if(an.y<.6){ float row=q.y/2.1, off=floor(row)*1.7; float j=max(cr((fract(row)-.5)*2.1-1.02,.035),cr((fract((q.x+off)/3.4)-.5)*3.4-1.67,.03)); col*=1.0-.55*j; col*=.86+.2*fract(sin(floor(row)*91.7+floor((q.x+off)/3.4)*13.3)*43.7); col=mix(col,vec3(.62,.50,.36),smoothstep(.52,.75,c2.r)*.35); col*=.75+.25*fract(q.x*2.6+b.g*.4); }
        diffuseColor.rgb*=col;`,
      );
  };
  return m;
}

// Скалите на каньона: хоризонтални пластове в различни червени. k: колко е светло (в тунела по-малко)
export function rockMat(nTex, k = 1) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.96, side: THREE.DoubleSide, flatShading: true });
  m.onBeforeCompile = s => {
    s.uniforms.nTex = { value: nTex };
    s.uniforms.lk = { value: k };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform sampler2D nTex; uniform float lk;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 h=vec2(vW.x+vW.z*.7,vW.y); vec4 a=texture2D(nTex,h*vec2(.012,.05)), b=texture2D(nTex,h*vec2(.05,.16)), c2=texture2D(nTex,(vW.xz+vW.y)*.31);
        float y=vW.y*.34+a.r*1.8+b.g*.5, f=fract(y), id=floor(y), r1=fract(sin(id*91.7)*43.7);
        vec3 col=mix(vec3(.46,.150,.068),vec3(.74,.330,.160),r1); col=mix(col,vec3(.80,.56,.38),step(.80,fract(r1*7.3))*.75);
        col*=(.72+.5*b.r)*(.82+.36*c2.a); col*=1.0-.42*smoothstep(.86,1.0,f)*(1.0-smoothstep(.15,.6,fwidth(y)));
        diffuseColor.rgb=col*lk;`,
      );
  };
  m.customProgramCacheKey = () => 'rock';
  return m;
}
