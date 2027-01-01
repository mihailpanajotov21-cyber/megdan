// Mastery: какво печели всяка кола. Боята (ниво 10) е парче от шейдъра на колата, аксесоарът (ниво 7) се слага върху купето, стикерът (ниво 3) е и рисунката в значката (ниво 5)
// Боята: q е мястото по купето (x напред, y нагоре и към средата), vOP точката, nv колко е обърната към теб, tm секундите; rkE свети. Връща цвета
import * as THREE from 'three';

const HEX = 'vec2 s=vec2(1.0,1.7320508), ha=mod(p,s)-s*.5, hb=mod(p-s*.5,s)-s*.5, hg=dot(ha,ha)<dot(hb,hb)?ha:hb, hi=p-hg; float hd=max(abs(hg.x),dot(abs(hg),vec2(.5,.8660254)));';
export const MS = {
  petrohan: {
    paint: 'Козина', add: 'Мечешки уши', a: '#a8642c', b: '#3c1c0a', fin: [0.0, 0.62, 0.15], c: '#6b3a17', e: '#f0c48a',
    glsl: `float cl=fbm(q*vec2(1.6,2.6)), w=smoothstep(.45,.95,vn(vec2(q.x*1.5+tm*.9,q.y*1.2+tm*.15))); vec3 c=vec3(.028,.010,.004);
      for(int k=0;k<4;k++){ float m=float(k); vec2 d=vec2(q.x*(4.6+m*.9)+m*1.7,(q.y+.10*sin(q.x*3.0+cl*5.0+m)+q.x*.12)*(34.0+m*7.0)); float r=floor(d.y), h=h2(vec2(r,m*5.0)); d.x+=h*7.0+w*.35; float f=fract(d.x), id=h2(vec2(floor(d.x),r+m*31.0));
        float a=smoothstep(.0,.10,f)*(1.0-abs(fract(d.y)-.5)*2.0*smoothstep(.55,.0,f)-.15)*smoothstep(.02,.30,1.0-abs(fract(d.y)-.5)*2.0); vec3 t=mix(vec3(.105,.036,.010),vec3(.34,.150,.055),pow(1.0-f,1.4)*(.5+.5*id))*(.55+.9*cl); c=mix(c,t+vec3(.20,.12,.05)*w*(1.0-f),clamp(a,0.0,1.0)); }
      return c;`,
  },
  tenekiata: {
    paint: 'Лъскава ламарина', add: 'Ключ за навиване', a: '#e2b23a', b: '#6d4a10', fin: [0.75, 0.2, 0.7], c: '#c9ccd1', e: '#ffffff',
    glsl: `vec2 p=vec2(q.x*1.9,q.y*2.5); float row=floor(p.y); p.x+=h2(vec2(row,4.0))*.8; vec2 i=vec2(floor(p.x),row), f=fract(p); float h=h2(i+3.0);
      vec2 e=min(f,1.0-f)/vec2(1.9,2.5); float ed0=min(e.x,e.y), seam=1.0-smoothstep(.004,.014,ed0);
      vec2 rv=vec2(abs(fract(f.x*4.0)-.5)/4.0/1.9,abs(ed0-.034)); float riv=(1.0-smoothstep(.007,.011,length(vec2(e.x<e.y?abs(fract(f.y*3.0)-.5)/3.0/2.5:rv.x,rv.y))));
      float br=vn(h>.5?vec2(q.x*4.0,q.y*120.0):vec2(q.x*120.0,q.y*4.0));
      vec3 c=h<.20?vec3(.80,.33,.13):h<.40?vec3(.92,.62,.16):vec3(.66,.70,.75); c*=.62+.5*br+.25*sin(h*30.0);
      rkE=vec3(1.0,.96,.85)*(beam()*.30+riv*.10); return mix(c,vec3(.03),seam)*(1.0+riv*.7);`,
  },
  sharkolia: {
    paint: 'Залез в прерията', add: 'Каубойска шапка', a: '#e2762a', b: '#5b1330', fin: [0.1, 0.24, 1], c: '#e2602a', e: '#ffd28a',
    glsl: `float h=clamp((vOP.y-.24)/.72,0.0,1.0), x=vOP.z*1.15; vec3 c=mix(vec3(1.0,.50,.05),vec3(.95,.12,.05),smoothstep(.10,.42,h)); c=mix(c,vec3(.30,.02,.16),smoothstep(.38,.72,h)); c=mix(c,vec3(.045,.008,.075),smoothstep(.66,1.0,h));
      vec2 s=vec2(vOP.z+.45,(vOP.y-.56)*1.0); float r=length(s), sun=1.0-smoothstep(.215,.225,r), bar=step(.30,fract((vOP.y-tm*.02)*17.0)+smoothstep(.50,.80,vOP.y)); float sd=step(.45,abs(vOP.x));
      c=mix(c,vec3(1.0,.86,.32),sun*bar*sd); rkE=(vec3(1.0,.45,.08)*exp(-r*4.0)*.30+vec3(1.0,.80,.25)*sun*bar*.35)*sd;
      float far=.40+.12*floor(vn(vec2(x*1.5+tm*.05,1.0))*3.4)/3.0*2.0*.55, n2=.31+.05*vn(vec2(x*3.0+tm*.16,5.0));
      c=mix(c,vec3(.23,.018,.055),1.0-smoothstep(far-.006,far+.006,vOP.y)); 
      vec2 k=vec2(fract(x*.62+tm*.10)-.5,vOP.y); float kh=h2(vec2(floor(x*.62+tm*.10),2.0)); float cac=step(abs(k.x),.028)*step(k.y,.60)+step(abs(k.x-.05),.075)*step(abs(k.y-.44),.022)+step(abs(k.x-.11),.018)*step(abs(k.y-.49),.07);
      c=mix(c,vec3(.012,.002,.006),clamp(cac*step(.30,kh)+1.0-smoothstep(n2-.004,n2+.004,vOP.y),0.0,1.0)*sd);
      rkE+=vec3(1.0,.9,.8)*glint(q*1.3)*smoothstep(.75,.95,h)*.8; return c;`,
  },
  brasnach: {
    paint: 'Остриета', add: 'Въртящ се трион', a: '#d9232e', b: '#33060a', fin: [0.8, 0.22, 0.8], c: '#7d858d', e: '#ff3a3a',
    glsl: `vec2 p=vec2(q.x*1.5+q.y*1.5,q.y*4.2-q.x*.7), i=floor(p), f=fract(p), id=vec2(0.0); float d1=9.0, d2=9.0;
      for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)), r=g+vec2(h2(i+g),h2(i+g+17.3))*.85+.07-f; float d=abs(r.x)+abs(r.y)*.7; if(d<d1){ d2=d1; d1=d; id=i+g; } else if(d<d2) d2=d; }
      float e=d2-d1, h=h2(id+1.7), br=vn(vec2((q.x*cos(h*3.0)+q.y*sin(h*3.0))*90.0,h*9.0)), ln=1.0-smoothstep(.0,.05,e), run=pow(.5+.5*sin(q.x*2.2+tm*2.4+h*2.0),8.0);
      float sh=.5+.5*sin(h*6.28+tm*.7+nv*4.0); rkE=vec3(1.0,.05,.02)*(ln*(.25+run*1.6)+(1.0-smoothstep(.0,.20,e))*run*.18)+vec3(.8,.9,1.0)*pow(sh,18.0)*.22;
      return mix(mix(vec3(.05,.055,.065),vec3(.62,.66,.72),sh*.8+br*.2),vec3(.10,.0,.0),ln);`,
  },
  donka: {
    paint: 'Мехурчета', add: 'Балон от дъвка', a: '#ff6fa6', b: '#9c1547', fin: [0.02, 0.12, 1], c: '#ff4f8a', e: '#ffd0e2',
    glsl: `vec3 c=mix(vec3(.62,.030,.16),vec3(1.0,.16,.38),smoothstep(.2,.8,fbm(q*vec2(1.1,1.6)+vec2(tm*.08,-tm*.10))+nv*.25)); float ring=0.0, hl=0.0, in0=0.0;
      for(int k=0;k<3;k++){ float m=float(k), sc=3.1+m*2.4; vec2 g=q*sc+vec2(m*3.7,-tm*(.38+.16*m)), i=floor(g), f=fract(g)-.5; float h=h2(i+m*13.0);
        if(h>.42){ vec2 o=(vec2(h2(i+3.1),h2(i+7.7))-.5)*.36+vec2(sin(tm*1.2+h*20.0)*.06,0.0); float R=.14+.17*h2(i+11.0), d=length(f-o);
          in0=max(in0,1.0-smoothstep(R-.03,R,d)); ring=max(ring,1.0-smoothstep(.0,.045,abs(d-R))); hl=max(hl,1.0-smoothstep(.02,.07,length(f-o-vec2(-.35,.40)*R))); } }
      rkE=vec3(1.0,.62,.80)*ring*.34+vec3(1.0)*hl*.85+vec3(1.0,.85,.92)*beam()*.28; return mix(c,vec3(1.0,.36,.56),in0*.45);`,
  },
  vihren: {
    paint: 'Комикс', add: 'Шапка с перка', a: '#3f8cff', b: '#152f7a', fin: [0.0, 0.3, 1], c: '#2f7df0', e: '#ffe04a',
    glsl: `float u=q.x*.95+q.y*.55-tm*.10, bi=floor(u), bf=fract(u); int k=int(mod(bi,3.0)); vec3 A=k==0?vec3(.02,.20,.85):k==1?vec3(1.0,.62,.02):vec3(.85,.03,.03), B=k==0?vec3(.10,.62,1.0):k==1?vec3(1.0,.88,.30):vec3(1.0,.26,.12);
      vec2 g=mat2(.8,-.6,.6,.8)*q*17.0, f=fract(g)-.5; float R=.12+.50*bf+.05*sin(tm*1.6+q.x*4.0), dt=1.0-smoothstep(R-.06,R+.06,length(f)); vec3 c=mix(A,B,dt);
      float ln=min(bf,1.0-bf); c=mix(vec3(.004),c,smoothstep(.030,.042,ln)); float w=1.0-smoothstep(.0,.012,abs(ln-.062)); rkE=vec3(1.0)*beam()*.30; return mix(c,vec3(1.0),w);`,
  },
  krivets: {
    paint: 'Жив лед', add: 'Ледени кристали', a: '#59c8f2', b: '#0d3f66', fin: [0.2, 0.1, 1], c: '#5fc4ee', e: '#ffffff',
    glsl: `vec2 p=q*vec2(2.1,2.6)+vec2(fbm(q*2.0),fbm(q*2.0+4.0))*.35, i=floor(p), f=fract(p), id=vec2(0.0); float d1=9.0, d2=9.0;
      for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)), r=g+vec2(h2(i+g),h2(i+g+17.3))*.8+.1-f; float d=dot(r,r); if(d<d1){ d2=d1; d1=d; id=i+g; } else if(d<d2) d2=d; }
      float e=sqrt(d2)-sqrt(d1), ln=1.0-smoothstep(.0,.035,e), gl=1.0-smoothstep(.0,.22,e), fr=fbm(q*7.0+id*3.0), gr=.5+.5*sin(tm*.55+q.x*1.1), fs=smoothstep(.60-gr*.16,.80-gr*.10,fr*.75+gl*.35), run=pow(.5+.5*sin(q.x*3.0-tm*2.0+h2(id)*6.3),10.0);
      rkE=vec3(.45,.88,1.0)*(ln*(.35+run*.95)+glint(q)*1.4)+vec3(.30,.60,.75)*fs*.10;
      return mix(mix(vec3(.006,.060,.16),vec3(.05,.34,.58),h2(id+2.0)*.6+.4*fr),vec3(.72,.90,.98),fs*.85);`,
  },
  tok: {
    paint: 'Мълнии', add: 'Токови бобини', a: '#f5d21e', b: '#20307e', fin: [0.35, 0.16, 1], c: '#16225e', e: '#fff06a',
    glsl: `vec3 g=vec3(0.0); float fl=0.0;
      for(int k=0;k<5;k++){ float m=float(k), z=q.x*1.5+m*5.0, y0=.36+m*.34+.10*sin(tm*.7+m*2.0), y=y0+(vn(vec2(z*1.6+tm*.9,m*3.0))-.5)*.70+(vn(vec2(z*6.0-tm*1.3,m+8.0))-.5)*.26+(vn(vec2(z*17.0,tm*1.6+m))-.5)*.10, d=abs(q.y-y);
        float on=smoothstep(.40,.52,vn(vec2(tm*.75+m*4.0,q.x*.40+m))); g+=(vec3(1.0,.93,.35)*(1.0-smoothstep(.010,.026,d))*1.7+vec3(1.0,.62,.05)*.016/(d+.03)*(1.0-smoothstep(.10,.30,d)))*on; fl+=on*exp(-d*6.0); }
      rkE=g; return mix(vec3(.004,.006,.028),vec3(.018,.040,.20),clamp(fl*.6+fbm(q*3.0)*.35-.08,0.0,1.0));`,
  },
  smyana: {
    paint: 'Град през нощта', add: 'Неонова луна', a: '#7d5bff', b: '#160b46', fin: [0.2, 0.16, 1], c: '#1b1446', e: '#ffcf6a',
    glsl: `float x=vOP.z*1.0, y=vOP.y+abs(vOP.x)*.0; vec3 sky=mix(vec3(.10,.018,.20),vec3(.006,.008,.045),smoothstep(.45,1.05,vOP.y)); rkE=vec3(.75,.85,1.0)*glint(q*1.2)*smoothstep(.62,.80,vOP.y)*1.1;
      vec3 c=sky; float sd=smoothstep(.30,.50,abs(vOP.x)+.9-vOP.y);
      for(int k=0;k<2;k++){ float m=float(k), w=.24-.06*m, u=x+m*.13, b=floor(u/w), h=h2(vec2(b,m*7.0+1.0)), top=.86-.22*m-.30*h; float in1=step(vOP.y,top)*step(.012,abs(fract(u/w)-.0)*w);
        vec3 bl=mix(vec3(.030,.022,.085),vec3(.010,.008,.026),m); vec2 g=vec2(fract(u/w)*(3.0+floor(h*3.0)),(vOP.y)*17.0), gi=floor(g)+vec2(b*9.0,m*50.0), gf=fract(g); float lit=step(.46,h2(gi))*(.35+.65*smoothstep(.35,.65,vn(vec2(tm*.35+h2(gi+2.0)*40.0,3.0)))), wn=step(.22,gf.x)*step(gf.x,.78)*step(.26,gf.y)*step(gf.y,.76);
        vec3 lc=h2(gi+5.0)<.72?vec3(1.0,.62,.18):vec3(.35,.80,1.0); c=mix(c,bl+lc*lit*wn*.45,in1); rkE=mix(rkE,lc*lit*wn*.75,in1); }
      vec2 e=trails(.70); rkE+=(vec3(1.0,.10,.22)*e.x+vec3(1.0,.92,.75)*e.y)*(1.0-smoothstep(.30,.42,vOP.y)); return c;`,
  },
  glarus: {
    paint: 'Морски вълни', add: 'Сърф', a: '#ff9a2e', b: '#0f7f96', fin: [0.02, 0.2, 1], c: '#ff9a3a', e: '#ffe9a8',
    glsl: `vec3 c=mix(vec3(1.0,.60,.07),vec3(1.0,.20,.06),smoothstep(.45,.95,vOP.y)); vec2 s=vec2(vOP.z-.75,vOP.y-.70); float a=atan(s.y,s.x)/6.2832; c=mix(c,vec3(1.0,.80,.24),smoothstep(.45,.55,abs(fract(a*18.0+tm*.05)-.5)*2.0)*.55);
      for(int k=0;k<4;k++){ float m=float(k), x=vOP.z*(3.6-m*.35)+tm*(.9+.25*m)+m*1.9, y=.66-m*.105+.045*sin(x)+.018*sin(x*2.3+m), d=y-vOP.y; vec3 w=mix(vec3(.02,.55,.62),vec3(.004,.14,.34),m/3.0); float in1=smoothstep(-.004,.004,d); c=mix(c,w+vec3(.03,.10,.10)*smoothstep(.55,.8,fbm(vec2(vOP.z*6.0+tm*.6,vOP.y*16.0+m))),in1); float fo=(1.0-smoothstep(.0,.020,d))*in1; c=mix(c,vec3(.95,.99,1.0),fo); }
      rkE=vec3(1.0,.95,.80)*glint(q*1.1)*(1.0-smoothstep(.55,.70,vOP.y))*1.1+vec3(1.0,.8,.5)*beam()*.18; return c;`,
  },
  trakia: {
    paint: 'Кралско кадифе', add: 'Корона', a: '#8a2be2', b: '#2c0a4a', fin: [0.1, 0.42, 0.45], c: '#5a1690', e: '#ffd76a',
    glsl: `vec2 p=mat2(.7071,-.7071,.7071,.7071)*q*4.6, f=fract(p)-.5; vec2 e=.5-abs(f); float ed0=min(e.x,e.y), puff=smoothstep(.0,.40,ed0), cr=length(e);
      float sh=.5+.5*dot(normalize(vec3(f*1.3*(1.0-puff*.6),.55)),normalize(vec3(sin(tm*.6)*.6,.75,.5))), w=pow(.5+.5*sin(q.x*1.5+q.y*1.8-tm*1.1),6.0);
      vec3 c=mix(vec3(.022,.003,.070),vec3(.20,.018,.50),puff*sh)+vec3(.20,.05,.40)*pow(1.0-nv,2.0)*.5; float ln=1.0-smoothstep(.012,.028,ed0), bt=1.0-smoothstep(.085,.105,cr);
      rkE=vec3(1.0,.72,.22)*(ln*(.10+w*.75)+bt*(.18+w*.9)+glint(q)*.7); return mix(c,vec3(.95,.55,.07),max(ln*.85,bt));`,
  },
  sokol: {
    paint: 'Меден кит', add: 'Крила и антенки', a: '#ffb81c', b: '#5a2c00', fin: [0.05, 0.14, 1], c: '#ff9f0a', e: '#fff0a0',
    glsl: `vec2 p=q*vec2(5.6,6.0); ${HEX} float h=h2(hi*1.37+2.0), ed0=.5-hd, wall=1.0-smoothstep(.035,.075,ed0), lv=.5+.5*sin(tm*.9+h*6.28+hi.x*.35), fill=smoothstep(-.03,.03,(lv*1.1-.05)-(hg.y+.5));
      vec3 hon=mix(vec3(.62,.19,.0),vec3(1.0,.56,.02),.4+.6*fill)*(.75+.5*(1.0-hd*1.6)), emp=vec3(.16,.050,.002); vec3 c=mix(emp,hon,h<.16?0.0:fill*.9+.1);
      float hl=1.0-smoothstep(.03,.09,length(hg-vec2(-.17,.20))); rkE=vec3(1.0,.60,.08)*(fill*.16+pow(.5+.5*sin(hi.x*.55+hi.y*.3-tm*1.8),10.0)*.55)*(1.0-wall)*step(.16,h)+vec3(1.0,.95,.7)*hl*.55*step(.16,h); return mix(c,vec3(.018,.010,.004),wall);`,
  },
  zmey: {
    paint: 'Люспи с жар', add: 'Рога и гребен', a: '#1fae62', b: '#0a4427', fin: [0.42, 0.24, 1], c: '#0b6a38', e: '#ff8a1e',
    glsl: `vec2 p=vec2(q.x*7.2,q.y*7.6); float dd=9.0, hh=0.0; vec2 cc=vec2(0.0);
      for(int k=1;k>=-1;k--){ float i=floor(p.x)+float(k), off=.5*mod(i,2.0), j=floor(p.y-off+.5); vec2 c=vec2(i,j+off); float d=length((p-c)*vec2(.80,1.0)); if(d<.72){ dd=d/.72; hh=h2(c); cc=c; break; } }
      float rim=smoothstep(.78,.98,dd), lit=smoothstep(.0,.9,dot(p-cc,vec2(.62,.0))+.35), pu=pow(.5+.5*sin(cc.x*.42+tm*2.1+hh*1.2),5.0), br=.5+.5*sin(cc.x*.21+tm*.9);
      rkE=vec3(1.0,.34,.03)*rim*(.20+pu*1.35)+vec3(.9,.72,.25)*pow(max(0.0,sin(hh*40.0+tm*1.3)),24.0)*(1.0-rim)*.30;
      return mix(mix(vec3(.002,.045,.022),vec3(.015,.36,.15),lit*(.45+.55*hh)+br*.12),vec3(.10,.018,.0),rim*.8);`,
  },
  hala: {
    paint: 'Буря', add: 'Торнадо', a: '#8f7bd6', b: '#231a4a', fin: [0.15, 0.26, 0.9], c: '#5b4a96', e: '#d8ccff',
    glsl: `vec2 w=vec2(q.x*.75+tm*.34,q.y*1.9); float a=fbm(w*1.5), b=fbm(w*vec2(1.3,2.6)+vec2(a*2.6,tm*.12)), s=smoothstep(.24,.76,b), st=vn(vec2(q.x*1.3+tm*2.0,q.y*30.0+a*6.0));
      float bo=smoothstep(.55,.95,vn(vec2(tm*.55,2.0)))*exp(-abs(q.x-(.0+1.4*sin(floor(tm*.55)*2.7)))*1.1);
      rkE=vec3(.62,.55,1.0)*bo*s*.42+vec3(.85,.88,1.0)*pow(st,7.0)*.55; return mix(vec3(.018,.012,.055),mix(vec3(.15,.10,.36),vec3(.60,.56,.80),smoothstep(.45,.95,b)),s)*(.85+.4*st);`,
  },
  musala: {
    paint: 'Скок в космоса', add: 'Ракетни двигатели', a: '#2ec4ff', b: '#1a0f52', fin: [0.3, 0.14, 1], c: '#10104a', e: '#8fe6ff',
    glsl: `float n=fbm(q*vec2(1.0,1.6)+vec2(tm*.10,0.0)), m=fbm(q*vec2(1.7,2.4)+vec2(tm*.16+n*2.0,5.0)); vec3 c=mix(vec3(.004,.004,.022),vec3(.10,.015,.30),smoothstep(.35,.75,n)); c=mix(c,vec3(.0,.20,.42),smoothstep(.50,.85,m)*.8); c=mix(c,vec3(.62,.05,.34),smoothstep(.62,.85,n*m*2.0)*.6);
      float t=0.0, y=vOP.y*1.2+abs(vOP.x)*.9; vec3 e=vec3(0.0);
      for(int k=0;k<4;k++){ float g=float(k), f=y*(19.0+g*13.0)+g*3.7, i=floor(f), h=h2(vec2(i,g*7.0)), z=fract(vOP.z*(.16+.09*g)+tm*(.55+h*.9)+h*9.0), s=smoothstep(.45,.985,z); s*=s*(1.0-smoothstep(.985,1.0,z))*(1.0-smoothstep(.05,.32,abs(fract(f)-.5)))*step(.70,h2(vec2(i,g+3.0))); e+=mix(vec3(.45,.85,1.0),vec3(1.0),h)*s; }
      rkE=e*1.15+vec3(.8,.9,1.0)*glint(q*1.2)*1.1; return c+e*.12;`,
  },
  overkill: {
    paint: 'Призрачна мъгла', add: 'Малкото привидение', a: '#19e0c0', b: '#0b1f3a', fin: [0.25, 0.2, 1], c: '#0a1c22', e: '#8effea',
    glsl: `vec2 p=vec2(q.x*.95+tm*.26,q.y*1.5); float a=fbm(p*1.5+vec2(0.0,tm*.10)), b=fbm(p*2.1+vec2(a*3.2,-tm*.16)), c0=fbm(p*vec2(3.0,4.2)+b*3.0);
      float wis=pow(1.0-abs(b-.50)*2.0,9.0), sm=smoothstep(.42,.80,a*.6+c0*.5); 
      rkE=vec3(.12,1.0,.80)*wis*(.45+.35*sin(tm*.9+q.x*2.0))+vec3(.35,.80,.95)*sm*.12+vec3(.8,1.0,.95)*pow(1.0-nv,3.0)*.20; return mix(vec3(.003,.007,.012),vec3(.18,.42,.44),sm*.75)+vec3(.02,.20,.17)*wis;`,
  },
};
export const msOf = fin => (fin?.startsWith('ms-') ? MS[fin.slice(3)] : null);
for (const id in MS) {
  const m = MS[id];
  Object.assign(m, { id: 'ms-' + id, car: id, rank: 6, m: m.fin[0], r: m.fin[1], cc: m.fin[2] });
}

