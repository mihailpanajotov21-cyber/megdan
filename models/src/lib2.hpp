#pragma once
#include "kernel.hpp"
inline double capsule(V3 p,V3 a,V3 b,double r){V3 pa=p-a,ba=b-a;double h=clampd(pa.dot(ba)/ba.dot(ba),0,1);return (pa-ba*h).len()-r;}
inline double cone2(V3 p,V3 a,V3 b,double r1,double r2){V3 pa=p-a,ba=b-a;double h=clampd(pa.dot(ba)/ba.dot(ba),0,1);return (pa-ba*h).len()-mixd(r1,r2,h);}
inline double rbox(double x,double y,double z,double a,double b,double c,double r){double qx=fabs(x)-a+r,qy=fabs(y)-b+r,qz=fabs(z)-c+r;double mx=max(qx,0.0),my=max(qy,0.0),mz=max(qz,0.0);return sqrt(mx*mx+my*my+mz*mz)+min(max(qx,max(qy,qz)),0.0)-r;}
struct Path{vector<V3>p;Path(){}Path(vector<V3>c,int sub=0){if(sub<=1){p=c;return;}int n=c.size();for(int i=0;i<n-1;i++){V3 a=c[max(i-1,0)],b=c[i],d=c[i+1],e=c[min(i+2,n-1)];for(int k=0;k<sub;k++){double t=(double)k/sub,t2=t*t,t3=t2*t;p.push_back((b*2+(d-a)*t+(a*2-b*5+d*4-e)*t2+(b*3-a-d*3+e)*t3)*0.5);}}p.push_back(c[n-1]);}
 double d(double x,double y,double z,double*tt=nullptr)const{V3 q(x,y,z);double m=1e18;for(size_t i=0;i+1<p.size();i++){V3 pa=q-p[i],ba=p[i+1]-p[i];double h=clampd(pa.dot(ba)/max(ba.dot(ba),1e-9),0,1);V3 r=pa-ba*h;double l=r.dot(r);if(l<m){m=l;if(tt)*tt=(i+h)/(p.size()-1);}}return sqrt(m);}
 Box box(double r)const{Box b{p[0],p[0]};for(auto&q:p){b.a=V3(min(b.a.x,q.x),min(b.a.y,q.y),min(b.a.z,q.z));b.b=V3(max(b.b.x,q.x),max(b.b.y,q.y),max(b.b.z,q.z));}b.a=b.a-V3(r,r,r);b.b=b.b+V3(r,r,r);return b;}};
// тръба по път (директна мрежа)
inline Mesh tube(const Path&P,double r,int seg=12,bool cap=true){Mesh m;int n=P.p.size();V3 up(0,0,1);V3 pn;for(int i=0;i<n;i++){V3 t=(P.p[min(i+1,n-1)]-P.p[max(i-1,0)]).norm();V3 a;if(i==0){a=t.cross(fabs(t.z)<0.9?up:V3(1,0,0)).norm();}else a=(pn-t*pn.dot(t)).norm();pn=a;V3 b=t.cross(a);for(int k=0;k<seg;k++){double an=2*M_PI*k/seg;V3 d=a*cos(an)+b*sin(an);m.p.push_back(P.p[i]+d*r);m.n.push_back(d);}}
 for(int i=0;i<n-1;i++)for(int k=0;k<seg;k++){uint32_t a=i*seg+k,b=i*seg+(k+1)%seg,c=a+seg,d=b+seg;uint32_t t[6]={a,b,c,b,d,c};m.idx.insert(m.idx.end(),t,t+6);}
 if(cap)for(int e=0;e<2;e++){int i=e?n-1:0;V3 t=(e?P.p[n-1]-P.p[n-2]:P.p[0]-P.p[1]).norm();uint32_t c=m.p.size();m.p.push_back(P.p[i]);m.n.push_back(t);for(int k=0;k<seg;k++){m.p.push_back(m.p[i*seg+k]);m.n.push_back(t);}for(int k=0;k<seg;k++){uint32_t a=c+1+k,b=c+1+(k+1)%seg;if(e){uint32_t q[3]={c,a,b};m.idx.insert(m.idx.end(),q,q+3);}else{uint32_t q[3]={c,b,a};m.idx.insert(m.idx.end(),q,q+3);}}}
 return m;}
