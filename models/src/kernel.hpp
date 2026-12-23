// Малко ядро: неявни повърхнини -> мрежа, опростяване, бърз преглед
#pragma once
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <vector>
#include <string>
#include <functional>
#include <algorithm>
#include <unordered_map>
#include <map>
#include <array>
#include <chrono>
#include <omp.h>
#include "../lib/moz/src/meshoptimizer.h"
using std::vector; using std::string; using std::min; using std::max;
struct V3{double x,y,z;V3():x(0),y(0),z(0){}V3(double a,double b,double c):x(a),y(b),z(c){}
 V3 operator+(const V3&o)const{return{x+o.x,y+o.y,z+o.z};}V3 operator-(const V3&o)const{return{x-o.x,y-o.y,z-o.z};}
 V3 operator*(double s)const{return{x*s,y*s,z*s};}V3 operator-()const{return{-x,-y,-z};}
 double dot(const V3&o)const{return x*o.x+y*o.y+z*o.z;}V3 cross(const V3&o)const{return{y*o.z-z*o.y,z*o.x-x*o.z,x*o.y-y*o.x};}
 double len()const{return sqrt(x*x+y*y+z*z);}V3 norm()const{double l=len();return l>1e-12?*this*(1/l):V3(0,0,1);} };
inline double sq(double a){return a*a;}
inline double clampd(double a,double l,double h){return a<l?l:a>h?h:a;}
inline double mixd(double a,double b,double t){return a+(b-a)*t;}
inline double sstep(double a,double b,double x){double t=clampd((x-a)/(b-a),0,1);return t*t*(3-2*t);}
inline double sstep5(double a,double b,double x){double t=clampd((x-a)/(b-a),0,1);return t*t*t*(t*(t*6-15)+10);}
// C2 гладки min/max (кубични)
inline double smin(double a,double b,double k){double h=max(k-fabs(a-b),0.0)/k;return min(a,b)-h*h*h*k/6;}
inline double smax(double a,double b,double k){return -smin(-a,-b,k);}
// кръгли фаски с радиус r
inline double rmax(double a,double b,double r){double u=max(r+a,0.0),v=max(r+b,0.0);return min(-r,max(a,b))+sqrt(u*u+v*v);}
inline double rmin(double a,double b,double r){return -rmax(-a,-b,r);}
struct Spl{vector<double>x,y,m;Spl(){}
 Spl(std::initializer_list<std::pair<double,double>> l){for(auto&p:l){x.push_back(p.first);y.push_back(p.second);}build();}
 Spl(const vector<std::pair<double,double>>&l){for(auto&p:l){x.push_back(p.first);y.push_back(p.second);}build();}
 void build(){int n=x.size();m.assign(n,0);if(n<3)return;vector<double>a(n),b(n),c(n),d(n);
  for(int i=1;i<n-1;i++){double h0=x[i]-x[i-1],h1=x[i+1]-x[i];a[i]=h0;b[i]=2*(h0+h1);c[i]=h1;d[i]=6*((y[i+1]-y[i])/h1-(y[i]-y[i-1])/h0);}
  b[0]=b[n-1]=1;c[0]=0;a[n-1]=0;d[0]=d[n-1]=0;
  for(int i=1;i<n;i++){double w=a[i]/b[i-1];b[i]-=w*c[i-1];d[i]-=w*d[i-1];}
  m[n-1]=d[n-1]/b[n-1];for(int i=n-2;i>=0;i--)m[i]=(d[i]-c[i]*m[i+1])/b[i];}
 double operator()(double t)const{int n=x.size();
  if(t<=x[0]){double h=x[1]-x[0];double s=(y[1]-y[0])/h-h*(2*m[0]+m[1])/6;return y[0]+s*(t-x[0]);}
  if(t>=x[n-1]){double h=x[n-1]-x[n-2];double s=(y[n-1]-y[n-2])/h+h*(m[n-2]+2*m[n-1])/6;return y[n-1]+s*(t-x[n-1]);}
  int i=0;while(i<n-2&&t>x[i+1])i++;double h=x[i+1]-x[i],A=(x[i+1]-t)/h,B=1-A;
  return A*y[i]+B*y[i+1]+((A*A*A-A)*m[i]+(B*B*B-B)*m[i+1])*h*h/6;} };