// Стикерите: 100 на 100, c е цветът
const rays = (n, f) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${(i * 360) / n} 50 50)">${f(i)}</g>`).join('');
const poly = (pts, c) => `<path d="M${pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}Z" fill="${c}"/>`;
const ring = (n, r, r2, a0 = 0) => Array.from({ length: n * 2 }, (_, i) => [50 + Math.sin((i / n) * Math.PI + a0) * (i % 2 ? r2 : r), 50 - Math.cos((i / n) * Math.PI + a0) * (i % 2 ? r2 : r)]);
const line = (c, w, d) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const EMB = {
  petrohan: c => `<g fill="${c}"><path d="M50 46c17 0 31 15 31 30 0 11-9 15-16 13-6-2-10-3-15-3s-9 1-15 3c-7 2-16-2-16-13 0-15 14-30 31-30z"/><ellipse cx="17" cy="45" rx="9" ry="12" transform="rotate(-22 17 45)"/><ellipse cx="38" cy="26" rx="10" ry="14" transform="rotate(-6 38 26)"/><ellipse cx="62" cy="26" rx="10" ry="14" transform="rotate(6 62 26)"/><ellipse cx="83" cy="45" rx="9" ry="12" transform="rotate(22 83 45)"/></g>`,
  tenekiata: c => `<g>${line(c, 7, 'M22 22v56c0 7 12 13 28 13s28-6 28-13V22')}<ellipse cx="50" cy="22" rx="28" ry="12" fill="none" stroke="${c}" stroke-width="7"/>${line(c, 5, 'M24 44c6 7 46 7 52 0M24 62c6 7 46 7 52 0')}<path d="M50 14l3.500 6h7l-5 4.500 2 6.500-7.500-4-7.500 4 2-6.500-5-4.500h7z" fill="${c}"/></g>`,
  sharkolia: c => poly(ring(5, 40, 17), c) + Array.from({ length: 5 }, (_, i) => `<circle cx="${(50 + Math.sin(i * 1.2566) * 41).toFixed(1)}" cy="${(50 - Math.cos(i * 1.2566) * 41).toFixed(1)}" r="7.500" fill="${c}"/>`).join(''),
  brasnach: c => `<path fill-rule="evenodd" fill="${c}" d="M${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.2832, b = a + 0.1, p = (r, t) => `${(50 + Math.sin(t) * r).toFixed(1)} ${(50 - Math.cos(t) * r).toFixed(1)}`; return `${p(33, a)}L${p(47, b)}`; }).join('L')}ZM50 38a12 12 0 1 0 0 24 12 12 0 0 0 0-24z"/>`,
  donka: c => `<circle cx="44" cy="58" r="31" fill="none" stroke="${c}" stroke-width="8"/>${line(c, 8, 'M28 52A18 18 0 0 1 42 40')}<circle cx="82" cy="22" r="12" fill="none" stroke="${c}" stroke-width="7"/><circle cx="60" cy="9" r="6" fill="${c}"/>`,
  vihren: c => `<g fill="${c}"><path d="M50 30C36 14 12 12 8 22s22 16 42 12zM50 30c14-16 38-18 42-8s-22 16-42 12z"/><circle cx="50" cy="31" r="6"/><path d="M46.500 35h7v13h-7z"/><path fill-rule="evenodd" d="M50 46c22 0 35 14 35 34 0 6-15 11-35 11s-35-5-35-11c0-20 13-34 35-34zm-8 9c-7 6-9 15-9 29 3 .8 6 1.200 9 1.400zm16 0v30.400c3-.2 6-.6 9-1.400 0-14-2-23-9-29z"/></g>`,
  krivets: c => `<g stroke="${c}" stroke-width="7" stroke-linecap="round" fill="none">${rays(6, () => '<path d="M50 50V7M50 26L37 14M50 26L63 14M50 38L41 30M50 38L59 30"/>')}</g>`,
  tok: c => `<g fill="${c}"><path d="M58 3L22 55h22L36 97l42-56H54z"/></g>${line(c, 6, 'M14 26a44 44 0 0 0-3 40M86 74a44 44 0 0 0 3-40')}`,
  smyana: c => `<path d="M62 8A43 43 0 1 0 92 66 36 36 0 0 1 62 8z" fill="${c}"/><path d="M76 16l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM88 44l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="${c}"/>`,
  glarus: c => `<circle cx="50" cy="50" r="21" fill="${c}"/>${rays(10, () => `<path d="M50 5l6 17H44z" fill="${c}"/>`)}`,
  trakia: c => `<path d="M10 28l20 20L50 14l20 34 20-20-8 46H18z" fill="${c}"/><path d="M18 80h64v9H18z" fill="${c}"/><g fill="${c}"><circle cx="10" cy="24" r="6"/><circle cx="50" cy="10" r="7"/><circle cx="90" cy="24" r="6"/></g>`,
  sokol: c => `<g fill="${c}"><ellipse cx="26" cy="40" rx="25" ry="11" transform="rotate(24 26 40)" opacity=".75"/><ellipse cx="74" cy="40" rx="25" ry="11" transform="rotate(-24 74 40)" opacity=".75"/><circle cx="50" cy="27" r="11"/><path d="M37 40h26l2 9H35zM34 54h32l-1 10H35zM37 69h26l-4 9H41zM43 82h14l-7 15z"/></g>${line(c, 4.5, 'M45 18C43 9 38 6 32 6M55 18c2-9 7-12 13-12')}`,
  zmey: c => `<g fill="${c}"><path d="M8 12C22 30 30 52 30 92 40 62 34 32 8 12Z"/><path d="M34 4C52 26 60 56 56 98 70 62 62 26 34 4Z"/><path d="M62 10C78 28 86 50 80 86 96 56 88 26 62 10Z"/></g>`,
  hala: c => line(c, 8, 'M12 16h76M20 32h62M30 48h46M38 64h30M46 79h16M53 92h4'),
  musala: c => `<g fill="${c}" transform="rotate(38 50 50)"><path fill-rule="evenodd" d="M50 2c14 13 18 30 18 46v18H32V48C32 32 36 15 50 2zm0 28a9 9 0 1 0 0 18 9 9 0 0 0 0-18z"/><path d="M28 50v26L14 82c0-14 4-25 14-32zM72 50v26l14 6c0-14-4-25-14-32zM41 71h18l-9 27z"/></g>`,
  overkill: c => `<path fill-rule="evenodd" fill="${c}" d="M50 6c23 0 34 17 34 38v48l-11-9-11 10-12-10-12 10-11-10-11 9V44C16 23 27 6 50 6zM38 36c-5 0-8 5-8 10s3 9 8 9 8-4 8-9-3-10-8-10zm24 0c-5 0-8 5-8 10s3 9 8 9 8-4 8-9-3-10-8-10z"/>`,
};
// Стикерите в гаража: номер 21 е първата кола
const IDS = Object.keys(MS);
export const stkOf = id => 21 + IDS.indexOf(id);
const art = {};
export function msArt(n, c, ready) {
  const id = IDS[n - 21];
  if (!id) return null;
  const q = (art[n + c] ||= (() => {
    const im = new Image(),
      o = { im, wait: [] };
    im.onload = () => {
      o.ok = true;
      for (const f of o.wait.splice(0)) f();
    };
    im.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="-4 -4 108 108">${EMB[id](c)}</svg>`);
    return o;
  })());
  if (q.ok) return q.im;
  if (ready) q.wait.push(ready);
  return null;
}
// Значката до името: щит в цвета на колата
export const plate = (id, n = '') => {
  const m = MS[id];
  return `<svg viewBox="0 0 120 132"><defs><linearGradient id="ms${id}" x2="0" y2="1"><stop stop-color="${m.a}"/><stop offset="1" stop-color="${m.b}"/></linearGradient></defs><path d="M60 3L112 28V84C112 106 88 121 60 129 32 121 8 106 8 84V28Z" fill="#ffd98a"/><path d="M60 11L105 33V83C105 101 84 114 60 121 36 114 15 101 15 83V33Z" fill="url(#ms${id})"/><g transform="translate(${n ? 34 : 29} ${n ? 22 : 33}) scale(${n ? 0.52 : 0.62})">${EMB[id]('#fff')}</g>${n ? `<text x="60" y="110" text-anchor="middle" font-family="SofiaX, sans-serif" font-weight="900" font-size="34" fill="#fff">${n}</text>` : ''}</svg>`;
};

// Аксесоарите. K: колата от makeCar; връща групата, а g.userData.tick(t) я движи
const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, metalness: 0, clearcoat: 0.6, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  return o;
};
const lathe = (pts, n = 40) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);
function horn(s, P, R, k = 0.1) {
  const c = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0] * s, p[1], p[2]))),
    n = 24,
    m = 12,
    V = [],
    I = [],
    f = c.computeFrenetFrames(n);
  for (let i = 0; i <= n; i++) {
    const q = c.getPointAt(i / n),
      r = R * Math.pow(1 - i / n, 0.8) * (1 + k * Math.sin(i * 2.1)) + 0.002;
    for (let j = 0; j <= m; j++) {
      const a = (j / m) * 6.28319,
        v = f.normals[i].clone().multiplyScalar(Math.cos(a) * r).add(f.binormals[i].clone().multiplyScalar(Math.sin(a) * r)).add(q);
      V.push(v.x, v.y, v.z);
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = i * (m + 1) + j;
      I.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
const shape = (d, depth, bev = 0.006) => {
  const s = new THREE.Shape();
  d(s);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 20 });
  g.translate(0, 0, -depth / 2);
  return g;
};
const BUILD = {
  petrohan(G, { top, rz }) {
    const f = mat('#5a2f14', { roughness: 0.95, clearcoat: 0 }), p = mat('#d99a72', { roughness: 0.9, clearcoat: 0 });
    for (const s of [1, -1]) {
      const o = new THREE.Group(), z = rz + 0.1, a = mesh(new THREE.SphereGeometry(0.17, 28, 20), f), b = mesh(new THREE.SphereGeometry(0.115, 24, 16), p, 0, 0.005, 0.045);
      a.scale.set(1, 1, 0.42);
      b.scale.set(1, 1, 0.36);
      o.add(a, b);
      o.position.set(s * 0.42, top(s * 0.42, z) + 0.1, z);
      o.rotation.z = -s * 0.3;
      o.scale.setScalar(1.18);
      G.add(o);
    }
  },
  tenekiata(G, { top, D }) {
    const m = mat('#e0a92c', { metalness: 0.9, roughness: 0.22 }), o = new THREE.Group(), z = D.tail - 0.02;
    const ax = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 20), m);
    ax.rotation.x = Math.PI / 2;
    ax.position.z = 0.1;
    o.add(ax);
    for (const s of [1, -1]) {
      const r = mesh(new THREE.TorusGeometry(0.12, 0.032, 14, 36), m, s * 0.15, 0, -0.06);
      o.add(r);
    }
    o.scale.setScalar(1.55);
    o.position.set(0, 0.62, z - 0.12);
    G.add(o);
    G.userData.tick = t => (o.rotation.z = -t * 1.6);
  },
  sharkolia(G, { top, rz }) {
    const m = mat('#7a4520', { roughness: 0.82, clearcoat: 0.05, side: 2 }), b = mat('#1d0f08', { roughness: 0.6 }), g = mat('#f2c23c', { metalness: 0.9, roughness: 0.25 });
    const br = new THREE.CylinderGeometry(0.40, 0.40, 0.014, 64, 6), p = br.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z) / 0.4;
      p.setZ(i, z * 1.12);
      p.setY(i, p.getY(i) + Math.pow(Math.abs(x) / 0.4, 2.4) * 0.16 * r - Math.pow(Math.abs(z) / 0.4, 2) * 0.035);
    }
    br.computeVertexNormals();
    const cr = lathe([[0.215, 0], [0.205, 0.08], [0.185, 0.17], [0.15, 0.225], [0.08, 0.235], [0, 0.215]]), q = cr.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const y = q.getY(i), x = q.getX(i), z = q.getZ(i);
      q.setZ(i, z * 1.15);
      if (y > 0.1) { q.setX(i, x * (1 - ((y - 0.1) / 0.13) * 0.28 * (z > 0 ? 1.2 : 0.8))); q.setY(i, y - Math.exp(-x * x * 160) * 0.05 * ((y - 0.1) / 0.13)); }
    }
    cr.computeVertexNormals();
    const bd = mesh(lathe([[0.219, 0.012], [0.222, 0.03], [0.214, 0.06], [0.205, 0.062]]), b);
    bd.scale.z = 1.15;
    const o = new THREE.Group();
    o.add(mesh(br, m), mesh(cr, m), bd, mesh(new THREE.TorusGeometry(0.026, 0.008, 8, 20), g, 0, 0.038, 0.252));
    o.position.set(0, top(0, rz) + 0.012, rz);
    o.rotation.set(-0.06, 0.28, 0);
    o.scale.setScalar(1.1);
    G.add(o);
  },
  brasnach(G, { top, rz, D }) {
    const m = mat('#c9d1d8', { metalness: 1, roughness: 0.2 }), k = mat('#14161a', { roughness: 0.5 }), r = mat('#c4121c', { roughness: 0.3 });
    const s = mesh(shape(h => { for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832; h[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 0.21, Math.sin(a) * 0.21); h.lineTo(Math.cos(a + 0.06) * 0.285, Math.sin(a + 0.06) * 0.285); } h.closePath(); const c = new THREE.Path(); c.absarc(0, 0, 0.03, 0, 6.3); h.holes.push(c); }, 0.012, 0.004), m),
      hub = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 28), r);
    hub.rotation.x = Math.PI / 2;
    const w = new THREE.Group();
    w.add(s, hub);
    w.rotation.y = Math.PI / 2;
    const z = rz - 0.62, y = top(0, z);
    w.position.set(0, y + 0.1, z);
    G.add(w);
    for (const e of [1, -1]) { const h = mesh(new THREE.BoxGeometry(0.03, 0.16, 0.26), k, e * 0.055, y + 0.03, z); G.add(h); }
    G.userData.tick = t => { s.rotation.z = -t * 5; hub.rotation.y = t * 5; };
  },
  donka(G, { D }) {
    const m = mat('#ff6fa6', { roughness: 0.05, transparent: true, opacity: 0.74, emissive: '#ff3f86', emissiveIntensity: 0.18, clearcoat: 1 }), o = new THREE.Group(), s = mesh(new THREE.SphereGeometry(0.3, 40, 28), m, 0, 0, -0.27), n = mesh(new THREE.ConeGeometry(0.09, 0.16, 20), m, 0, 0, 0);
    n.rotation.x = Math.PI / 2;
    const w = mesh(new THREE.SphereGeometry(0.05, 16, 12), mat('#fff', { roughness: 0.1 }), -0.12, 0.17, -0.45);
    w.scale.set(1.2, 0.8, 0.5);
    o.add(s, n, w);
    o.position.set(0, 0.62, D.tail + 0.02);
    G.add(o);
    G.userData.tick = t => o.scale.setScalar(0.86 + 0.18 * Math.sin(t * 1.5));
  },
  vihren(G, { top, rz }) {
    const C = ['#e3262e', '#ffd21f', '#2467d6', '#22a45a'], o = new THREE.Group();
    for (let i = 0; i < 8; i++) o.add(mesh(new THREE.SphereGeometry(0.27, 8, 18, (i / 8) * 6.2832, 0.7854, 0, 1.45), mat(C[i % 4], { roughness: 0.6, clearcoat: 0.1 })));
    const pk = mat('#2467d6', { roughness: 0.6 }), v = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.014, 32, 1, false, -1.25, 2.5), pk, 0, 0.035, 0.17);
    v.scale.set(1.05, 1, 1.1);
    v.rotation.x = 0.12;
    const st = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.11, 10), mat('#d9dde2', { metalness: 0.8 }), 0, 0.31, 0), pr = new THREE.Group();
    for (const s of [1, -1]) { const b = mesh(new THREE.SphereGeometry(0.12, 20, 10), mat(s > 0 ? '#ffd21f' : '#e3262e'), s * 0.12, 0, 0); b.scale.set(1, 0.07, 0.34); b.rotation.x = s * 0.35; pr.add(b); }
    pr.add(mesh(new THREE.SphereGeometry(0.025, 14, 10), pk));
    pr.position.y = 0.37;
    o.add(v, st, pr);
    o.position.set(0, top(0, rz) - 0.035, rz);
    G.add(o);
    G.userData.tick = t => (pr.rotation.y = t * 7);
  },
  krivets(G, { top, rz }) {
    const m = mat('#bfeaff', { roughness: 0.08, transparent: true, opacity: 0.88, emissive: '#3fb4ee', emissiveIntensity: 0.35, flatShading: true });
    let q = 7;
    const r = () => (q = (q * 16807) % 2147483647) / 2147483647,
      cl = (x0, z0, n, S) => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 6.283 + r(), d = i ? 0.05 + 0.07 * r() : 0, h = (i ? 0.12 + 0.15 * r() : 0.34) * S, x = x0 + Math.cos(a) * d * S, z = z0 + Math.sin(a) * d * S, t = new THREE.ConeGeometry(0.034 * S, h * 0.34, 6), o = new THREE.Group();
          t.translate(0, h * 0.53, 0);
          o.add(new THREE.Mesh(new THREE.CylinderGeometry(0.034 * S, 0.042 * S, h * 0.72, 6), m), new THREE.Mesh(t, m));
          o.position.set(x, (top(x, z) ?? top(x0, z0)) + h * 0.28, z);
          o.rotation.set(Math.sin(a) * (i ? 0.5 : 0) - 0.12, 0, -Math.cos(a) * (i ? 0.5 : 0));
          G.add(o);
        }
      };
    cl(0.3, rz - 0.18, 7, 1);
    cl(-0.34, rz - 0.4, 6, 0.85);
    cl(-0.05, rz - 0.62, 8, 1.2);
    G.userData.tick = t => (m.emissiveIntensity = 0.35 + 0.18 * Math.sin(t * 1.8));
  },
  tok(G, { top, rz }) {
    const c = mat('#d9772c', { metalness: 0.9, roughness: 0.25 }), k = mat('#1a1c22'), g = mat('#dfe8ff', { metalness: 0.9, roughness: 0.12, emissive: '#6fa0ff', emissiveIntensity: 0.4 }), A = [];
    for (const s of [1, -1]) {
      const z = rz - 0.35, y = top(s * 0.34, z), o = new THREE.Group();
      o.add(mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.03, 24), k, 0, 0.01, 0), mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 20), k, 0, 0.13, 0));
      for (let i = 0; i < 7; i++) { const t = mesh(new THREE.TorusGeometry(0.05, 0.013, 8, 24), c, 0, 0.045 + i * 0.027, 0); t.rotation.x = Math.PI / 2; o.add(t); }
      const b = mesh(new THREE.TorusGeometry(0.075, 0.036, 14, 32), g, 0, 0.27, 0);
      b.rotation.x = Math.PI / 2;
      o.add(b, mesh(new THREE.SphereGeometry(0.05, 18, 12), g, 0, 0.27, 0));
      o.position.set(s * 0.34, y, z);
      G.add(o);
      A.push(new THREE.Vector3(s * 0.34, y + 0.27, z));
    }
    const lm = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff7a0').multiplyScalar(2.2), toneMapped: false }), L = [];
    for (let k2 = 0; k2 < 3; k2++) { const l = mesh(new THREE.BufferGeometry(), lm); L.push(l); G.add(l); }
    G.userData.tick = t =>
      L.forEach((l, n) => {
        const P = [];
        for (let i = 0; i <= 14; i++) { const u = i / 14, p = A[0].clone().lerp(A[1], u), e = Math.sin(u * Math.PI); p.y += e * (0.07 + n * 0.05) + e * 0.07 * Math.sin(i * 2.3 + t * (3 + n) + n * 5); p.z += e * 0.06 * Math.sin(i * 1.7 - t * (2.6 + n) + n * 3); P.push(p); }
        l.geometry.dispose();
        l.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, 'catmullrom', 0.1), 42, 0.006, 5);
      });
  },
  smyana(G, { top, rz }) {
    const o = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd36a').multiplyScalar(1.5), toneMapped: false }), v = new THREE.MeshBasicMaterial({ color: new THREE.Color('#8f6bff').multiplyScalar(1.7), toneMapped: false }), k = mat('#15131f');
    const cr = shape(s => { s.absarc(0, 0, 0.17, 0.75, 5.53, false); s.absarc(0.085, 0, 0.125, 5.2, 1.08, true); }, 0.035, 0.008);
    o.add(mesh(cr, m, 0, 0.21, 0));
    const st = (x, y, r) => o.add(mesh(shape(s => { for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832, q = i % 2 ? r * 0.36 : r; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } s.closePath(); }, 0.02, 0.004), v, x, y, 0));
    st(0.14, 0.27, 0.06);
    st(0.25, 0.17, 0.04);
    st(-0.25, 0.3, 0.045);
    o.add(mesh(new THREE.BoxGeometry(0.66, 0.03, 0.1), k, 0, 0.012, 0), mesh(new THREE.BoxGeometry(0.62, 0.012, 0.11), v, 0, 0.012, 0));
    const z = rz - 0.12;
    o.position.set(0, top(0, z) + 0.01, z);
    G.add(o);
    G.userData.tick = t => { const a = 0.82 + 0.18 * Math.sin(t * 1.4); v.color.set('#8f6bff').multiplyScalar(1.7 * a); };
  },
  glarus(G, { top, D }) {
    const w = mat('#fff4dc', { roughness: 0.25 }), r = mat('#ff4b2e', { roughness: 0.25 }), b = mat('#12a5b8', { roughness: 0.25 }), out = k => s => { s.moveTo(0, 0.95 * k); s.bezierCurveTo(0.17 * k, 0.6 * k, 0.24 * k, -0.35 * k, 0.12 * k, -0.85 * k); s.quadraticCurveTo(0, -0.93 * k, -0.12 * k, -0.85 * k); s.bezierCurveTo(-0.24 * k, -0.35 * k, -0.17 * k, 0.6 * k, 0, 0.95 * k); };
    const o = new THREE.Group();
    o.add(mesh(shape(out(1), 0.03, 0.012), w));
    const st = (x0, x1, m) => { const g = shape(s => { const y = u => [-0.8, -0.4, 0, 0.4, 0.62][u], h = [0.125, 0.187, 0.2, 0.165, 0.115]; for (let i = 0; i < 5; i++) s[i ? 'lineTo' : 'moveTo'](h[i] * x1, y(i)); for (let i = 4; i >= 0; i--) s.lineTo(h[i] * x0, y(i)); s.closePath(); }, 0.068, 0); o.add(mesh(g, m)); };
    st(-0.12, 0.12, r);
    st(0.42, 0.72, b);
    st(-0.72, -0.42, b);
    for (const s of [1, -1, 0]) { const f = mesh(shape(q => { q.moveTo(0, 0); q.quadraticCurveTo(0.02, 0.13, 0.1, 0.15); q.quadraticCurveTo(0.09, 0.05, 0.12, 0); q.closePath(); }, 0.01, 0.002), r, s * 0.09, s ? -0.66 : -0.74, 0.02); f.rotation.set(Math.PI / 2, 0, Math.PI / 2, 'ZXY'); f.rotation.set(0, Math.PI / 2, -Math.PI / 2); o.add(f); }
    // лежи косо отзад, върхът сочи напред и нагоре
    const z = D.tail + 0.62;
    o.rotation.set(-Math.PI / 2 + 0.36, 0, 0);
    o.rotation.x = Math.PI / 2 - 0.3;
    o.position.set(0.34, (top(0.34, z) || 0.8) + 0.27, z + 0.2);
    o.scale.setScalar(0.92);
    G.add(o);
    const k = mat('#c9ced6', { metalness: 0.9, roughness: 0.25 });
    for (const dz of [0.46, -0.06]) {
      const y = top(0.34, z + dz) ?? 0.7, h = (dz > 0 ? 0.33 : 0.17);
      for (const s of [1, -1]) G.add(mesh(new THREE.CylinderGeometry(0.016, 0.016, h, 10), k, 0.34 + s * 0.12, y + h / 2 - 0.03, z + dz));
      const b = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 10), k, 0.34, y + h - 0.03, z + dz);
      b.rotation.z = Math.PI / 2;
      G.add(b);
    }
  },
  trakia(G, { top, rz }) {
    const m = mat('#f5b81e', { metalness: 1, roughness: 0.16 }), v = mat('#7a0f3a', { roughness: 0.9, clearcoat: 0 }), o = new THREE.Group(), n = 96, R = 0.215, P = [], I = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * 6.2832, k = Math.pow(Math.abs(Math.cos((a * 7) / 2)), 1.3), h = 0.1 + 0.15 * k, e = 1 + 0.16 * k;
      for (const [r, y] of [[R, 0], [R * e, h], [R * e - 0.014, h], [R - 0.014, 0]]) P.push(Math.cos(a) * r, y, Math.sin(a) * r);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + ((j + 1) % 4); I.push(a, b, a + 4, b, b + 4, a + 4); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    const gg = g.toNonIndexed();
    gg.computeVertexNormals();
    m.side = 2;
    o.add(mesh(gg, m), mesh(new THREE.TorusGeometry(R, 0.018, 10, 60), m), mesh(new THREE.SphereGeometry(0.185, 28, 14, 0, 7, 0, 1.57), v, 0, 0.02, 0));
    o.children[1].rotation.x = Math.PI / 2;
    const J = ['#e8203a', '#2c8cff', '#1fc46a'];
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.2832; o.add(mesh(new THREE.SphereGeometry(0.026, 14, 10), m, Math.cos(a) * R * 1.16, 0.262, Math.sin(a) * R * 1.16)); const j = mesh(new THREE.OctahedronGeometry(0.03), mat(J[i % 3], { roughness: 0.05, emissive: J[i % 3], emissiveIntensity: 0.35 }), Math.cos(a) * R * 1.04, 0.07, Math.sin(a) * R * 1.04); j.scale.y = 1.25; o.add(j); }
    o.position.set(0, top(0, rz) + 0.015, rz);
    o.rotation.set(0.05, 0.2, 0.1);
    o.scale.setScalar(1.12);
    G.add(o);
  },
  sokol(G, { top, rz }) {
    const m = mat('#e8f6ff', { roughness: 0.12, transparent: true, opacity: 0.55, side: 2, clearcoat: 1, emissive: '#9fd6ff', emissiveIntensity: 0.12 }), k = mat('#17120a', { roughness: 0.4 }), W = [];
    const wing = (L, H) => shape(s => { s.moveTo(0, 0); s.bezierCurveTo(0.1 * L, 0.5 * H, 0.7 * L, 0.75 * H, L, 0.35 * H); s.bezierCurveTo(1.06 * L, 0.1 * H, 0.85 * L, -0.3 * H, 0.45 * L, -0.28 * H); s.bezierCurveTo(0.2 * L, -0.26 * H, 0.05 * L, -0.1 * H, 0, 0); }, 0.004, 0);
    for (const s of [1, -1]) for (const [L, H, dz, up] of [[0.72, 0.3, 0, 0.5], [0.5, 0.22, -0.16, 0.28]]) {
      const o = new THREE.Group(), w = mesh(wing(L, H), m), z = rz - 0.32 + dz, x = 0.2;
      o.add(w);
      for (const q of [0.3, 0, -0.16]) { const c = new THREE.CatmullRomCurve3([[0, 0, 0], [L * 0.45, q * H * 1.5 + 0.02, 0], [L * 0.92, q * H * 0.9 + 0.06, 0]].map(p => new THREE.Vector3(...p))); o.add(mesh(new THREE.TubeGeometry(c, 16, 0.005, 5), k)); }
      o.position.set(s * x, top(s * x, z) + 0.01, z);
      o.rotation.set(-1.25, s * 0.6, s * up, 'YZX');
      o.scale.set(s * 1.35, 1.35, 1);
      G.add(o);
      W.push([o, s, up]);
    }
    for (const s of [1, -1]) { const g = horn(s, [[0, 0, 0], [0.05, 0.15, 0.03], [0.13, 0.25, 0.13], [0.19, 0.27, 0.26]], 0.017, 0), z = rz + 0.2; G.add(mesh(g, k, s * 0.14, top(s * 0.14, z) - 0.01, z)); G.add(mesh(new THREE.SphereGeometry(0.032, 16, 12), k, s * 0.33, top(s * 0.14, z) + 0.26, z + 0.26)); }
    G.userData.tick = t => W.forEach(([o, s, up]) => (o.rotation.z = s * (up + 0.13 * Math.sin(t * 9))));
  },
  zmey(G, { top, rz, D }) {
    const h = mat('#e9dcc0', { roughness: 0.42, side: 2 }), dk = mat('#c8541a', { emissive: '#ff5a10', emissiveIntensity: 0.35 });
    for (const s of [1, -1]) { const z = rz + 0.18, X = 0.33 * s; G.add(mesh(horn(s, [[0, 0, 0], [0.1, 0.13, -0.08], [0.17, 0.22, -0.27], [0.15, 0.36, -0.44]], 0.062), h, X, top(X, z) - 0.02, z)); }
    for (let i = 0; i < 7; i++) { const z = rz - 0.05 - i * 0.17, y = top(0, z); if (y == null || z < D.tail + 0.15) continue; const k = 0.17 * (1 - Math.abs(i - 2.5) * 0.085), x = mesh(new THREE.ConeGeometry((0.075 * k) / 0.17, k, 4), dk, 0, y + k * 0.36, z); x.scale.x = 0.28; x.rotation.x = -0.55; G.add(x); }
    G.userData.tick = t => (dk.emissiveIntensity = 0.45 + 0.3 * Math.sin(t * 2.1));
  },
  hala(G, { top, rz, D }) {
    const o = new THREE.Group(), R = [], z = Math.max(D.tail + 0.55, rz - 1.15), y = top(0, z) ?? 0.8;
    for (let i = 0; i < 13; i++) {
      const u = i / 12, r = 0.045 + 0.25 * Math.pow(u, 1.35), m = mat(i % 3 ? '#b9b0dc' : '#efeaff', { roughness: 0.7, transparent: true, opacity: 0.78 - u * 0.2, clearcoat: 0, side: 2 }), g = mesh(new THREE.TorusGeometry(r, 0.022 + 0.012 * u, 8, 40, 5.1), m);
      g.rotation.set(Math.PI / 2 + 0.12 * Math.sin(i), 0, i * 1.3, 'XYZ');
      g.position.y = 0.02 + u * 0.56;
      o.add(g);
      R.push([g, i, u]);
    }
    o.position.set(0, y, z);
    G.add(o);
    G.userData.tick = t => R.forEach(([g, i, u]) => { g.rotation.z = i * 1.3 - t * (7 - u * 3); g.position.x = Math.sin(t * 1.7 + u * 3.4) * 0.09 * u; g.position.z = Math.cos(t * 1.3 + u * 2.6) * 0.07 * u; });
  },
  musala(G, { top, rz, D }) {
    const w = mat('#eef3f7', { roughness: 0.25 }), r = mat('#ff4a2a', { roughness: 0.3 }), k = mat('#23262d', { metalness: 0.7, roughness: 0.35 }), F = [];
    const fl = (c, a) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.8), transparent: true, opacity: a, toneMapped: false, depthWrite: false });
    for (const s of [1, -1]) {
      const o = new THREE.Group(), z = D.tail + 0.72, y = top(s * 0.5, z) ?? 0.8, up = g => { g.rotateX(Math.PI / 2); return g; };
      o.add(mesh(up(new THREE.CylinderGeometry(0.095, 0.105, 0.62, 28)), w), mesh(up(lathe([[0.095, 0], [0.085, 0.07], [0.055, 0.15], [0, 0.21]], 28)), r, 0, 0, 0.31), mesh(up(new THREE.CylinderGeometry(0.107, 0.107, 0.05, 28)), r, 0, 0, 0.1), mesh(up(new THREE.CylinderGeometry(0.07, 0.115, 0.1, 28, 1, true)), Object.assign(k, { side: 2 }), 0, 0, -0.35));
      for (let i = 0; i < 3; i++) { const f = mesh(shape(q => { q.moveTo(0, 0); q.lineTo(0.13, -0.14); q.lineTo(0.13, -0.24); q.lineTo(0, -0.18); q.closePath(); }, 0.014, 0.003), r), p = new THREE.Group(); f.rotation.x = Math.PI / 2; f.position.x = 0.095; p.add(f); p.rotation.z = (s > 0 ? 0 : Math.PI) + (i - 1) * 1.5; p.position.z = -0.12; o.add(p); }
      for (const [c, a, L, R] of [['#2f8dff', 0.55, 0.55, 0.085], ['#d6f4ff', 0.9, 0.32, 0.05]]) { const f = mesh(new THREE.ConeGeometry(R, L, 20, 1, true).translate(0, L / 2, 0).rotateX(-Math.PI / 2), fl(c, a), 0, 0, -0.37); o.add(f); F.push([f, L]); }
      o.position.set(s * 0.5, y + 0.13, z);
      G.add(o);
      G.add(mesh(new THREE.BoxGeometry(0.05, 0.12, 0.3), k, s * 0.5, y + 0.02, z));
    }
    G.userData.tick = t => F.forEach(([f], i) => f.scale.set(1, 1, 0.85 + 0.2 * Math.sin(t * 13 + i * 2) + 0.1 * Math.sin(t * 31 + i)));
  },
  overkill(G, { top, rz }) {
    const m = mat('#dffcf6', { roughness: 0.55, transparent: true, opacity: 0.86, emissive: '#3fe8cc', emissiveIntensity: 0.4, side: 2, clearcoat: 0.2 }), k = mat('#07151a', { roughness: 0.2 }), o = new THREE.Group();
    const g = lathe([[0, 0.4], [0.07, 0.392], [0.12, 0.36], [0.15, 0.3], [0.158, 0.22], [0.165, 0.12], [0.18, 0.04], [0.19, 0.0]], 56), p = g.attributes.position, B = p.array.slice();
    o.add(mesh(g, m));
    for (const s of [1, -1]) { const e = mesh(new THREE.SphereGeometry(0.03, 16, 12), k, s * 0.055, 0.285, 0.137); e.scale.set(0.85, 1.35, 0.5); o.add(e); const a = mesh(new THREE.SphereGeometry(0.045, 16, 12), m, s * 0.17, 0.2, 0.05); a.scale.set(1.25, 0.8, 0.8); a.rotation.z = -s * 0.5; o.add(a); }
    const mo = mesh(new THREE.SphereGeometry(0.026, 14, 10), k, 0, 0.215, 0.148);
    mo.scale.set(1, 1.2, 0.5);
    o.add(mo);
    const y = top(0, rz);
    o.scale.setScalar(1.15);
    G.add(o);
    G.userData.tick = t => {
      for (let i = 0; i < p.count; i++) { const x = B[i * 3], q = B[i * 3 + 1], z = B[i * 3 + 2], a = Math.atan2(z, x), d = Math.max(0, 1 - q / 0.2); p.setXYZ(i, x * (1 + 0.1 * d * Math.sin(a * 6 + t * 3)), q + 0.03 * d * Math.sin(a * 6 + t * 3 + 1), z * (1 + 0.1 * d * Math.sin(a * 6 + t * 3)) - d * 0.05); }
      p.needsUpdate = true;
      g.computeVertexNormals();
      o.position.set(0, y + 0.06 + 0.035 * Math.sin(t * 1.9), rz - 0.1);
      o.rotation.y = 0.25 * Math.sin(t * 0.9);
    };
  },
};
export function accessory(K, id = K.car.id) {
  const B = K.body, G = new THREE.Group(), D = K.dim, R = new THREE.Raycaster(), M = B.children.filter(c => c.isMesh);
  B.updateMatrixWorld(true);
  const hit = (x, z) => { R.set(B.localToWorld(new THREE.Vector3(x, 4, z)), new THREE.Vector3(0, -1, 0)); const h = R.intersectObjects(M, false)[0]; return h ? B.worldToLocal(h.point.clone()).y : null; };
  let best = 0, rz = 0;
  for (let z = -1; z < 0.8; z += 0.05) { const y = hit(0, z); if (y > best + 0.004) { best = y; rz = z; } }
  BUILD[id](G, { top: hit, rz, D });
  G.userData.tick?.(0);
  return G;
}
