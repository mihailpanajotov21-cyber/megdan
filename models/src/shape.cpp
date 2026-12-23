#include "raster.hpp"
#include "vihren.hpp"
int main(int c,char**v){double h=c>1?atof(v[1]):8;Body B;B.S=vihrenSpec();auto&S=B.S;double t0=now();
 F3 f=[&](double x,double y,double z){double d=B.hull(x,y,z);d=rmax(d,S.gc-z,10);double ay=fabs(y);double a1=hypot(x,z-S.rf)-S.archF,a2=hypot(x-S.wb,z-S.rr)-S.archR;double w1=max(a1,560-ay),w2=max(a2,560-ay);d=rmax(d,-w1,6);d=rmax(d,-w2,6);return d;};
 Mesh m=polygonize(f,{V3(-1000,-1060,60),V3(3520,1060,1260)},h);fprintf(stderr,"tris %d %.1fs\n",m.tris(),now()-t0);
 // гуми за мащаб
 auto ty=[&](double cx,double cy,double r,double w){F3 g=[=](double x,double y,double z){double a=hypot(x-cx,z-r)-r,b=fabs(y-cy)-w/2;double o=rmax(a,b,34);double i=(r-108)-hypot(x-cx,z-r);double k=max(i,-1e9);return max(o,-(hypot(x-cx,z-r)-(r-95)) );};(void)g;F3 g2=[=](double x,double y,double z){double q=hypot(x-cx,z-r);double o=rmax(q-r,fabs(y-cy)-w/2,34);return max(o,(r-92)-q);};return polygonize(g2,{V3(cx-r,cy-w/2,0),V3(cx+r,cy+w/2,2*r)},10);};
 vector<Mesh>T;for(int s=-1;s<=1;s+=2){T.push_back(ty(0,s*(S.yof-S.wf/2),S.rf,S.wf));T.push_back(ty(S.wb,s*(S.yor-S.wr/2),S.rr,S.wr));}
 vector<Obj>o;o.push_back({&m,{0.78,0.76,0.76,0.25,0.30,1,0,1}});for(auto&t:T)o.push_back({&t,{0.03,0.03,0.032,0,0.8,0,0,1}});
 int mode=c>2?atoi(v[2]):0;for(int i=3;i<c;i++){render(o,camPreset(v[i]),900,506,string("/home/claude/car/out/")+v[i]+".ppm",2,mode);}
 fprintf(stderr,"total %.1fs\n",now()-t0);}
