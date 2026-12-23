// Параметрична каросерия
#pragma once
#include "kernel.hpp"
struct Spec{
 string id;double wb=2640,rf=334,rr=351,wf=270,wr=325,yof=962,yor=985;double archF=366,archR=384;double gc=100;
 Spl hood,hc,hsw,fz,fy,rin,rout,vk,sh; // горна повърхнина
 Spl wk,zc,su,qu,A,D,ck,tuck; // страна
 double flF=16,flR=20,flS=70;
 Spl nose,tail;double nl1=0.45,nl0=0.06,nz=450,nk=70,tl1=0.10,tl0=0.25,tz=780,tk=45; // нос/опашка
 Spl roof,rc,pc,gw;double gz=870,gt=0.52,gq=0.00055,rk=110;Spl ug; double bub=0,bubx=1720,buby=-370,twin=0;bool gsat=false;
};
struct Body{Spec S;
 double top(double x,double ay)const{double xs=x+S.hsw(x)*ay*ay;double h=S.hood(xs)-S.hc(x)*ay*ay;double d=ay-S.fy(x);double t=sstep5(-120,120,d);double k=mixd(0.5/S.rin(x),0.5/S.rout(x),t);double f=S.fz(x)-d*d*k;return smax(h,f,S.vk(x));}
 double side(double x,double z)const{double wk=S.wk(x),u=z-S.zc(x),su=S.su(x);double up=u>0?wk-su*u-S.qu(x)*u*u:wk-su*u;double A=S.A(x),D=S.D(x);double lo;if(u>0)lo=wk+A*M_PI/D*u;else{double t=min(-u/D,1.35);lo=wk-A*sin(M_PI*min(t,1.0))-S.tuck(x)*t*t*t;}
  double w=smin(up,lo,S.ck(x));
  double r1=hypot(x,z-S.rf)-S.archF,r2=hypot(x-S.wb,z-S.rr)-S.archR;double s=S.flS;if(r1<4*s)w+=S.flF*(r1<0?1:exp(-r1*r1/(s*s)));if(r2<4*s)w+=S.flR*(r2<0?1:exp(-r2*r2/(s*s)));return w;}
 double noseX(double ay,double z)const{double u=z-S.nz;return S.nose(ay)+(u>0?S.nl1*u*u/(u+60):-S.nl0*u);}
 double tailX(double ay,double z)const{double u=z-S.tz;return S.tail(ay)-(u>0?S.tl1*u:-S.tl0*u);}
 double lower(double x,double y,double z)const{double ay=fabs(y);double f=smax(z-top(x,ay),ay-side(x,z),S.sh(x));f=smax(f,noseX(ay,z)-x,S.nk);f=smax(f,x-tailX(ay,z),S.tk);return f;}
 double roofZ(double x,double y)const{double xs=x-S.pc(x)*y*y;double t=S.roof(xs)-S.rc(x)*y*y;if(S.bub>0){double q=sq((x-S.bubx)/(x<S.bubx?430:760))+sq((y-S.buby)/250);if(q<1)t+=S.bub*sq(1-q)*(1+0.0*q);}if(S.twin>0)t-=S.twin*exp(-sq(y/175))*sstep(1250,1700,x);return t;}
 double glassW(double x,double z)const{double u=z-S.gz;if(S.gsat&&u<0)return S.gw(x)+S.gt*55*(1-exp(u/55));return S.gw(x)-u*S.gt-(u>0?S.gq*u*u:0);}
 double cabin(double x,double y,double z)const{return smax((z-roofZ(x,y))*0.94,(fabs(y)-glassW(x,z))*0.87,S.rk);}
 double hull(double x,double y,double z)const{double a=lower(x,y,z);if(x<S.roof.x[0]-90||z<min(S.gz-230,S.roof.y[0]-170))return a;double b=cabin(x,y,z);return smin(a,b,S.ug(x));}
};
