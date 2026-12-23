#include "raster.hpp"
#include "vihren_parts.hpp"
int main(){Vihren C;for(double y:{700.0,800.0}){printf("y %g\n",y);double p0=0,p1=0;for(int i=0;i<60;i++){double x=2700+i*3;double z=C.topHull(x,y);if(i>1)printf("%.3f ",(z-2*p1+p0)*1000/9);p0=p1;p1=z;}printf("\n");}
 // мрежа само от hull, без cuts
 F3 f=[&](double x,double y,double z){return C.hull(x,y,z);};F3 g=[&](double x,double y,double z){return C.skin(x,y,z);};int k=0;for(auto&F:{f,g}){Mesh m=polygonize(F,{V3(2700,600,780),V3(2900,900,960)},3);Mesh s=simplifyMesh(m,0.16,0);printf("%d raw %d -> %d\n",k++,m.tris(),s.tris());}
 auto P=C.parts(1.0);for(auto&p:P)if(p.name=="quarter"){Mesh m=polygonize(p.f,{V3(2700,600,780),V3(2900,900,960)},3);for(double e:{0.02,0.05,0.16,0.3}){Mesh s=simplifyMesh(m,e,0);printf("quarter raw %d -> %d err %.2f\n",m.tris(),s.tris(),e);}
  Mesh M=polygonize(p.f,p.b,p.h);size_t nv=M.p.size();vector<float>pos(nv*3);for(size_t i=0;i<nv;i++){pos[i*3]=M.p[i].x;pos[i*3+1]=M.p[i].y;pos[i*3+2]=M.p[i].z;}float sc=meshopt_simplifyScale(pos.data(),nv,12);for(double e:{0.16,0.25,0.4}){vector<uint32_t>o(M.idx.size());float re=0;size_t n=meshopt_simplify(o.data(),M.idx.data(),M.idx.size(),pos.data(),nv,12,0,e/sc,0,&re);printf("full err %.2f scale %.1f -> %zu resulterr %.4f mm\n",e,sc,n/3,re*sc);}}}
