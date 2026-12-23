// Бърз софтуерен преглед за оценка на формата
#pragma once
#include "kernel.hpp"
struct Mat{float r,g,b;float metal,rough,coat;float emis;float alpha;};
struct Obj{const Mesh*m;Mat mat;};
struct Cam{V3 eye,tgt;double fov;};
static inline V3 envC(V3 d,double rough){ // небе при изгрев + софтбоксове
 double e=d.z;double s=0.03+rough*0.9;
 V3 zen(0.10,0.13,0.20),hor(0.62,0.52,0.50),gr(0.045,0.045,0.055);
 double t=clampd(e,0,1);V3 sky=hor*(1-pow(t,0.45))+zen*pow(t,0.45);
 double az=atan2(d.y,d.x);double sun=exp(-sq((az-2.3)/0.7))*exp(-sq((e-0.12)/0.28));sky=sky+V3(1.6,1.05,0.7)*sun;
 // дълга мека лента горе
 double bx=d.x/max(e,0.05),by=d.y/max(e,0.05);double w=max(0.05,s);double band=(1-sstep(0.32,0.32+w,fabs(by+0.15)))*(1-sstep(1.8,1.8+w,fabs(bx)))*sstep(0.1,0.4,e);sky=sky+V3(2.1,2.05,2.0)*band;
 double band2=(1-sstep(0.13,0.13+w,fabs(by-1.35)))*(1-sstep(2.6,2.6+w,fabs(bx)))*sstep(0.05,0.3,e);sky=sky+V3(1.1,1.15,1.25)*band2;
 double ridge=0.055+0.03*sin(az*3+1)+0.02*sin(az*7);double g=sstep(-s*0.5,s*0.5,e);double rd=sstep(ridge-s*0.4,ridge+s*0.4,e);
 V3 mt(0.22,0.22,0.27);V3 up=mt*(1-rd)+sky*rd;return gr*(1-g)+up*g;}
