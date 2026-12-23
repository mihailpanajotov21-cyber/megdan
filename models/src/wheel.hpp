#pragma once
#include "lib2.hpp"
struct WMesh{string name,mat;Mesh m;bool fixed;}; // fixed: не се върти (апарат)
struct WheelSpec{double R=342,W=270,rim=250;int style=0,N=11;double tw=0.44,dish=58,disc=192;bool rear=false;double q=1;const SdfImg*cal=nullptr;double calA=0.0;bool grooves=true;int det=2;};
// лист от триъгълници по 2D област с точен контур
inline Mesh patch2D(std::function<double(double,double)> reg,double u0,double u1,double v0,double v1,double h,std::function<V3(double,double)> pos,std::function<V3(V3)> nor){
 int nu=ceil((u1-u0)/h),nv=ceil((v1-v0)/h);vector<double>g((nu+1)*(nv+1));
 #pragma omp parallel for
 for(int j=0;j<=nv;j++)for(int i=0;i<=nu;i++)g[j*(nu+1)+i]=reg(u0+i*h,v0+j*h);
 Mesh m;std::map<std::pair<int,int>,uint32_t>em;vector<int>vm((nu+1)*(nv+1),-1);vector<P2>uv;
 auto vtx=[&](int k){if(vm[k]<0){vm[k]=uv.size();uv.push_back({u0+(k%(nu+1))*h,v0+(k/(nu+1))*h});}return (uint32_t)vm[k];};
 auto edge=[&](int a,int b){if(a>b)std::swap(a,b);auto it=em.find({a,b});if(it!=em.end())return it->second;P2 A{u0+(a%(nu+1))*h,v0+(a/(nu+1))*h},B{u0+(b%(nu+1))*h,v0+(b/(nu+1))*h};double fa=g[a];double lo=0,hi=1;for(int i=0;i<22;i++){double t=(lo+hi)/2;double f=reg(mixd(A.x,B.x,t),mixd(A.y,B.y,t));if((f<0)==(fa<0))lo=t;else hi=t;}uint32_t id=uv.size();uv.push_back({mixd(A.x,B.x,lo),mixd(A.y,B.y,lo)});em[{a,b}]=id;return id;};
 for(int j=0;j<nv;j++)for(int i=0;i<nu;i++){int c[4]={j*(nu+1)+i,j*(nu+1)+i+1,(j+1)*(nu+1)+i+1,(j+1)*(nu+1)+i};vector<uint32_t>p;for(int k=0;k<4;k++){int a=c[k],b=c[(k+1)&3];bool ia=g[a]<0,ib=g[b]<0;if(ia)p.push_back(vtx(a));if(ia!=ib)p.push_back(edge(a,b));}for(size_t k=1;k+1<p.size();k++){m.idx.push_back(p[0]);m.idx.push_back(p[k]);m.idx.push_back(p[k+1]);}}
 m.p.resize(uv.size());m.n.resize(uv.size());
 #pragma omp parallel for schedule(dynamic,256)
 for(size_t i=0;i<uv.size();i++){m.p[i]=pos(uv[i].x,uv[i].y);m.n[i]=nor(m.p[i]);}
 for(size_t i=0;i+2<m.idx.size();i+=3){V3 a=m.p[m.idx[i]],b=m.p[m.idx[i+1]],d=m.p[m.idx[i+2]];if((b-a).cross(d-a).dot(m.n[m.idx[i]])<0)std::swap(m.idx[i+1],m.idx[i+2]);}
 return m;}