typedef std::function<double(double,double,double)> F3;
struct P2{double x,y;};
inline double sdPoly(const vector<P2>&v,double px,double py){int N=v.size();double d=1e18;bool s=false;
 for(int i=0,j=N-1;i<N;j=i,i++){double ex=v[j].x-v[i].x,ey=v[j].y-v[i].y,wx=px-v[i].x,wy=py-v[i].y;
  double t=clampd((wx*ex+wy*ey)/(ex*ex+ey*ey+1e-12),0,1);double bx=wx-ex*t,by=wy-ey*t;d=min(d,bx*bx+by*by);
  if((v[i].y>py)!=(v[j].y>py)&&px<(v[j].x-v[i].x)*(py-v[i].y)/(v[j].y-v[i].y)+v[i].x)s=!s;}
 return s?-sqrt(d):sqrt(d);}
// многоъгълник със заоблени ъгли
struct RPoly{vector<P2>v;double r;RPoly(){}
 RPoly(vector<P2>p,double r_):r(r_){ // свиване навътре с r
  int n=p.size();double A=0;for(int i=0;i<n;i++){auto&a=p[i];auto&b=p[(i+1)%n];A+=a.x*b.y-b.x*a.y;}double s=A>0?1:-1;v.resize(n);
  for(int i=0;i<n;i++){P2 a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n];double d1x=b.x-a.x,d1y=b.y-a.y,d2x=c.x-b.x,d2y=c.y-b.y;double l1=hypot(d1x,d1y),l2=hypot(d2x,d2y);
   double n1x=-d1y/l1*s,n1y=d1x/l1*s,n2x=-d2y/l2*s,n2y=d2x/l2*s;double bx=n1x+n2x,by=n1y+n2y;double k=r/(1+n1x*n2x+n1y*n2y);v[i]={b.x+bx*k,b.y+by*k};}}
 double operator()(double x,double y)const{return sdPoly(v,x,y)-r;} };
