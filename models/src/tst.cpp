#include "raster.hpp"
#include "vihren_parts.hpp"
int main(){Vihren C;auto P=C.parts(1.0);for(auto&p:P)if(p.name=="quarter"||p.name=="diffuser"||p.name=="fender"||p.name=="rbumper"){Mesh m=polygonize(p.f,p.b,p.h);fprintf(stderr,"%s raw %d\n",p.name.c_str(),m.tris());for(double nw:{0.35,0.12,0.04})for(double er:{0.10,0.16,0.3}){double t=now();Mesh s=simplifyMesh(m,er,nw);fprintf(stderr,"  nw %.2f err %.2f -> %d (%.1fs)\n",nw,er,s.tris(),now()-t);}}}