inline vector<WMesh> buildWheel(const WheelSpec&w){vector<WMesh>o;double R=w.R,hw=w.W/2,ri=w.rim;int sg=w.det>1?120:44;
 // гума
 {vector<P2>p;auto a=[&](double r,double y){p.push_back({r,y});};double sh=R-ri;
  a(ri-3,-hw+14);a(ri+4,-hw+9);a(ri+sh*0.18,-hw+3);a(ri+sh*0.40,-hw-1.5);a(ri+sh*0.60,-hw-0.5);a(ri+sh*0.62,-hw-0.2);a(ri+sh*0.78,-hw+4);a(R-10,-hw+13);a(R-3.5,-hw+22);a(R-0.8,-hw+34);
  if(w.grooves){for(double g:{-0.42,0.0,0.42}){double y=g*hw*1.05;a(R,y-5.5);a(R-1.2,y-4.6);a(R-7,y-3.4);a(R-7,y+3.4);a(R-1.2,y+4.6);a(R,y+5.5);}}
  a(R-0.8,hw-34);a(R-3.5,hw-22);a(R-10,hw-13);a(ri+sh*0.78,hw-4);a(ri+sh*0.62,hw+0.2);a(ri+sh*0.60,hw+0.5);a(ri+sh*0.40,hw+1.5);a(ri+sh*0.18,hw-3);a(ri+4,hw-9);a(ri-3,hw-14);
  o.push_back({"tyre","rubber",lathe(p,sg,V3()),false});
  Mesh s;int n=w.det>1?30:0;for(int i=0;i<n;i++)for(int k=-1;k<=1;k+=2){double a0=2*M_PI*(i+(k>0?0.5:0))/n;const int M=5;uint32_t b=s.p.size();for(int j=0;j<=M;j++){double t=(double)j/M;double y=k*mixd(hw*0.10,hw*0.95,t);double an=a0+0.16*t+0.05*sin(t*3);double rr=R+0.35-(fabs(y)>hw-34?pow((fabs(y)-hw+34)/21,2)*9*0.42:0);double hwid=(4.2-1.8*fabs(t-0.4))/R;for(int e=-1;e<=1;e+=2){double x=an+e*hwid;s.p.push_back(V3(rr*cos(x),y,rr*sin(x)));s.n.push_back(V3(cos(x),0,sin(x)));}}for(int j=0;j<M;j++){uint32_t a=b+j*2;uint32_t t[6]={a,a+1,a+2,a+1,a+3,a+2};for(int q=0;q<6;q+=3){V3 A=s.p[t[q]],B=s.p[t[q+1]],D=s.p[t[q+2]];if((B-A).cross(D-A).dot(s.n[t[q]])<0)std::swap(t[q+1],t[q+2]);s.idx.insert(s.idx.end(),t+q,t+q+3);}}}
  if(n)o.push_back({"tread","groove",s,false});}
 // джанта: барабан
 o.push_back({"barrel","rim",lathe({{ri+1,-hw+10},{ri+3,-hw+6},{ri,-hw+4},{ri-6,-hw+8},{ri-9,-hw+22},{ri-24,-hw+44},{ri-26,-10},{ri-22,hw-60},{ri-15,hw-34},{ri-12,hw-22}},sg,V3()),false});
 double lip=hw-7,rb=ri-13;auto face=[=](double r){double t=clampd((r-66)/(rb-66),0,1);return lip-14-w.dish*(1-pow(t,1.55));};
 F3 rim=[=](double x,double y,double z){double r=hypot(x,z),a=atan2(z,x);double ring=rmax(rmax(r-(ri+3),(ri-15)-r,3),fabs(y-(lip-14))-14,3.5);double fc=face(r);double t=clampd((r-60)/(rb-60),0,1);double f=1e9;double th=mixd(42,24,t);
  if(w.style==0||w.style==1||w.style==4||w.style==6){int N=w.N;double per=2*M_PI/N;double A=a-w.tw*pow(t,1.15);auto bl=[&](double off,double wd){double d=A-off;d-=per*round(d/per);double l=fabs(d)*r*(w.style==0?0.93:1.0);double u=y-fc;return max(max(l-wd/2,(l+u-(wd/2-5.5))*0.7071),max(u,-u-th));};
    if(w.style==0)f=bl(0,mixd(mixd(30,14.5,sstep(0,0.5,t)),23,sstep(0.5,1,t)));
    else if(w.style==1){f=bl(0,mixd(64,46,t));double g=A-per*round(A/per);double l=fabs(g)*r;f=max(f,-max(max(l-mixd(12,14,t),fabs(t-0.52)-0.34),fc-9-y));}
    else if(w.style==4){double sp=0.5*per*0.46*sstep(0.25,1,t);f=min(bl(sp,mixd(22,15,t)),bl(-sp,mixd(22,15,t)));f=min(f,bl(0,mixd(40,2,sstep(0,0.42,t))));}
    else {f=bl(0,mixd(20,12,t));}}
  else if(w.style==2){ // мрежа
    double per=2*M_PI/w.N;double g=1e9;for(int s=-1;s<=1;s+=2){double A=a+s*0.62*t;double d=A-per*round(A/per);g=min(g,fabs(d)*r*0.88-mixd(7.5,6,t));}double u=y-fc;f=max(g,max(u,-u-th*0.8));}
  else if(w.style==3){ // пълен диск с прорези
    double per=2*M_PI/w.N;double A=a-w.tw*t;double d=A-per*round(A/per);double u=y-(lip-10-8*(1-t));double hole=rmax(fabs(d)*r-mixd(4,11,t),max(ri*0.52-r,r-(ri-34)),4);f=max(max(u,-u-9),-hole);}
  else if(w.style==7){ // широки плоски перки с големи прозорци, спирачките се виждат
    double per=2*M_PI/w.N;double A=a-w.tw*t;double d=A-per*round(A/per);double u=y-(lip-12-w.dish*(1-t));double hw_=max(5.0,r*per*0.5-mixd(30,21,t));double hole=rmax(fabs(d)*r-hw_,max(ri*0.36-r,r-(ri-27)),9);f=max(max(u,-u-13),-hole);}
  else if(w.style>=8){ // джантите на новите коли
    double per=2*M_PI/w.N;double A=a-w.tw*pow(t,1.2);double d=A-per*round(A/per);double U=r*cos(d),Vv=r*sin(d),u=y-fc;double g=1e9;(void)U;
    if(w.style==8)g=fabs(fabs(Vv)-mixd(15,17,t))-mixd(7.5,6,t);                                   // двойни успоредни остриета
    else if(w.style==9)g=fabs(Vv)-mixd(27,5.5,pow(t,0.8));                                          // нокти
    else if(w.style==10){double cx=U-ri*0.735;g=-(hypot(cx,Vv)-ri*0.735*sin(per/2)*0.80);g=max(g,-(r-ri*0.40)*0+(-1e9));}   // кръг от звънчета
    else if(w.style==11)g=min(fabs(Vv)-mixd(13,6,t),fabs(r*sin(d-0.30*per*sstep(0.18,1.0,t)*1.0))-mixd(9,5,t)); // пера
    else if(w.style==12)g=max(fabs(Vv)-mixd(44,33,t),-max(fabs(Vv)-mixd(6,17,sstep(0.35,1,t)),0.34-t>0?(0.34-t)*200:-1e9)); // щит с прорез
    else if(w.style==13)g=fabs(Vv)-mixd(8.5,6,t);                                                   // вихър от тънки перки
    else {double q=fabs(d)/(per/2);double zz=r*per*0.5*fabs(q-(1-t))*0.72;g=zz-mixd(9,7,t);}        // върхове: триъгълници
    f=max(g,max(u,-u-th*(w.style==12?0.8:1)));}
  else if(w.style==5){ // стоманена с кръгли отвори
    double per=2*M_PI/w.N;double d=a-per*round(a/per);double u=y-(lip-46+30*sq(sin(M_PI*clampd(t*1.1,0,1))));double cx=r*cos(d)-(ri*0.70),cz=r*sin(d);f=max(max(u,-u-10),21-hypot(cx,cz));}
  double hub=rmax(r-72,max(y-(face(66)+3),face(66)-60-y),6);f=smin(f,hub,14);f=max(f,r-(ri-6));f=smin(f,ring,11);
  // гнезда за болтове
  double p5=2*M_PI/5;double d5=a-p5*round(a/p5);double bx=r*cos(d5)-50,bz=r*sin(d5);f=rmax(f,-max(hypot(bx,bz)-13.5,(face(66)-9)-y),1.6);f=rmax(f,-max(r-26,(face(66)-5)-y),1.6);return f;};
 bool nw=w.style>=8;double h=(w.det>1?2.0:nw?2.7:3.4)*w.q;Mesh r=polygonize(rim,{V3(-ri-5,-10,-ri-5),V3(ri+5,hw,ri+5)},h);r=simplifyMesh(r,w.det>1?0.26:nw?1.25:2.0,w.det>1?0.18:nw?0.09:0.06);o.push_back({"rim","rim",r,false});
 {Mesh n;for(int i=0;i<5;i++){double a=2*M_PI*i/5;Mesh b=lathe({{10.5,face(66)-10},{10.5,face(66)+6},{8.5,face(66)+9},{5.5,face(66)+9},{5.5,face(66)+3},{0,face(66)+3}},w.det>1?6:6,V3(50*cos(a),0,50*sin(a)));append(n,b);}o.push_back({"nuts","alu",n,false});
  o.push_back({"cap","carbon",lathe({{25,face(66)-6},{25,face(66)-2},{22,face(66)+0.5},{0,face(66)+1.5}},32,V3()),false});}
 // спирачен диск
 {double D=w.disc,yb=-6;Mesh d=lathe({{D*0.56,yb-16},{D-1.5,yb-16},{D,yb-14.5},{D,yb-6},{D-14,yb-6},{D-14,yb+6},{D,yb+6},{D,yb+14.5},{D-1.5,yb+16},{D*0.56,yb+16}},w.det>1?96:40,V3());o.push_back({"disc","disc",d,false});
  o.push_back({"hat","satin",lathe({{D*0.60,yb+17},{D*0.57,yb+17.5},{D*0.52,yb+24},{D*0.40,yb+30},{0,yb+31}},w.det>1?64:24,V3()),false});
  if(w.det>1){Mesh k;int nh=40;for(int i=0;i<nh;i++)for(int j=0;j<3;j++){double a=2*M_PI*(i+j*0.36)/nh,rr=D*(0.66+0.115*j);uint32_t b=k.p.size();V3 c(rr*cos(a),yb+16.25,rr*sin(a));k.p.push_back(c);k.n.push_back(V3(0,1,0));for(int e=0;e<8;e++){double t=2*M_PI*e/8;k.p.push_back(c+V3(3.6*cos(t),0,3.6*sin(t)));k.n.push_back(V3(0,1,0));}for(int e=0;e<8;e++){uint32_t t[3]={b,b+1+(uint32_t)((e+1)%8),b+1+(uint32_t)e};k.idx.insert(k.idx.end(),t,t+3);}}o.push_back({"discholes","black",k,false});}}
 // апарат
 {double D=w.disc,yb=-6;double cA=w.calA;double ha=w.rear?0.42:0.56;double ro=min(D+17,ri-29.0);F3 c=[=](double x,double y,double z){double r=hypot(x,z),a=atan2(z,x)-cA;while(a>M_PI)a-=2*M_PI;while(a<-M_PI)a+=2*M_PI;double Y=y-yb;double al=fabs(a)*r*0.98-ha*r;double b=rmax(rmax(max(r-ro,D*0.60-r),al,16),fabs(Y)-41,11);b=max(b,-max(fabs(Y)-19,r-(D+4)));double wn=rmax(rmax(D*0.76-r,r-(D+60),8),fabs(a)*r-(w.rear?24:34),9);b=rmax(b,-max(wn,-1e3),4);for(int i=-1;i<=1;i+=2){double pc=hypot(r*sin(a)-i*(w.rear?46:64),r*cos(a)-D*0.80);b=smin(b,rmax(pc-19,fabs(Y)-46,5),6);}return b;};
  Mesh m=polygonize(c,{V3(-ri,-60,-ri),V3(ri,60,ri)},(w.det>1?2.2:4.5)*w.q);m=simplifyMesh(m,w.det>1?0.24:2.2,w.det>1?0.2:0.05);o.push_back({"caliper","caliper",m,true});}
 return o;}