// ротационно тяло около оста y; profile = {радиус, y}; hard: чупки над 30 градуса
inline Mesh lathe(const vector<P2>&pr,int seg,V3 c,bool closed=false){Mesh m;int n=pr.size();int N=closed?n:n-1;for(int i=0;i<N;i++){P2 a=pr[i],b=pr[(i+1)%n];double dx=b.x-a.x,dy=b.y-a.y,l=hypot(dx,dy);if(l<1e-9)continue;auto nr=[&](int j,int k)->P2{P2 u=pr[((j%n)+n)%n],w=pr[((k%n)+n)%n];double ex=w.x-u.x,ey=w.y-u.y,q=hypot(ex,ey);if(q<1e-9)return{0,0};return{ey/q,-ex/q};};P2 n0{dy/l,-dx/l};P2 na=n0,nb=n0;
   if(closed||i>0){P2 q=nr(i-1,i);if(q.x*n0.x+q.y*n0.y>0.80){double k=hypot(q.x+n0.x,q.y+n0.y);na={(q.x+n0.x)/k,(q.y+n0.y)/k};}}if(closed||i<N-1){P2 q=nr(i+1,i+2);if(q.x*n0.x+q.y*n0.y>0.80){double k=hypot(q.x+n0.x,q.y+n0.y);nb={(q.x+n0.x)/k,(q.y+n0.y)/k};}}
   uint32_t o=m.p.size();for(int k=0;k<=seg;k++){double t=2*M_PI*k/seg,cs=cos(t),sn=sin(t);m.p.push_back(c+V3(a.x*cs,a.y,a.x*sn));m.n.push_back(V3(na.x*cs,na.y,na.x*sn).norm());m.p.push_back(c+V3(b.x*cs,b.y,b.x*sn));m.n.push_back(V3(nb.x*cs,nb.y,nb.x*sn).norm());}
   for(int k=0;k<seg;k++){uint32_t p0=o+k*2,p1=p0+1,p2=p0+2,p3=p0+3;uint32_t t[6]={p0,p1,p2,p1,p3,p2};m.idx.insert(m.idx.end(),t,t+6);}}
 // ориентация: нормалите навън спрямо обхода
 for(size_t i=0;i+2<m.idx.size();i+=3){V3 a=m.p[m.idx[i]],b=m.p[m.idx[i+1]],d=m.p[m.idx[i+2]];V3 fn=(b-a).cross(d-a);if(fn.dot(m.n[m.idx[i]]+m.n[m.idx[i+1]]+m.n[m.idx[i+2]])<0)std::swap(m.idx[i+1],m.idx[i+2]);}
 return m;}
inline void xform(Mesh&m,std::function<V3(V3)>fp,std::function<V3(V3)>fn){for(auto&p:m.p)p=fp(p);for(auto&n:m.n)n=fn(n).norm();}
inline V3 rotAx(V3 p,char ax,double a){double c=cos(a),s=sin(a);if(ax=='x')return V3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);if(ax=='y')return V3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);return V3(p.x*c-p.y*s,p.x*s+p.y*c,p.z);}
// шестоъгълна решетка: center(u,v)->точка, вътрешност по in(u,v)
inline Mesh hexMesh(double u0,double u1,double v0,double v1,double cell,double bw,double dep,std::function<bool(double,double)>in,std::function<V3(double,double)>pos,V3 out){Mesh m;double R=cell/sqrt(3.0);double dx=cell,dy=R*1.5;int nj=(v1-v0)/dy+2,ni=(u1-u0)/dx+2;
 for(int j=0;j<nj;j++)for(int i=0;i<ni;i++){double cu=u0+i*dx+((j&1)?dx/2:0),cv=v0+j*dy;for(int e=0;e<3;e++){double a0=M_PI/6+e*M_PI/3,a1=a0+M_PI/3;double pu=cu+R*cos(a0),pv=cv+R*sin(a0),qu=cu+R*cos(a1),qv=cv+R*sin(a1);if(!in((pu+qu)/2,(pv+qv)/2))continue;V3 A=pos(pu,pv),B=pos(qu,qv);V3 t=(B-A).norm(),s=t.cross(out).norm();V3 n1=(s*0.8+out*0.6).norm(),n2=(s*-0.8+out*0.6).norm();uint32_t o=m.p.size();V3 a=A+s*(bw/2)-out*dep,b=B+s*(bw/2)-out*dep,c=B,d=A,f=B-s*(bw/2)-out*dep,g=A-s*(bw/2)-out*dep;V3 ps[8]={a,b,c,d,d,c,f,g};for(int k=0;k<8;k++){m.p.push_back(ps[k]);m.n.push_back(k<4?n1:n2);}uint32_t t2[12]={o,o+1,o+2,o,o+2,o+3,o+4,o+5,o+6,o+4,o+6,o+7};for(int k=0;k<12;k+=3){V3 fn=(m.p[t2[k+1]]-m.p[t2[k]]).cross(m.p[t2[k+2]]-m.p[t2[k]]);if(fn.dot(m.n[t2[k]])<0)std::swap(t2[k+1],t2[k+2]);m.idx.insert(m.idx.end(),t2+k,t2+k+3);}}}
 return m;}
// растерно поле на разстояния (надписи)
struct SdfImg{int w=0,h=0;float mm=1;vector<float>d;bool load(const char*fn){FILE*f=fopen(fn,"rb");if(!f)return false;if(fread(&w,4,1,f)!=1||fread(&h,4,1,f)!=1||fread(&mm,4,1,f)!=1){fclose(f);return false;}d.resize((size_t)w*h);size_t r=fread(d.data(),4,d.size(),f);fclose(f);return r==d.size();}
 double at(double u,double v)const{ // u,v в мм от центъра, v нагоре
  double x=u/mm+w*0.5-0.5,y=h*0.5-v/mm-0.5;double ex=0;if(x<0){ex=max(ex,-x);x=0;}if(y<0){ex=max(ex,-y);y=0;}if(x>w-1.001){ex=max(ex,x-w+1);x=w-1.001;}if(y>h-1.001){ex=max(ex,y-h+1);y=h-1.001;}int i=x,j=y;double a=x-i,b=y-j;double q=(d[j*w+i]*(1-a)+d[j*w+i+1]*a)*(1-b)+(d[(j+1)*w+i]*(1-a)+d[(j+1)*w+i+1]*a)*b;return (q+ex)*mm;}};