static inline V3 irr(V3 n){double t=0.5+0.5*n.z;V3 a(0.05,0.05,0.06),b(0.42,0.43,0.50);V3 c=a*(1-t)+b*t;V3 L=V3(-0.65,0.62,0.42).norm();double nl=max(0.0,n.dot(L));return c+V3(0.85,0.68,0.55)*nl;}
inline void render(const vector<Obj>&os,Cam c,int W,int H,const string&out,int SS=2,int mode=0){
 int w=W*SS,h=H*SS;V3 fw=(c.tgt-c.eye).norm(),rt=fw.cross(V3(0,0,1)).norm(),up=rt.cross(fw);double f=0.5*h/tan(c.fov*M_PI/360);
 vector<float>zb((size_t)w*h,1e30f);vector<int>mt((size_t)w*h,-1);vector<float>nb((size_t)w*h*3);vector<V3>acc((size_t)w*h);vector<float>tr((size_t)w*h,1.f);
 auto raster=[&](bool glass){for(size_t oi=0;oi<os.size();oi++){auto&o=os[oi];if((o.mat.alpha<1)!=glass)continue;const Mesh&m=*o.m;size_t nv=m.p.size();vector<float>sx(nv),sy(nv),sz(nv);
  #pragma omp parallel for
  for(size_t i=0;i<nv;i++){V3 q=m.p[i]-c.eye;double z=q.dot(fw);sz[i]=z;sx[i]=w*0.5+f*q.dot(rt)/z;sy[i]=h*0.5-f*q.dot(up)/z;}
  int NT=2;
  #pragma omp parallel num_threads(NT)
  {int id=omp_get_thread_num();int y0=h*id/NT,y1=h*(id+1)/NT;for(size_t t=0;t+2<m.idx.size();t+=3){uint32_t a=m.idx[t],b=m.idx[t+1],d=m.idx[t+2];if(sz[a]<10||sz[b]<10||sz[d]<10)continue;
   float ax=sx[a],ay=sy[a],bx=sx[b],by=sy[b],dx=sx[d],dy=sy[d];float ar=(bx-ax)*(dy-ay)-(by-ay)*(dx-ax);if(fabs(ar)<1e-9)continue;
   int mny=max(y0,(int)floor(min(ay,min(by,dy)))),mxy=min(y1-1,(int)ceil(max(ay,max(by,dy)))),mnx=max(0,(int)floor(min(ax,min(bx,dx)))),mxx=min(w-1,(int)ceil(max(ax,max(bx,dx))));
   for(int y=mny;y<=mxy;y++)for(int x=mnx;x<=mxx;x++){float px=x+0.5f,py=y+0.5f;float w0=((bx-px)*(dy-py)-(by-py)*(dx-px))/ar,w1=((dx-px)*(ay-py)-(dy-py)*(ax-px))/ar,w2=1-w0-w1;if(w0<0||w1<0||w2<0)continue;
    float iz=w0/sz[a]+w1/sz[b]+w2/sz[d];float z=1/iz;size_t q=(size_t)y*w+x;if(z>=zb[q])continue;
    float k0=w0/sz[a]*z,k1=w1/sz[b]*z,k2=w2/sz[d]*z;zb[q]=z;mt[q]=oi;for(int e=0;e<3;e++){auto g=[&](uint32_t v){return e==0?m.n[v].x:e==1?m.n[v].y:m.n[v].z;};nb[q*3+e]=k0*g(a)+k1*g(b)+k2*g(d);}}}}
 }};
 auto shade=[&](bool glass){
  #pragma omp parallel for schedule(dynamic,8)
  for(int y=0;y<h;y++)for(int x=0;x<w;x++){size_t q=(size_t)y*w+x;V3 rd=(fw+rt*((x+0.5-w*0.5)/f)+up*((h*0.5-y-0.5)/f)).norm();
   int o=mt[q];if(o<0||(os[o].mat.alpha<1)!=glass){if(!glass){ // земя / небе
     if(rd.z<-0.001){double t=-c.eye.z/rd.z;V3 p=c.eye+rd*t;double ex=max(0.0,fabs(p.x-1300)-1700)/330,ey=max(0.0,fabs(p.y)-760)/260;double sh=1-0.82*exp(-(ex*ex+ey*ey));double fd=exp(-p.len()/14000);V3 g(0.115,0.11,0.12);acc[q]=(g*sh)*fd+V3(0.36,0.31,0.31)*(1-fd);}
     else acc[q]=envC(rd,0.25)*0.62;} continue;}
   const Mat&M=os[o].mat;V3 n=V3(nb[q*3],nb[q*3+1],nb[q*3+2]).norm();if(n.dot(rd)>0)n=-n;double nv=clampd(-n.dot(rd),0,1);V3 r=rd-n*(2*n.dot(rd));
   if(mode==1){double s=sin(atan2(r.z,hypot(r.x,r.y))*34);double v=s>0?0.95:0.05;acc[q]=V3(v,v,v);continue;}
   if(mode==2){acc[q]=n*0.5+V3(0.5,0.5,0.5);continue;}
   // SSAO
   double ao=0;int cnt=0;double z0=zb[q];double rad=f*110/z0;uint32_t sd=(x*73856093u)^(y*19349663u);for(int i=0;i<12;i++){sd=sd*1664525u+1013904223u;double an=(i+((sd>>8)&255)/255.0)*2.399963;double rr=rad*(i+1)/12.0;int xx=x+cos(an)*rr,yy=y+sin(an)*rr;if(xx<0||yy<0||xx>=w||yy>=h)continue;cnt++;size_t qq=(size_t)yy*w+xx;if(mt[qq]<0)continue;double dz=z0-zb[qq];if(dz>4&&dz<420)ao+=1-dz/420;}
   ao=1-0.85*ao/max(cnt,1);
   V3 alb(M.r,M.g,M.b);double F=0.04+0.96*pow(1-nv,5);V3 ir=irr(n);V3 dif(alb.x*ir.x,alb.y*ir.y,alb.z*ir.z);V3 sb=envC(r,M.rough);V3 ms(alb.x*sb.x,alb.y*sb.y,alb.z*sb.z);
   V3 col=dif*((1-M.metal)*ao)+ms*(M.metal*(0.3+0.7*ao));if(M.coat>0)col=col*(1-F*M.coat)+envC(r,0.0)*(F*M.coat*(0.35+0.65*ao));else col=col+envC(r,M.rough)*(F*(1-M.rough)*ao);
   col=col+alb*M.emis;if(glass){double a=clampd(M.alpha+F*0.8,0,1);acc[q]=acc[q]*(1-a)+(alb*0.4*ir.y+envC(r,0)*F*1.4)*1.0;}else acc[q]=col;}
 };
 raster(false);shade(false);bool hasG=false;for(auto&o:os)if(o.mat.alpha<1)hasG=true;if(hasG){raster(true);shade(true);}
 FILE*fp=fopen(out.c_str(),"wb");fprintf(fp,"P6\n%d %d\n255\n",W,H);vector<uint8_t>row(W*3);auto tm=[](double v){v=max(0.0,v)*1.05;v=(v*(2.51*v+0.03))/(v*(2.43*v+0.59)+0.14);return pow(clampd(v,0,1),1/2.2);};
 for(int y=0;y<H;y++){for(int x=0;x<W;x++){double c[3]={0,0,0};for(int a=0;a<SS;a++)for(int b=0;b<SS;b++){V3&v=acc[(size_t)(y*SS+a)*w+x*SS+b];c[0]+=tm(v.x);c[1]+=tm(v.y);c[2]+=tm(v.z);}for(int e=0;e<3;e++)row[x*3+e]=(uint8_t)(255*c[e]/(SS*SS)+0.5);}fwrite(row.data(),1,W*3,fp);}fclose(fp);}
