#include "raster.hpp"
#include "exp.hpp"
int main(int c,char**v){string id=v[1];Car K=mk(id);GCar&C=*new GCar(K.g,K.f);auto P=C.parts(1.45);vector<Obj>o;vector<Mesh>*ms=new vector<Mesh>();ms->reserve(200);for(auto&p:P){if(p.name!="paint"&&p.name!="liner"&&p.name!="paint2")continue;p.err*=2.6;ms->push_back(buildPart(p,true));Mat pt=p.name=="paint"?Mat{0.8,0.3,0.1,0.1,0.3,1,0,1}:p.name=="paint2"?Mat{0.2,0.7,0.2,0,0.4,0,0,1}:Mat{0.1,0.2,0.8,0,0.6,0,0.1,1};o.push_back({&ms->back(),pt});}
 render(o,{V3(-3300,3600,900),V3(-300,500,450),26},700,420,"/home/claude/car/out/d1.ppm",2);vector<Obj>o2;for(auto&k:o)if(k.mat.b>0.5)o2.push_back(k);render(o2,{V3(-3300,3600,900),V3(-300,500,450),26},700,420,"/home/claude/car/out/d2.ppm",2);}