struct Mesh{vector<V3>p,n;vector<uint32_t>idx;int tris()const{return idx.size()/3;}};
struct Box{V3 a,b;};
static inline V3 gradF(const F3&f,const V3&p,double e){return V3(f(p.x+e,p.y,p.z)-f(p.x-e,p.y,p.z),f(p.x,p.y+e,p.z)-f(p.x,p.y-e,p.z),f(p.x,p.y,p.z+e)-f(p.x,p.y,p.z-e))*(0.5/e);}
inline Mesh polygonize(const F3&f,Box bx,double h,double lip=1.5){
 const int B=8;int nx=ceil((bx.b.x-bx.a.x)/h)+2,ny=ceil((bx.b.y-bx.a.y)/h)+2,nz=ceil((bx.b.z-bx.a.z)/h)+2;
 V3 o=bx.a-V3(h,h,h);struct Bl{int i,j,k;};vector<Bl> act;
 // грубо отсяване в две нива
 int S=4*B;vector<Bl> big;for(int i=0;i<nx;i+=S)for(int j=0;j<ny;j+=S)for(int k=0;k<nz;k+=S)big.push_back({i,j,k});
 vector<vector<Bl>> loc(omp_get_max_threads());
 #pragma omp parallel for schedule(dynamic,8)
 for(size_t q=0;q<big.size();q++){auto b=big[q];double s=S*h;double c=f(o.x+(b.i+S/2)*h,o.y+(b.j+S/2)*h,o.z+(b.k+S/2)*h);if(fabs(c)>s*0.8661*lip)continue;
  for(int a=0;a<4;a++)for(int d=0;d<4;d++)for(int e=0;e<4;e++){Bl l{b.i+a*B,b.j+d*B,b.k+e*B};if(l.i>=nx||l.j>=ny||l.k>=nz)continue;
   double c2=f(o.x+(l.i+B/2)*h,o.y+(l.j+B/2)*h,o.z+(l.k+B/2)*h);if(fabs(c2)>B*h*0.8661*lip)continue;loc[omp_get_thread_num()].push_back(l);}}
 for(auto&l:loc)act.insert(act.end(),l.begin(),l.end());
 struct Cell{uint64_t key;V3 p;};struct Edge{int i,j,k,ax;bool flip;};
 vector<vector<Cell>> cl(omp_get_max_threads());vector<vector<Edge>> el(omp_get_max_threads());
 auto key=[&](int i,int j,int k){return ((uint64_t)(i+1)<<42)|((uint64_t)(j+1)<<21)|(uint64_t)(k+1);};
 #pragma omp parallel for schedule(dynamic,16)
 for(size_t q=0;q<act.size();q++){auto b=act[q];const int M=B+1;double v[M][M][M];
  for(int a=0;a<M;a++)for(int d=0;d<M;d++)for(int e=0;e<M;e++){v[a][d][e]=f(o.x+(b.i+a)*h,o.y+(b.j+d)*h,o.z+(b.k+e)*h);if(v[a][d][e]==0)v[a][d][e]=1e-9;}
  int t=omp_get_thread_num();
  for(int a=0;a<B;a++)for(int d=0;d<B;d++)for(int e=0;e<B;e++){int m=0;for(int c=0;c<8;c++)if(v[a+(c&1)][d+((c>>1)&1)][e+(c>>2)]<0)m|=1<<c;
   // ребра, собственост на (a,d,e)
   if(m!=0&&m!=255){V3 s;int n=0;static const int E[12][2]={{0,1},{2,3},{4,5},{6,7},{0,2},{1,3},{4,6},{5,7},{0,4},{1,5},{2,6},{3,7}};
    for(auto&ed:E){int c0=ed[0],c1=ed[1];if(((m>>c0)&1)==((m>>c1)&1))continue;V3 p0(a+(c0&1),d+((c0>>1)&1),e+(c0>>2)),p1(a+(c1&1),d+((c1>>1)&1),e+(c1>>2));
     double f0=v[(int)p0.x][(int)p0.y][(int)p0.z],f1=v[(int)p1.x][(int)p1.y][(int)p1.z];double u=f0/(f0-f1);s=s+p0*(1-u)+p1*u;n++;}
    s=s*(1.0/n);V3 p(o.x+(b.i+s.x)*h,o.y+(b.j+s.y)*h,o.z+(b.k+s.z)*h),p0=p;
    for(int it=0;it<4;it++){double fv=f(p.x,p.y,p.z);V3 g=gradF(f,p,h*0.08);double g2=g.dot(g);if(g2<1e-8)break;V3 st=g*(fv/g2);double l=st.len();if(l>h*0.5)st=st*(h*0.5/l);p=p-st;if(l<1e-4)break;}
    V3 dd=p-p0;double l=dd.len();if(l>h*1.2)p=p0+dd*(h*1.2/l);
    cl[t].push_back({key(b.i+a,b.j+d,b.k+e),p});}
   double c0=v[a][d][e];if((c0<0)!=(v[a+1][d][e]<0))el[t].push_back({b.i+a,b.j+d,b.k+e,0,c0<0});if((c0<0)!=(v[a][d+1][e]<0))el[t].push_back({b.i+a,b.j+d,b.k+e,1,c0<0});if((c0<0)!=(v[a][d][e+1]<0))el[t].push_back({b.i+a,b.j+d,b.k+e,2,c0<0});}}
 Mesh m;std::unordered_map<uint64_t,uint32_t> mp;size_t tot=0;for(auto&c:cl)tot+=c.size();mp.reserve(tot*1.4);m.p.reserve(tot);
 for(auto&c:cl)for(auto&q:c){if(mp.emplace(q.key,(uint32_t)m.p.size()).second)m.p.push_back(q.p);}
 for(auto&l:el)for(auto&e:l){int i=e.i,j=e.j,k=e.k;uint64_t K[4];
  if(e.ax==0){K[0]=key(i,j-1,k-1);K[1]=key(i,j,k-1);K[2]=key(i,j,k);K[3]=key(i,j-1,k);}
  else if(e.ax==1){K[0]=key(i-1,j,k-1);K[1]=key(i-1,j,k);K[2]=key(i,j,k);K[3]=key(i,j,k-1);}
  else{K[0]=key(i-1,j-1,k);K[1]=key(i,j-1,k);K[2]=key(i,j,k);K[3]=key(i-1,j,k);}
  uint32_t v[4];bool ok=true;for(int q=0;q<4;q++){auto it=mp.find(K[q]);if(it==mp.end()){ok=false;break;}v[q]=it->second;}if(!ok)continue;
  if(!e.flip)std::swap(v[1],v[3]);
  double d1=(m.p[v[0]]-m.p[v[2]]).len(),d2=(m.p[v[1]]-m.p[v[3]]).len();
  if(d1<d2){uint32_t t[6]={v[0],v[1],v[2],v[0],v[2],v[3]};m.idx.insert(m.idx.end(),t,t+6);}else{uint32_t t[6]={v[0],v[1],v[3],v[1],v[2],v[3]};m.idx.insert(m.idx.end(),t,t+6);}}
 m.n.resize(m.p.size());
 #pragma omp parallel for schedule(static,1024)
 for(size_t i=0;i<m.p.size();i++)m.n[i]=gradF(f,m.p[i],max(0.15,h*0.1)).norm();
 return m;}
