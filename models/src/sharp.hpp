// Остри каросерии: напречно сечение от прави линии, които стават надлъжни ръбове
#pragma once
#include "kernel.hpp"
#include <memory>
typedef vector<std::pair<double,double>> VPd;
// Линия по дължината, предварително сметната; b: колко се заоблят чупките (мм)
struct Tab{static constexpr double X0=-1600,DX=5;static constexpr int N=1240;vector<float>v;Tab(){}
 Tab(const VPd&p,double b=150){auto f=[&](double x){size_t n=p.size();if(n==1)return p[0].second;size_t i=0;while(i+2<n&&x>p[i+1].first)i++;double t=(x-p[i].first)/(p[i+1].first-p[i].first);return p[i].second+(p[i+1].second-p[i].second)*t;};
  int k=max(0,(int)(b/DX));v.resize(N);for(int i=0;i<N;i++){double s=0,w=0;for(int j=-k;j<=k;j++){double q=k+1-abs(j);s+=q*f(X0+(i+j)*DX);w+=q;}v[i]=s/w;}}
 double operator()(double x)const{double t=(x-X0)/DX;int i=t<0?0:t>N-2?N-2:(int)t;return v[i]+(v[i+1]-v[i])*(t-i);}
 Tab operator+(double o)const{Tab r=*this;for(auto&a:r.v)a+=o;return r;}
 Tab operator+(const Tab&o)const{Tab r=*this;for(int i=0;i<N;i++)r.v[i]+=o.v[i];return r;}
 bool ok()const{return !v.empty();}};
struct Sect{struct L{Tab y,z;};vector<L>l;vector<double>bu;double r=6;int hi=3,m=3;bool mono=false;int n=0,K=0;vector<float>q,b;
 // bu: лека издутост на всяка плоскост, hi: коя линия е рамото (най-горният край на страната)
 void build(){K=l.size();n=(K-1)*m+4;q.resize((size_t)Tab::N*n*2);b=q;
  for(int s=0;s<Tab::N;s++){vector<P2>p;P2 a0{l[0].y.v[s],l[0].z.v[s]};p.push_back({-500,a0.y});p.push_back(a0);double lz=a0.y;P2 pr=a0;
   for(int i=1;i<K;i++){P2 a{l[i].y.v[s],l[i].z.v[s]};if(mono)a.y=min(a.y,lz-5);lz=a.y;double dx=a.x-pr.x,dy=a.y-pr.y,len=hypot(dx,dy)+1e-9;double h=(i-1<(int)bu.size()?bu[i-1]:6)*min(1.0,len/250);for(int k=1;k<=m;k++){double t=(double)k/m,o=h*4*t*(1-t);p.push_back({pr.x+dx*t-dy/len*o,pr.y+dy*t+dx/len*o});}pr=a;}
   p.push_back({p.back().x,-500});p.push_back({-500,-500});
   for(int i=0;i<n;i++){P2 A=p[(i+n-1)%n],B=p[i],C=p[(i+1)%n];double x1=B.x-A.x,y1=B.y-A.y,x2=C.x-B.x,y2=C.y-B.y,l1=hypot(x1,y1)+1e-9,l2=hypot(x2,y2)+1e-9;double ax=-y1/l1,ay=x1/l1,bx=-y2/l2,by=x2/l2;double k=r/max(0.35,1+ax*bx+ay*by);size_t o=((size_t)s*n+i)*2;q[o]=B.x-(ax+bx)*k;q[o+1]=B.y-(ay+by)*k;b[o]=B.x;b[o+1]=B.y;}}}
 inline void at(const vector<float>&t,double x,double*X,double*Y)const{double u=(x-Tab::X0)/Tab::DX;int i=u<0?0:u>Tab::N-2?Tab::N-2:(int)u;double f=clampd(u-i,0,1);const float*A=&t[(size_t)i*n*2],*B=A+n*2;for(int k=0;k<n;k++){X[k]=A[k*2]+(B[k*2]-A[k*2])*f;Y[k]=A[k*2+1]+(B[k*2+1]-A[k*2+1])*f;}}
 double sec(double x,double ay,double z)const{double X[64],Y[64];at(q,x,X,Y);double d=1e18;bool s=false;for(int i=0,j=n-1;i<n;j=i,i++){double ex=X[j]-X[i],ey=Y[j]-Y[i],wx=ay-X[i],wy=z-Y[i];double t=clampd((wx*ex+wy*ey)/(ex*ex+ey*ey+1e-12),0,1);double bx=wx-ex*t,by=wy-ey*t;d=min(d,bx*bx+by*by);if((Y[i]>z)!=(Y[j]>z)&&ay<(X[j]-X[i])*(z-Y[i])/(Y[j]-Y[i])+X[i])s=!s;}return (s?-sqrt(d):sqrt(d))-r;}
 double top(double x,double ay)const{double X[64],Y[64];at(b,x,X,Y);int e=1+hi*m;for(int k=2;k<=e;k++)if(ay<=X[k]||k==e){double w=X[k]-X[k-1];return w>1e-6?Y[k-1]+(Y[k]-Y[k-1])*(ay-X[k-1])/w:Y[k];}return Y[e];}
 double side(double x,double z)const{double X[64],Y[64];at(b,x,X,Y);int e=1+hi*m;if(z>=Y[e]){for(int k=e;k>1;k--)if(z<=Y[k-1]){double w=Y[k-1]-Y[k];return w>1e-6?X[k]+(X[k-1]-X[k])*(z-Y[k])/w:X[k];}return X[1];}for(int k=e;k<n-3;k++)if(z>=Y[k+1]){double w=Y[k]-Y[k+1];return w>1e-6?X[k+1]+(X[k]-X[k+1])*(z-Y[k+1])/w:X[k];}return X[n-3];}};
