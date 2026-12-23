// Параметрична каросерия
#pragma once
#include "kernel.hpp"
#include "sharp.hpp"
struct Spec{
 string id;double wb=2640,rf=334,rr=351,wf=270,wr=325,yof=962,yor=985;double archF=366,archR=384;double gc=100;
 Spl hood,hc,hsw,fz,fy,rin,rout,vk,sh; // горна повърхнина
 Spl wk,zc,su,qu,A,D,ck,tuck; // страна
 double flF=16,flR=20,flS=70;
 Spl nose,tail;double nl1=0.45,nl0=0.06,nz=450,nk=70,tl1=0.10,tl0=0.25,tz=780,tk=45; // нос/опашка
 Spl roof,rc,pc,gw;double gz=870,gt=0.52,gq=0.00055,rk=110;Spl ug; double bub=0,bubx=1720,buby=-370,twin=0;bool gsat=false;
 // остра каросерия: долна част, кабина, профил на носа и опашката по височина, устна на калниците
 std::shared_ptr<Sect> lo,up;double cx0=0,cx1=0;Tab np,tp;double lip=0,lipw=26,archk=0;
};
struct Body{Spec S;
 double archD(double x,double z,int a)const{double u=a?x-S.wb:x,v=z-(a?S.rr:S.rf),R=a?S.archR:S.archF;double d=hypot(u,v)-R;if(S.archk>0){d=max(d,v-R*S.archk);d=max(d,(fabs(u)*0.62+v*0.785)-R*(S.archk+0.035));}return d;}
 double top(double x,double ay)const{if(S.lo)return S.lo->top(x,ay);double xs=x+S.hsw(x)*ay*ay;double h=S.hood(xs)-S.hc(x)*ay*ay;double d=ay-S.fy(x);double t=sstep5(-120,120,d);double k=mixd(0.5/S.rin(x),0.5/S.rout(x),t);double f=S.fz(x)-d*d*k;return smax(h,f,S.vk(x));}
 double side(double x,double z)const{if(S.lo){double w=S.lo->side(x,z);if(S.lip>0&&z<S.rr+S.archR+60)w+=S.lip*(1-sstep(S.lipw-14,S.lipw+18,min(archD(x,z,0),archD(x,z,1))));return w;}double wk=S.wk(x),u=z-S.zc(x),su=S.su(x);double up=u>0?wk-su*u-S.qu(x)*u*u:wk-su*u;double A=S.A(x),D=S.D(x);double lo;if(u>0)lo=wk+A*M_PI/D*u;else{double t=min(-u/D,1.35);lo=wk-A*sin(M_PI*min(t,1.0))-S.tuck(x)*t*t*t;}
  double w=smin(up,lo,S.ck(x));
  double r1=hypot(x,z-S.rf)-S.archF,r2=hypot(x-S.wb,z-S.rr)-S.archR;double s=S.flS;if(r1<4*s)w+=S.flF*(r1<0?1:exp(-r1*r1/(s*s)));if(r2<4*s)w+=S.flR*(r2<0?1:exp(-r2*r2/(s*s)));return w;}
 double noseX(double ay,double z)const{if(S.lo)return S.nose(ay)+S.np(z);double u=z-S.nz;return S.nose(ay)+(u>0?S.nl1*u*u/(u+60):-S.nl0*u);}
 double tailX(double ay,double z)const{if(S.lo)return S.tail(ay)-S.tp(z);double u=z-S.tz;return S.tail(ay)-(u>0?S.tl1*u:-S.tl0*u);}
 double lower(double x,double y,double z)const{double ay=fabs(y);if(S.lo){double f=S.lo->sec(x,ay,z);if(S.lip>0&&ay>S.yof-S.wf-40){double r=min(archD(x,z,0),archD(x,z,1));f-=S.lip*(1-sstep(S.lipw-14,S.lipw+18,r));}auto sl=[](const auto&F,double t){return (F(t+3)-F(t-3))/6;};if(x<500)f=rmax(f,(noseX(ay,z)-x)/sqrt(1+sq(sl(S.nose,ay))+sq(sl(S.np,z))),S.nk);if(x>S.wb-200)f=rmax(f,(x-tailX(ay,z))/sqrt(1+sq(sl(S.tail,ay))+sq(sl(S.tp,z))),S.tk);return f;}double f=smax(z-top(x,ay),ay-side(x,z),S.sh(x));f=smax(f,noseX(ay,z)-x,S.nk);f=smax(f,x-tailX(ay,z),S.tk);return f;}
 double roofZ(double x,double y)const{double xs=x-S.pc(x)*y*y;if(S.up)return S.up->top(xs,fabs(y));double t=S.roof(xs)-S.rc(x)*y*y;if(S.bub>0){double q=sq((x-S.bubx)/(x<S.bubx?430:760))+sq((y-S.buby)/250);if(q<1)t+=S.bub*sq(1-q)*(1+0.0*q);}if(S.twin>0)t-=S.twin*exp(-sq(y/175))*sstep(1250,1700,x);return t;}
 double glassW(double x,double z)const{if(S.up)return S.up->side(x,z);double u=z-S.gz;if(S.gsat&&u<0)return S.gw(x)+S.gt*55*(1-exp(u/55));return S.gw(x)-u*S.gt-(u>0?S.gq*u*u:0);}
 double cabin(double x,double y,double z)const{if(S.up)return S.up->sec(x-S.pc(x)*y*y,fabs(y),z);return smax((z-roofZ(x,y))*0.94,(fabs(y)-glassW(x,z))*0.87,S.rk);}
 double hull(double x,double y,double z)const{double a=lower(x,y,z);if(S.lo){if(x<S.cx0-120||x>S.cx1+60||z<S.gz-240)return a;return smin(a,cabin(x,y,z),S.ug(x));}if(x<S.roof.x[0]-90||z<min(S.gz-230,S.roof.y[0]-170))return a;double b=cabin(x,y,z);return smin(a,b,S.ug(x));}
};