inline Cam camPreset(const string&n){V3 t(1280,0,560);
 if(n=="f34")return{V3(-3900,2900,1150),V3(1180,40,520),30};if(n=="r34")return{V3(6200,3100,1650),V3(1450,60,560),31};if(n=="side")return{V3(1290,9500,820),V3(1290,0,560),29};
 if(n=="front")return{V3(-7600,0,800),V3(1200,0,560),19};if(n=="rear")return{V3(10200,0,950),V3(1400,0,600),19};if(n=="top")return{V3(1290,-20,9800),V3(1290,0,0),29};
 if(n=="hi")return{V3(-3300,3300,2900),V3(1150,0,450),32};if(n=="low")return{V3(-3300,1500,520),V3(1000,0,520),34};if(n=="rhi")return{V3(5600,2600,2900),V3(1700,0,600),32};
 if(n=="hf")return{V3(-3500,2350,760),V3(760,110,470),33};if(n=="hr")return{V3(6300,2500,1150),V3(2050,130,540),33};if(n=="hs")return{V3(1300,5600,760),V3(1330,0,540),46};if(n=="ht")return{V3(-1900,2100,3300),V3(1150,0,300),46};if(n=="hn")return{V3(-3900,500,640),V3(0,60,440),28};if(n=="hood")return{V3(100,-20,4200),V3(100,0,0),22};if(n=="ap")return{V3(-700,2500,1500),V3(1050,520,900),20};if(n=="ap2")return{V3(1500,3400,1700),V3(1350,520,900),22};if(n=="rf")return{V3(4300,3600,1300),V3(2650,900,760),18};if(n=="nose")return{V3(-2700,1500,900),V3(-300,350,480),34};if(n=="flank")return{V3(1700,4200,900),V3(1500,0,520),42};if(n=="fw")return{V3(-900,3000,560),V3(60,800,420),30};if(n=="cab")return{V3(2450,-900,1250),V3(1300,-250,680),50};if(n=="cab2")return{V3(1250,1900,1150),V3(1500,-250,600),46};if(n=="bay")return{V3(-700,900,1900),V3(300,0,520),40};if(n=="drv")return{V3(1930,-372,985),V3(900,-300,800),68};if(n=="tail")return{V3(5400,1500,1050),V3(3200,250,650),34};
 return{V3(-4200,3300,1300),t,30};}
