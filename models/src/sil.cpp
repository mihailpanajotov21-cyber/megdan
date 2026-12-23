#include "raster.hpp"
#include "fleet.hpp"
int main(int c,char**v){vector<GSpec>L={krivets(),trakia(),petrohan(),donka(),tok(),glarus(),smyana(),sharkolia()};vector<string>want;for(int i=1;i<c;i++)want.push_back(v[i]);
 for(auto&g:L){if(want.size()&&std::find(want.begin(),want.end(),g.id)==want.end())continue;Body B;B.S=g.s;auto&S=B.S;F3 f=[&](double x,double y,double z){double d=B.hull(x,y,z);if(x>S.wb*0.9)d=smax(d,x-B.tailX(fabs(y),z),S.tk);d=rmax(d,S.gc+30-z,10);double ay=fabs(y);d=rmax(d,-max(hypot(x,z-S.rf)-S.archF,545-ay),6);d=rmax(d,-max(hypot(x-S.wb,z-S.rr)-S.archR,545-ay),6);return d;};
  Mesh m=polygonize(f,{V3(-1100,-1080,50),V3(3900,1080,1400)},11);vector<Mesh>T;for(int s=-1;s<=1;s+=2)for(int a=0;a<2;a++){double cx=a?S.wb:0,r=a?S.rr:S.rf,w=a?S.wr:S.wf,cy=s*((a?S.yor:S.yof)-w/2);F3 q=[=](double x,double y,double z){double p=hypot(x-cx,z-r);return max(rmax(p-r,fabs(y-cy)-w/2,30),(r-95)-p);};T.push_back(polygonize(q,{V3(cx-r,cy-w/2,0),V3(cx+r,cy+w/2,2*r)},12));}
  vector<Obj>o;o.push_back({&m,{0.50,0.49,0.50,0.3,0.25,1,0,1}});for(auto&t:T)o.push_back({&t,{0.03,0.03,0.032,0,0.8,0,0,1}});double k=S.wb/2640;
  render(o,{V3(-3900*k,2900,1150),V3(1180*k,40,520),30},600,338,string("/home/claude/car/out/")+g.id+"_a.ppm",2);render(o,{V3(6300*k,3100,1650),V3(1450*k,60,560),31},600,338,string("/home/claude/car/out/")+g.id+"_b.ppm",2);}}