inline Mesh simplify1(const Mesh&m,double maxErr,double nw=0.35,double minRatio=0.0,unsigned opt=0){ // maxErr в мм
 if(m.idx.empty())return m;size_t nv=m.p.size();vector<float>pos(nv*3),nor(nv*3);for(size_t i=0;i<nv;i++){pos[i*3]=m.p[i].x-m.p[0].x;pos[i*3+1]=m.p[i].y-m.p[0].y;pos[i*3+2]=m.p[i].z-m.p[0].z;nor[i*3]=m.n[i].x;nor[i*3+1]=m.n[i].y;nor[i*3+2]=m.n[i].z;}
 float w[3]={(float)nw,(float)nw,(float)nw};float sc=meshopt_simplifyScale(pos.data(),nv,12);float re=0;vector<uint32_t>out(m.idx.size());
 size_t n=meshopt_simplifyWithAttributes(out.data(),m.idx.data(),m.idx.size(),pos.data(),nv,12,nor.data(),12,w,3,nullptr,(size_t)(m.idx.size()*minRatio/3)*3,(float)(maxErr/sc),opt,&re);
 out.resize(n);Mesh r;vector<uint32_t>rm(nv,~0u);r.idx.resize(n);for(size_t i=0;i<n;i++){uint32_t v=out[i];if(rm[v]==~0u){rm[v]=r.p.size();r.p.push_back(m.p[v]);r.n.push_back(m.n[v]);}r.idx[i]=rm[v];}return r;}
inline Mesh simplifyMesh(const Mesh&m0,double maxErr,double nw=0.35,double minRatio=0.0){
 if(m0.tris()<4000)return simplify1(m0,maxErr,nw,minRatio);Mesh m=m0;
 for(int pass=0;pass<2;pass++){double S=320,o=pass*160.0;std::map<std::array<int,3>,vector<uint32_t>>ch;for(size_t i=0;i+2<m.idx.size();i+=3){V3 c=(m.p[m.idx[i]]+m.p[m.idx[i+1]]+m.p[m.idx[i+2]])*(1/3.);ch[{(int)floor((c.x+o)/S),(int)floor((c.y+o)/S),(int)floor((c.z+o)/S)}].push_back(i);}
  vector<vector<uint32_t>*>L;for(auto&k:ch)L.push_back(&k.second);vector<vector<uint32_t>>out(L.size());
  #pragma omp parallel for schedule(dynamic,1)
  for(size_t c=0;c<L.size();c++){std::unordered_map<uint32_t,uint32_t>rm;vector<uint32_t>back;Mesh t;for(auto i:*L[c])for(int k=0;k<3;k++){uint32_t v=m.idx[i+k];auto it=rm.find(v);if(it==rm.end()){it=rm.emplace(v,(uint32_t)back.size()).first;back.push_back(v);t.p.push_back(m.p[v]);t.n.push_back(m.n[v]);}t.idx.push_back(it->second);}
   size_t nv=t.p.size();vector<float>pos(nv*3),nor(nv*3);V3 b=t.p[0];for(size_t i=0;i<nv;i++){pos[i*3]=t.p[i].x-b.x;pos[i*3+1]=t.p[i].y-b.y;pos[i*3+2]=t.p[i].z-b.z;nor[i*3]=t.n[i].x;nor[i*3+1]=t.n[i].y;nor[i*3+2]=t.n[i].z;}float w[3]={(float)nw,(float)nw,(float)nw};float sc=meshopt_simplifyScale(pos.data(),nv,12);float re;vector<uint32_t>o2(t.idx.size());
   size_t n=meshopt_simplifyWithAttributes(o2.data(),t.idx.data(),t.idx.size(),pos.data(),nv,12,nor.data(),12,w,3,nullptr,0,(float)(maxErr/sc),meshopt_SimplifyLockBorder,&re);o2.resize(n);for(auto&v:o2)v=back[v];out[c]=o2;}
  Mesh r;vector<uint32_t>rm(m.p.size(),~0u);for(auto&l:out)for(auto v:l){if(rm[v]==~0u){rm[v]=r.p.size();r.p.push_back(m.p[v]);r.n.push_back(m.n[v]);}r.idx.push_back(rm[v]);}m=r;}
 return simplify1(m,maxErr*0.7,nw,minRatio);}
inline void append(Mesh&a,const Mesh&b){uint32_t o=a.p.size();a.p.insert(a.p.end(),b.p.begin(),b.p.end());a.n.insert(a.n.end(),b.n.begin(),b.n.end());for(auto i:b.idx)a.idx.push_back(i+o);}
inline Mesh mirrorY(const Mesh&m){Mesh r=m;for(auto&p:r.p)p.y=-p.y;for(auto&n:r.n)n.y=-n.y;for(size_t i=0;i+2<r.idx.size();i+=3)std::swap(r.idx[i+1],r.idx[i+2]);return r;}
inline double now(){return std::chrono::duration<double>(std::chrono::steady_clock::now().time_since_epoch()).count();}
