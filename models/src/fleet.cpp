#include "exp.hpp"
int main(int c,char**v){double q=atof(v[1]),es=atof(v[2]),fin=atof(v[3]);string D="/home/claude/car/out/";for(int i=4;i<c;i++){string id=v[i];
 if(id=="driver"){auto P=driverParts();bakeExport(P,nullptr,nullptr,nullptr,D+"g_driver.bin",1,fin,0,false,48,true);printf("driver {}\n");continue;}
 Spec S;vector<Part>P;WheelSpec a,b;V3 seat;
 if(id=="tenekiata"){S=tinSpec();P=tinParts(q);GSpec g;g.s=S;a=WS(S,false,5,8,0,20);b=WS(S,true,5,8,0,20);a.rim=S.rf-86;b.rim=S.rr-88;a.disc=b.disc=150;seat=V3(1330,0,205);}
 else if(id=="vihren"){Vihren&C=*new Vihren;S=C.S;auto Q=C.parts(q);for(auto&p:Q){string n=p.name;if(n=="tailmesh"||n=="mouthmesh"||n=="diffmesh"||n=="letters"||n=="latch"||n=="handle"||n=="doornum"||n=="banner"||n=="wiper"||n=="wiperblade"||n=="fuelcap"||n=="radiator")continue;p.node="body";if(n=="liner"||n=="hoodduct")p.err*=1.6;P.push_back(p);}
  {vector<Part>I;insideParts(C,I,q*1.6);for(auto&p:I)if(p.name=="cage"||p.name=="dash"||p.name=="tub"){p.node="body";if(p.name=="cage"){p.pre=simplifyMesh(p.pre,3,0.05);}P.push_back(p);}}
  P.push_back({"mm","body","satin",F3(),{},0,false,0,Keep(),hexMesh(-530,530,100,392,44,7,8,[&](double u,double w){return C.mouth(u,w)<-3;},[&](double u,double w){return V3(S.nose(fabs(u))+128+(w-240)*0.16,u,w);},V3(-1,0,0))});P.push_back({"tm","body","satin",F3(),{},0,false,0,Keep(),hexMesh(-520,520,590,816,40,6,7,[&](double u,double w){return C.tailp(u,w)<-4&&fabs(u)<517;},[&](double u,double w){return V3(C.tailX(fabs(u),w)-24,u,w);},V3(1,0,0))});
  a=WS(S,false,0,11,0.44,58);b=WS(S,true,0,11,0.44,58);a.rim=250;b.rim=264;a.disc=196;b.disc=188;seat=V3(1712,-372,262);}
 else{Car K=mk(id);GCar&C=*new GCar(K.g,K.f);S=C.S;P=C.parts(q);a=K.f.wf;b=K.f.wr;seat=K.f.seat;}
 a.q=b.q=max(1.0,q*0.8);bakeExport(P,&S,&a,&b,D+"g_"+id+".bin",es,fin,S.wb/2,true);
 printf("%s {\"wb\":%g,\"L\":%g,\"W\":%g,\"seat\":[%g,%g,%g],\"wheelF\":[%g,%g,%g],\"wheelR\":[%g,%g,%g],\"nose\":%g,\"tail\":%g}\n",id.c_str(),S.wb/1000,(S.tail.y.size()?(S.tail(0)-S.nose(0)):3500)/1000,2*max(S.yof,S.yor)/1000,-seat.y/1000,seat.z/1000,-(seat.x-S.wb/2)/1000,(S.yof-S.wf/2)/1000,S.rf/1000,S.wb/2000,(S.yor-S.wr/2)/1000,S.rr/1000,-S.wb/2000,(S.wb/2-(S.nose.y.size()?S.nose(0):-940))/1000,(S.wb/2-(S.tail.y.size()?S.tail(0):3400))/1000);fflush(stdout);}}
