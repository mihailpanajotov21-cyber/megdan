#pragma once
#include "vihren.hpp"
#include "lib2.hpp"
#include "wheel.hpp"
typedef std::function<bool(V3,V3)> Keep;
struct Part{string name,node,mat;F3 f;Box b;double h;bool mir;double err;Keep keep;Mesh pre;};
inline double foil(double s,double t,double c,double th,double cam){double q=clampd(s/c,0,1);double yc=-4*cam*c*q*(1-q);double yt=5*th*c*(0.2969*sqrt(q)-0.126*q-0.3516*q*q+0.2843*q*q*q-0.1015*q*q*q*q)+1.7;double d=fabs(t-yc)-yt;double e=s<0?-s:s>c?s-c:0;return e>0?hypot(e,max(d,0.0)):d*0.86;}
struct Vihren:Body{
 Spl slotY,slotW,yl;RPoly mouth,bduct,lamp,hout,flv,fex,hin,tailp,rvent,diffc,dhan;double PT=22;SdfImg txt;
 Vihren(){S=vihrenSpec();txt.load("/home/claude/car/out/t_vihren.sdf");
  slotY={{-920,596},{-600,590},{-400,574},{-200,549},{0,545},{400,600},{840,684},{1000,715}};
  slotW={{-920,92},{-700,74},{-450,48},{-250,20},{-150,-8},{0,-60}};
  yl={{2060,512},{2400,482},{2700,424},{2960,356}};
  mouth=RPoly({{-524,60},{524,60},{470,374},{-470,374}},32);
  bduct=RPoly({{690,150},{862,150},{872,396},{676,396}},24);
  lamp=RPoly({{644,446},{888,508},{928,560},{886,611},{652,548}},8);
  hout=RPoly({{-392,0},{-346,405},{-40,335},{-40,-335},{-346,-405}},26);
  flv=RPoly({{-178,724},{-178,884},{242,896},{242,712}},20);
  fex=RPoly({{330,212},{330,646},{560,676},{935,700},{935,640},{880,212}},22);
  hin=RPoly({{1872,632},{2100,470},{2330,440},{2330,772},{2150,774}},20);
  tailp=RPoly({{-838,816},{838,816},{772,590},{-772,590}},28);
  rvent=RPoly({{768,215},{902,215},{918,505},{792,528}},22);
  diffc=RPoly({{-728,20},{728,20},{664,448},{-664,448}},46);
  dhan=RPoly({{1772,792},{1902,802},{1902,834},{1772,822}},13);
 }
 double hull(double x,double y,double z)const{double f=Body::hull(x,y,z);if(x>2900)f=smax(f,x-tailX(fabs(y),z),S.tk);return f;}
 double xd0(double z)const{return 912+(z-200)*0.075;}
 double xd1(double z)const{double t=clampd((z-200)/690,0,1);return 1838+168*pow(t,0.62);}
 double zbot(double x)const{if(x<-250)return 118;if(x<2800)return 190;return 208+0.24*max(0.0,x-3000);}
 double exEdge(double x,double z)const{return ((488+(z-212)*0.27)-x)*0.96;}
 double cuts(double x,double y,double z,double f)const{
  double ay=fabs(y);
  double a1=hypot(x,z-S.rf)-S.archF,a2=hypot(x-S.wb,z-S.rr)-S.archR;if(x<600)f=rmax(f,-max(a1,545-ay),5);if(x>2000)f=rmax(f,-max(a2,545-ay),5);
  f=rmax(f,zbot(x)-z,8);
  if(x<-100){f=rmax(f,-max(mouth(y,z),x+430),10);double s=max(fabs(ay-slotY(x))-slotW(x)*0.5,136-z);f=rmax(f,-s,9);
   f=rmax(f,-max(bduct(ay,z),x+430),8);double nx=noseX(ay,z);f=rmax(f,-max(lamp(ay,z),x-(nx+118)),3);}
  if(x>-560&&x<0&&ay<460){double tp=top(x,ay);double dp=96*pow(clampd((-40-x)/310,0,1),1.15);f=rmax(f,-max(hout(x,y),(tp-dp)-z),7);
   f=rmax(f,-max(max(ay-388,fabs(x+440)-110),max((tp-94)-z,z-(tp-15))),3);}
  if(x>-240&&x<300&&ay>660){double tp=top(x,ay);double u=(x+178)/70.0;double fl=floor(u),fr=u-fl;double q=flv(x,ay);if(q<30){double off=17*(1-fr)+1.0;f=rmax(f,-max(q,(tp-off)-z),1.6);
    double xs=-178+70*(fl+1);f=rmax(f,-max(q+6,max(fabs(x-(xs-20))-22,max(z-(tp-5),(tp-16)-z))),1);}}
  if(x>280&&x<1000&&z<760){double q=fex(x,z);if(q<40){double t=sstep5(420,945,x);double yf=mixd(720,side(min(x,960.0),z)+3,t);double under=ay-(side(x,z)-15);f=rmax(f,-max(max(q,yf-ay),min(exEdge(x,z),under)),5);}}
  if(x>1840&&x<2360&&z<800){double q=hin(x,z);if(q<40){double t=sstep5(1872,2130,x);double sd=side(x,z);double yf=sd+2-84*t;double ed=x-(2098+(z-470)*0.24);double under=ay-(sd-16);f=rmax(f,-max(max(q,yf-ay),min(ed,under)),5);}}
  if(x>1740&&x<1930&&z>770&&z<860&&ay>700)f=rmax(f,-max(dhan(x,z),(side(x,z)-20)-ay),4);
  if(x>2880){double tx=tailX(ay,z);f=rmax(f,-max(tailp(y,z),(tx-46)-x),5);f=rmax(f,-max(rvent(ay,z),2700-x),6);f=rmax(f,-max(diffc(y,z),2860-x),10);}
  return f;}
 double deep(double x,double y,double z,double hl)const{double d=-(hl+PT);if(fabs(y)>600&&z<800&&z>180){double e=-(hl+16.3);
   if(x>300&&x<1000&&fex(x,z)<3)d=max(-(hl+70),min(e,(742+(z-212)*0.16)-x));else if(x>1850&&x<2345&&hin(x,z)<3)d=max(-(hl+90),min(e,x-(xd1(z)+0.5)));}return d;}
 double skin(double x,double y,double z)const{return cuts(x,y,z,hull(x,y,z));}
 V3 hn(V3 p)const{F3 f=[this](double a,double b,double c){return hull(a,b,c);};return gradF(f,p,1).norm();}
 double onHull(double x,double z)const{double a=300,b=1100;for(int i=0;i<40;i++){double m=(a+b)/2;(hull(x,m,z)<0?a:b)=m;}return a;} // y на страната
 double topHull(double x,double y)const{double a=400,b=1300;for(int i=0;i<40;i++){double m=(a+b)/2;(hull(x,y,m)<0?a:b)=m;}return a;}
 double xsG(double x,double y)const{return x-S.pc(x)*y*y;}
 double belt(double x)const{return 872+1.0e-4*sq(max(0.0,x-1500));}
 double dlo(double x,double z)const{double zt=roofZ(x,570)-54;double zb=886+1.15e-4*sq(max(0.0,x-1500));return rmax((z-zt)*0.93,(zb-z)*0.97,14);}
 double wsh(double x,double y)const{double xs=xsG(x,y);double hw=mixd(690,528,sstep(1000,1560,x));return rmax(max(888-xs,xs-1520),fabs(y)-hw,34);}
 double lvr(double x,double y)const{double xs=xsG(x,y);return rmax(max(2080-xs,xs-2940),fabs(y)-yl(x),30);}
 double roofR(double x,double y)const{double xs=xsG(x,y);return rmax(max(1532-xs,xs-2068),fabs(y)-518,40);}
 double hoodEdge(double y)const{return 800+2.7e-4*y*y;}
 double xn(double y)const{return -600+1.0e-4*y*y;}
 double hoodR(double x,double y)const{return max(max(fabs(y)-slotY(x),xn(y)-x),x-hoodEdge(y));}
 double doorR(double x,double z)const{return max(max(xd0(z)-x,x-xd1(z)),max(z-belt(x),204-z));}
 vector<Part> parts(double q){vector<Part>P;const Vihren&C=*this;const Spec&S=this->S;double g=2.3;Keep K0;
  Box R{V3(-1000,-20,60),V3(3520,1060,1260)};
  auto lay=[=,&C](F3 reg,double r=2.4){double pt=C.PT;return F3([=,&C](double x,double y,double z){double rg=reg(x,y,z);if(rg>40)return rg;double hl=C.hull(x,y,z);if(hl>40)return hl;double dp=C.deep(x,y,z,hl);(void)pt;if(dp>40)return dp;double f=C.cuts(x,y,z,hl);f=rmax(f,dp,1.5);return rmax(f,rg+g,r);});};
  double H=3*q,HP=2.1*q,E=0.13;
  auto add=[&](string n,string nd,string m,F3 f,V3 a,V3 b,double h,bool mir,double e,Keep k=Keep()){P.push_back({n,nd,m,f,{a,b},h,mir,e,k,Mesh()});};
  auto mesh=[&](string n,string nd,string m,Mesh M,bool mir=false){P.push_back({n,nd,m,F3(),{},0,mir,0,Keep(),M});};
  auto pod=[](double x,double z){return ((x+352)+(z-420)*1.15)*0.66;};
  // --- боядисани панели
  add("nose","body","paint",lay([=,&C](double x,double y,double z){return max(fabs(y)-C.slotY(x),x-C.xn(y));}),V3(-1000,-640,60),V3(-540,640,680),HP,false,E);
  add("hood","hood","paint",lay([=,&C](double x,double y,double z){return max(C.hoodR(x,y),560-z);}),V3(-640,-740,520),V3(980,740,900),HP,false,E);
  add("bumper","body","paint",lay([=,&C](double x,double y,double z){return max(C.slotY(x)-y,pod(x,z));}),V3(-960,480,60),V3(-250,1040,720),HP,true,E);
  add("fender","body","paint",lay([=,&C](double x,double y,double z){double t=max(max(C.slotY(x)-y,-pod(x,z)),x-C.xd0(z));double ap=max(x-(C.hoodEdge(y)+14),z-1000.0);t=max(t,z>780?ap:-1e3);if(z>700)t=max(t,-(C.flv(x,y)-7)-2.25);return t;}),V3(-700,480,150),V3(1080,1040,900),HP,true,E);
  add("louvreF","body","paint",lay([=,&C](double x,double y,double z){return max(C.flv(x,y)-7-2.25,700-z);},0.4),V3(-200,690,700),V3(265,920,850),H*0.5,true,E*0.7);
  add("doorskin","door","paint",lay([=,&C](double x,double y,double z){return C.doorR(x,z);}),V3(860,600,180),V3(2080,1040,930),HP,true,E);
  add("quarter","body","paint",lay([=,&C](double x,double y,double z){double door=max(max(C.xd0(z)-x,x-C.xd1(z)),z-C.belt(x));double o=-door;o=max(o,(C.hoodEdge(y)+14)-x);double w=C.wsh(x,y);if(z>860&&x<1700)o=max(o,-(w-9));if(z>860)o=max(o,-(C.dlo(x,z)-9));o=max(o,C.xd0(z)-x);if(x<1015&&z>820)o=max(o,700-y);
     double xs=C.xsG(x,y);if(z>1000)o=max(o,-C.roofR(x,y));if(x>2000&&z>800)o=max(o,-C.lvr(x,y));if(x>2700)o=max(o,-max(2958-xs,y-600));
     o=max(o,-((3035+(z-420)*0.25)-x));o=max(o,184-z);return o;}),V3(780,-10,150),V3(3480,1060,1240),HP,true,E);
  add("decklid","body","paint",lay([=,&C](double x,double y,double z){double xs=C.xsG(x,y);return max(max(2958-xs,fabs(y)-600),700-z);}),V3(2850,-640,680),V3(3500,640,960),HP,false,E);
  add("rbumper","body","paint",lay([=,&C](double x,double y,double z){double a=(3035+(z-420)*0.25)-x;double xs=C.xsG(x,y);return max(a,-max(max(2958-xs,fabs(y)-600),700-z));}),V3(2900,-1060,150),V3(3500,1060,920),HP,false,E);
  add("roof","body","carbon",lay([=,&C](double x,double y,double z){return max(C.roofR(x,y),1000-z);}),V3(1450,-560,1020),V3(2140,560,1240),HP,false,E);
  // --- стъкла: само външната повърхност
  auto gl=[=,&C](F3 reg,double dep){return F3([=,&C](double x,double y,double z){double rg=reg(x,y,z);if(rg>40)return rg;double hl=C.hull(x,y,z);return max(max(hl+dep,-(hl+dep+30)),rg);});};
  auto outer=[=,&C](double dep){return Keep([=,&C](V3 p,V3 n){return fabs(C.hull(p.x,p.y,p.z)+dep)<0.7&&n.dot(C.hn(p))>0.7;});};
  F3 wsR=[=,&C](double x,double y,double z){return max(C.wsh(x,y),840-z);},dgR=[=,&C](double x,double y,double z){return max(C.dlo(x,z),x-1986);},qgR=[=,&C](double x,double y,double z){return max(C.dlo(x,z),2020-x);};
  auto Pz=[=,&C](double dep){return [=,&C](double x,double y){double a=600,b=1300;for(int i=0;i<44;i++){double m=(a+b)/2;(C.hull(x,y,m)<-dep?a:b)=m;}return V3(x,y,a);};};
  auto Py=[=,&C](double dep){return [=,&C](double x,double z){double a=250,b=1100;for(int i=0;i<44;i++){double m=(a+b)/2;(C.hull(x,m,z)<-dep?a:b)=m;}return V3(x,a,z);};};
  auto Nn=[&C](V3 p){return C.hn(p);};double gh=9*sqrt(q);
  auto lst=[&](string n,string nd,string mt,std::function<double(double,double)>rg,double u0,double u1,double v0,double v1,double h,std::function<V3(double,double)>ps,bool mir,double e){Mesh m=patch2D(rg,u0,u1,v0,v1,h,ps,Nn);m=simplifyMesh(m,e,0.5);mesh(n,nd,mt,m,mir);};
  lst("windshield","body","glass",[&C](double x,double y){return C.wsh(x,y)+30;},860,1720,-740,740,gh*1.5,Pz(3.5),false,0.25);
  lst("wsfrit","body","frit",[&C](double x,double y){double w=C.wsh(x,y);return max(w-9,-(w+30));},860,1720,-740,740,gh,Pz(3.5),false,0.12);
  lst("doorglass","door","glass",[&C](double x,double z){return max(C.dlo(x,z),x-1986)+17;},1000,2010,850,1160,gh*1.5,Py(3.5),true,0.25);
  lst("doorfrit","door","frit",[&C](double x,double z){double w=max(C.dlo(x,z)-9,x-1986);return max(w,-(max(C.dlo(x,z),x-1986)+17));},1000,2010,850,1160,gh*0.8,Py(3.5),true,0.12);
  lst("quarterglass","body","glass",[&C](double x,double z){return max(C.dlo(x,z),2020-x)+17;},2000,2560,850,1160,gh*1.5,Py(3.5),true,0.25);
  lst("quarterfrit","body","frit",[&C](double x,double z){double w=max(C.dlo(x,z)-9,1990-x);return max(w,-(max(C.dlo(x,z),2020-x)+17));},1985,2560,850,1160,gh*0.8,Py(3.5),true,0.12);
  // --- черна подкожа и всички дълбоки стени
  F3 lin=[=,&C](double x,double y,double z){double hl=C.hull(x,y,z);double d=-C.deep(x,y,z,hl)-3;if(d>30)return d;return max(d,C.cuts(x,y,z,hl)+0.7);};
  auto offs=[&C](V3 p){return fabs(-C.deep(p.x,p.y,p.z,C.hull(p.x,p.y,p.z))-3)<0.9;};
  add("liner","body","black",lin,R.a,R.b,H*1.6,true,E*3,Keep([=,&C](V3 p,V3 n){if(p.y<0)return false;bool of=offs(p);if(C.hoodR(p.x,p.y)<-14&&p.z>560&&p.z>C.top(p.x,p.y)-130)return false;if(!of)return true;if(p.x>800&&p.x<1700&&p.z>850&&C.wsh(p.x,p.y)<16)return false;if(p.z>870&&C.dlo(p.x,p.z)<14)return false;if(p.x>2000&&p.z>800&&C.lvr(p.x,p.y)<10)return false;if(C.doorR(p.x,p.z)<-34)return false;return true;}));
  add("hoodduct","hood","black",lin,V3(-640,-460,520),V3(20,460,800),H*1.2,false,E*2,Keep([=,&C](V3 p,V3 n){return !offs(p)&&C.hoodR(p.x,p.y)<-14&&p.z>C.top(p.x,fabs(p.y))-130;}));
  lst("cowl","body","satin",[&C](double x,double y){return max(max((C.hoodEdge(y)-30)-x,C.xsG(x,y)-900),fabs(y)-706);},740,1080,-735,735,gh,Pz(11),false,0.15);
  {Path w({V3(842,-60,0),V3(905,-20,0),V3(985,300,0),V3(1075,520,0)},10);for(auto&p:w.p)p.z=C.topHull(p.x,p.y)+9;mesh("wiper","body","satin",tube(w,6,8));Path b({V3(985,-190,0),V3(955,120,0),V3(1010,420,0),V3(1105,585,0)},12);for(auto&p:b.p)p.z=C.topHull(p.x,p.y)+3;mesh("wiperblade","body","rubber",tube(b,5,6));}
  lst("doornum","door","decal",[&C](double x,double z){return max(fabs(x-1385)-178,fabs(z-520)-122);},1200,1570,390,650,12,Py(-0.7),true,0.2);
  lst("banner","body","decal",[&C](double x,double y){double xs=C.xsG(x,y);return max(1428-xs,C.wsh(x,y)+3);},1400,1720,-640,640,12,Pz(2.6),false,0.2);
  // --- карбон отдолу
  auto xsp=[&S](double ay){return S.nose(min(ay,930.0))-66+(ay>930?(ay-930)*3.0:0);};
  add("splitter","body","carbon",[=,&S](double x,double y,double z){double ay=fabs(y);double a=rmax(max((xsp(ay)-x)*0.9,max(ay-994,x+388)),fabs(z-101)-8,6);double t=100+96*sstep(-860,-640,x);double f=rmax(max(max((xsp(ay)-x)*0.8,x+388),max(z-t,96-z)),fabs(ay-988)-5,3);return min(a,f);},V3(-1010,-1005,85),V3(-380,1005,205),H*0.9,false,E);
  mesh("rods","body","alu",tube(Path({V3(-948,330,104),V3(-893,330,388)}),5,10),true);
  auto yo=[&C](double x){return C.side(x,200)+40;};
  add("skirt","body","carbon",[=,&C](double x,double y,double z){double o=yo(x);double xr=max(404-x,x-2236);double a=rmax(max(max(y-o,780-y),xr),fabs(z-99)-7,5);double sd=C.side(x,196);double v=max(max(fabs(y-(sd-18))-8,xr),max(z-204,96-z));RPoly dummy;double hx=(fabs(x-1830)-84),hz=fabs(z-152)-38;v=max(v,-rmax(hx,hz,30));double t=98+128*sstep(2000,2200,x);double f=rmax(max(max(1990-x,x-2236),max(z-t,96-z)),fabs(y-(o-6))-4.5,3);return min(min(a,v),f);},V3(390,770,85),V3(2245,1080,235),H*0.9,true,E);
  add("exhaust","body","titan",[=](double x,double y,double z){double ax=0.40,ay=0.9165;double u=(x-1830)*ax+(y-885)*ay,v=(x-1830)*ay-(y-885)*ax;double e=(hypot(v/66,(z-152)/29)-1)*29;return rmax(fabs(e)-2.6,max(u-46,-u-130),2);},V3(1690,700,110),V3(1960,960,195),H*0.7,true,E*0.8);
  mesh("floor","body","black",[&]{Mesh m;auto Y=[&](double x){return x<400||x>2236?540.0:800.0;};vector<double>xs{-640,399.9,400.1,2235.9,2236.1,2880};for(size_t i=0;i+1<xs.size();i++){double a=xs[i]+0.01,b=xs[i+1]-0.01,y=Y((a+b)/2);uint32_t o=m.p.size();for(int s=0;s<2;s++){double z=s?103:97;V3 n(0,0,s?1:-1);for(auto&p:{V3(a,-y,z),V3(b,-y,z),V3(b,y,z),V3(a,y,z)}){m.p.push_back(p);m.n.push_back(n);}}uint32_t t[12]={o,o+2,o+1,o,o+3,o+2,o+4,o+5,o+6,o+4,o+6,o+7};m.idx.insert(m.idx.end(),t,t+12);}return m;}());
  auto zd=[](double x){return 104+214*pow(clampd((x-2860)/600,0,1.05),1.45);};
  add("diffuser","body","carbon",[=](double x,double y,double z){double ay=fabs(y),d=zd(x);double sl=0.88;double pl=rmax(max(max(2862-x,x-3466),ay-706),fabs(z-d)*sl-4,3);double lo=100+0.235*(x-2900);double xr=max(2900-x,x-(3466-(d-z)*0.42));double fin=1e9;for(double yy:{0.0,235.0,470.0,702.0}){fin=min(fin,rmax(max(xr,max(z-d,lo-z)),fabs(ay-yy)-3.6,2.5));}return min(pl,fin);},V3(2850,-720,85),V3(3480,720,345),H*0.9,false,E);
  // --- крило
  auto dip=[](double y){return -34*exp(-sq(y/360))+16*pow(fabs(y)/872,4);};
  add("wing","body","carbon",[=](double x,double y,double z){double zz=z-dip(y);auto el=[&](double x0,double z0,double a,double c,double th,double cm){double dx=x-x0,dz=zz-z0;return foil(dx*cos(a)+dz*sin(a),-dx*sin(a)+dz*cos(a),c,th,cm);};double f=min(el(3112,1200,0.12,322,0.105,0.055),el(3416,1262,0.50,128,0.10,0.05));return max(f,fabs(y)-870);},V3(3095,-875,1130),V3(3545,875,1360),H*0.85,false,E*0.8);
  RPoly ep({{3062,1120},{3108,1262},{3390,1352},{3552,1352},{3552,1150},{3430,1070},{3160,1062}},20),eph({{3300,1092},{3420,1098},{3492,1150},{3492,1172},{3330,1130}},9);
  add("endplate","body","carbon",[=](double x,double y,double z){return rmax(max(ep(x,z),-eph(x,z)),fabs(y-873)-3.8,2.6);},V3(3050,860,1050),V3(3565,885,1365),H*0.8,true,E*0.8);
  RPoly st({{3148,838},{3352,838},{3322,935},{3296,1050},{3345,1228},{3182,1196},{3196,1050},{3176,935}},14);
  add("strut","body","alu",[=,&C](double x,double y,double z){double h1=hypot(x-3250,z-930)-34,h2=hypot(x-3247,z-1018)-27,h3=hypot(x-3252,z-1098)-25;double d=max(st(x,z),-min(h1,min(h2,h3)));double a=rmax(d,fabs(y-285)-5.5,2.5);double hl=C.hull(x,y,z);double ft=rmax(max(hl-7,-hl-8),rmax(fabs(x-3250)-108,fabs(y-285)-36,16),2);for(double bx:{3165.0,3335.0})for(double by:{263.0,307.0}){double c=hypot(x-bx,y-by)-9;ft=min(ft,rmax(c,hl-13,2));}return min(a,ft);},V3(3125,240,800),V3(3370,330,1235),H*0.7,true,E*0.7);
  // --- щори на задното стъкло
  add("louvres","body","satin",[=,&C](double x,double y,double z){double xs=C.xsG(x,y);int i=clampd(floor((xs-2085)/143),0,5);double f=1e9;for(int k=i;k<=min(i+1,5);k++){double xe=2085+143*(k+1);double xr=xe+S.pc(xe)*y*y;double zt=C.roofZ(xr,y)-3;double zz=zt+(xe-xs)*0.075;f=min(f,rmax(max(xs-xe,(xe-172)-xs),fabs(z-zz)-3.6,2.6));}return max(f,fabs(y)-(C.yl(x)-3));},V3(2050,-520,840),V3(3010,520,1190),H*0.9,false,E);
  // --- огледала
  add("mirror","door","carbon",[=](double x,double y,double z){double yy=y-928,zz=z-(966+0.06*yy),xx=x-1108;double a=pow(pow(fabs(yy)/112,2.8)+pow(fabs(zz)/54,2.8)+pow(fabs(min(xx,0.0))/98,2.3),1/2.6)-1;double sh=max(a*54,xx-30);double in=max((a+0.075)*54,16-xx);double f=rmax(sh,-in,3);V3 p(x,y,z);double t=clampd((y-742)/110,0,1);double ax=1150-34*t,az=886+46*t*t+10*t;double arm=max((hypot((x-ax)/34,(z-az)/9)-1)*9,max(738-y,y-856));return smin(f,arm,14);},V3(990,730,860),V3(1200,1050,1040),H*0.7,true,E*0.8);
  mesh("mirrorglass","door","mirror",[&]{Mesh m;m.p.push_back(V3(1124,928,966));m.n.push_back(V3(1,0,0));int N=40;for(int i=0;i<N;i++){double a=2*M_PI*i/N,c=cos(a),s=sin(a);double r=pow(pow(fabs(c)/103,2.8)+pow(fabs(s)/49.5,2.8),-1/2.8);m.p.push_back(V3(1124,928+r*c,966+r*s+0.06*r*c));m.n.push_back(V3(1,0,0));}for(int i=0;i<N;i++){uint32_t t[3]={0,(uint32_t)(1+i),(uint32_t)(1+(i+1)%N)};m.idx.insert(m.idx.end(),t,t+3);}return m;}(),true);
  // --- фарове: линията е билото на Вихрен и Кутело
  auto lp=[&](double t,double up){double y=mixd(664,934,t),z=mixd(470,556,t)+up+10*sin(M_PI*t);return V3(C.noseX(y,z)+24,y,z);};
  {vector<std::pair<double,double>>k{{0,0},{.10,1},{.17,14},{.235,50},{.30,22},{.345,16},{.40,36},{.47,6},{.56,0},{1,0}};Path r;for(size_t i=0;i+1<k.size();i++){int n=i+2==k.size()?12:4;for(int j=0;j<n;j++){double u=(double)j/n;r.p.push_back(lp(mixd(k[i].first,k[i+1].first,u),mixd(k[i].second,k[i+1].second,u)));}}r.p.push_back(lp(1,0));mesh("drl","body","ledW",tube(r,4.6,8),true);}
  for(int k=0;k<2;k++){V3 c=lp(k?0.80:0.60,k?36:38);c.x+=14;double r=k?25:28;auto pr=[&](vector<P2>v,string mt,string n){Mesh m=lathe(v,36,V3(0,0,0));xform(m,[&](V3 p){return V3(c.x-p.y,c.y+p.x,c.z+p.z);},[&](V3 p){return V3(-p.y,p.x,p.z);});for(size_t i=0;i+2<m.idx.size();i+=3){V3 a=m.p[m.idx[i]],b=m.p[m.idx[i+1]],d=m.p[m.idx[i+2]];if((b-a).cross(d-a).dot(m.n[m.idx[i]])<0)std::swap(m.idx[i+1],m.idx[i+2]);}mesh(n+std::to_string(k),"body",mt,m,true);};
   pr({{r+7,-60},{r+7,4},{r+5,7},{r+1,7},{r,3},{r,-10}},"alu","projring");pr({{0,17},{r*0.3,16},{r*0.6,12.5},{r*0.85,6.5},{r,0}},"beam","projlens");}
  {auto rb=[](double y,double z){double u=z-(470+(y-664)*0.32);double t=fmod(u+600,11.0)/11;return t<0.5?t*2:2-2*t;};auto Lx=[=,&C](double y,double z){double e=C.lamp(y,z);double w=sstep(-1.0,-13.0,e);return V3(C.noseX(y,z)+mixd(9,78,w)+5.5*rb(y,z)*w,y,z);};
   Mesh m=patch2D([&C](double y,double z){return C.lamp(y,z)+0.4;},635,970,435,630,3.2*sqrt(q),Lx,[&](V3 p){V3 a=Lx(p.y+0.8,p.z)-Lx(p.y-0.8,p.z),b=Lx(p.y,p.z+0.8)-Lx(p.y,p.z-0.8);V3 n=a.cross(b).norm();return n.x>0?-n:n;});m=simplifyMesh(m,0.25,0.3,0.3);mesh("lamphouse","body","darkchrome",m,true);}
  {auto Px=[&C](double y,double z){double a=-960,b=-300;for(int i=0;i<44;i++){double m=(a+b)/2;(C.hull(m,y,z)<-2?b:a)=m;}return V3(b,y,z);};lst("lamplens","body","lens",[&C](double y,double z){return C.lamp(y,z)+2.5;},635,970,435,630,gh*0.6,Px,true,0.12);}
  // --- стопове и заден панел
  auto tp=[&](double t,double up,double dep){double y=mixd(556,796,t),z=mixd(668,690,t)+up;return V3(C.tailX(y,z)-dep,y,z);};
  {vector<std::pair<double,double>>k{{0,0},{.12,0},{.20,16},{.29,66},{.37,28},{.42,20},{.49,46},{.57,4},{.64,0},{1,0}};Path r;for(size_t i=0;i+1<k.size();i++){int n=i+2==k.size()?8:4;for(int j=0;j<n;j++){double u=(double)j/n;r.p.push_back(tp(mixd(k[i].first,k[i+1].first,u),mixd(k[i].second,k[i+1].second,u),16));}}r.p.push_back(tp(1,0,16));mesh("taillight","body","ledR",tube(r,7,8),true);}
  add("tailhouse","body","redlens",[=,&C](double x,double y,double z){double tx=C.tailX(y,z);return max(max(C.tailp(y,z)+7,520-y),max((tx-40)-x,x-(tx-33)));},V3(3150,505,570),V3(3440,850,830),H,true,E,Keep([](V3 p,V3 n){return n.x>0.3;}));
  mesh("tailmesh","body","satin",hexMesh(-520,520,590,816,21,4.2,7,[&](double u,double v){return C.tailp(u,v)<-4&&fabs(u)<517;},[&](double u,double v){return V3(C.tailX(fabs(u),v)-24,u,v);},V3(1,0,0)));
  add("letters","body","alu",[=,&C](double x,double y,double z){double tx=C.tailX(fabs(y),z)-24;return rmax(C.txt.at(y*0.74,(z-703)*0.74)/0.74,max(tx-4-x,x-tx-7),0.8);},V3(3360,-150,655),V3(3410,150,751),H*0.35,false,E*1.1);
  mesh("mouthmesh","body","satin",hexMesh(-530,530,100,392,25,4.6,8,[&](double u,double v){return C.mouth(u,v)<-3;},[&](double u,double v){return V3(S.nose(fabs(u))+128+(v-240)*0.16,u,v);},V3(-1,0,0)));
  {Mesh r;for(int i=0;i<46;i++){double z=112+i*6.2,x=-560+(z-240)*0.2;uint32_t o=r.p.size();V3 n=V3(-1,0,0.45).norm();for(auto&p:{V3(x,-480,z),V3(x,480,z),V3(x+3,480,z+4.6),V3(x+3,-480,z+4.6)}){r.p.push_back(p);r.n.push_back(n);}uint32_t t[6]={o,o+2,o+1,o,o+3,o+2};r.idx.insert(r.idx.end(),t,t+6);}mesh("radiator","body","rad",r);}
  add("ductblades","body","carbon",[=,&C](double x,double y,double z){double f=1e9;for(double zz:{215.0,275.0,335.0})f=min(f,fabs(z-zz-(x+780)*0.12)-3.2);double nx=C.noseX(y,z);return rmax(max(max(C.bduct(y,z)-3,nx+26-x),x-(nx+120)),f,2.4);},V3(-840,670,150),V3(-540,885,410),H*0.8,true,E);
  add("houtblades","hood","carbon",[=,&C](double x,double y,double z){double f=1e9;double tp=C.top(x,fabs(y));for(int i=0;i<3;i++){double x0=-318+i*78+2.6e-4*y*y;double u=x-x0,v=z-(tp-34);double a=-0.55;double s=u*cos(a)+v*sin(a),t=-u*sin(a)+v*cos(a);f=min(f,rmax(fabs(s)-30,fabs(t-0.004*s*s)-3,2.4));}return max(f,max(C.hout(x,y)+1,z-tp+2));},V3(-400,-410,600),V3(-60,410,780),H*0.8,false,E);
  add("vanes","body","carbon",[=,&C](double x,double y,double z){double f=1e9;for(double zz:{318.0,430.0,542.0})f=min(f,fabs(z-zz-(x-560)*0.10)-3.4);double sd=C.side(x,z);return rmax(max(max(C.fex(x,z)+4,y-(sd-20)),max(max(455-x,x-815),(740+0.15*(x-455))-y)),f,2.4);},V3(440,700,260),V3(830,960,600),H*0.8,true,E);
  // --- дребни
  {V3 p0(2352,-1,0);double y0=0;for(double y=560;y<900;y+=1){double z=C.topHull(2352,y);V3 n=C.hn(V3(2352,y,z));if(n.z>0.74&&y>720){y0=y;break;}}if(y0==0)y0=770;double z0=C.topHull(2352,y0);p0=V3(2352,y0,z0);V3 n=C.hn(p0);Mesh c=lathe({{62,-4},{62,4},{58,6.5},{52,6.5},{50,3},{47,3},{45,7},{41,9},{0,10.5}},48,V3(0,0,0));V3 a=n.cross(V3(1,0,0)).norm(),b=n.cross(a);auto T=[&](V3 p){return a*p.x+n*p.y+b*p.z;};xform(c,[&](V3 p){V3 r=T(p)+p0;r.y=-r.y;return r;},[&](V3 p){V3 r=T(p);r.y=-r.y;return r;});for(size_t i=0;i+2<c.idx.size();i+=3){V3 u=c.p[c.idx[i]],v=c.p[c.idx[i+1]],w=c.p[c.idx[i+2]];if((v-u).cross(w-u).dot(c.n[c.idx[i]])<0)std::swap(c.idx[i+1],c.idx[i+2]);}mesh("fuelcap","body","alu",c);}
  add("latch","hood","satin",[=,&C](double x,double y,double z){double hl=C.hull(x,y,z);double d=rmax(fabs(x+520)-46,fabs(y-392)-17,16);double e=rmax(fabs(x+520)-30,fabs(y-392)-8,7);return min(rmax(max(d,-e),fabs(hl)-2.2,1.2),max(e+1.5,fabs(hl)-1.0));},V3(-580,360,540),V3(-460,425,720),H*0.45,true,E*0.6);
  add("handle","door","carbon",[=,&C](double x,double y,double z){double s=C.side(x,z);return rmax(max(C.dhan(x,z)+3.2,x-1868),fabs(y-(s-5))-3,2);},V3(1760,740,780),V3(1880,960,845),H*0.6,true,E*0.7);
  mesh("towF","body","strap",tube(Path({V3(-905,-400,150),V3(-985,-402,146),V3(-1012,-400,168),V3(-985,-398,190),V3(-905,-400,186)},8),8,8));
  mesh("towR","body","strap",tube(Path({V3(3330,470,360),V3(3440,470,356),V3(3468,470,378),V3(3440,470,400),V3(3330,470,396)},8),8,8));
  add("rainlight","body","ledR2",[=](double x,double y,double z){return rbox(x-3392,y,z-352,16,46,30,8);},V3(3370,-50,315),V3(3412,50,388),H*0.8,false,E);
  mesh("diffmesh","body","satin",hexMesh(-690,690,262,452,21,4.2,7,[&](double u,double v){return C.diffc(u,v)<-3;},[&](double u,double v){return V3(3322-2.4e-5*u*u,u,v);},V3(1,0,0)));
  mesh("diffback","body","black",[&]{Mesh m;for(auto&p:{V3(3296,-692,220),V3(3296,692,220),V3(3296,692,452),V3(3296,-692,452)}){m.p.push_back(p);m.n.push_back(V3(1,0,0));}m.idx={0,1,2,0,2,3};return m;}());
  return P;}
};
inline Mesh buildPart(Part&p,bool simp){Mesh m;if(!p.f)return p.pre;m=polygonize(p.f,p.b,p.h,p.h>4?4.2:1.5);if(p.keep){Mesh r;r.p=m.p;r.n=m.n;vector<char>k(m.p.size());
  #pragma omp parallel for schedule(dynamic,512)
  for(size_t i=0;i<m.p.size();i++)k[i]=p.keep(m.p[i],m.n[i]);
  for(size_t i=0;i+2<m.idx.size();i+=3)if(k[m.idx[i]]&&k[m.idx[i+1]]&&k[m.idx[i+2]]){r.idx.push_back(m.idx[i]);r.idx.push_back(m.idx[i+1]);r.idx.push_back(m.idx[i+2]);}m=simp?r:simplifyMesh(r,0.0001);}
 if(p.mir&&(p.name=="paint"||p.name=="paint2"||(p.name=="liner"&&p.h>6)))for(size_t i=0;i<m.p.size();i++)if(m.p[i].y<0){m.p[i].y=0;m.n[i].y=0;m.n[i]=m.n[i].norm();}
 if(simp)m=simplifyMesh(m,p.err);return m;}
