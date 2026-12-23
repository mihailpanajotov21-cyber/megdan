// Характер на всяка кола: отвори, светлини, крило, джанти
#pragma once
#include "gcar.hpp"
inline WheelSpec WS(const Spec&s,bool r,int st,int n,double tw,double dish){WheelSpec w;w.R=r?s.rr:s.rf;w.W=r?s.wr:s.wf;w.rim=w.R-(w.R<330?98:92);w.style=st;w.N=n;w.tw=tw;w.dish=dish;w.rear=r;w.disc=min(190.0,w.rim-58);w.calA=r?M_PI-0.25:0.30;w.det=1;return w;}
struct Car{GSpec g;Feat f;};
#include "super.hpp"
inline Car mk(const string&id){Car c;Feat&f=c.f;if(superCar(id,c))return c;auto wh=[&](int st,int n,double tw,double d){f.wf=WS(c.g.s,false,st,n,tw,d);f.wr=WS(c.g.s,true,st,n,tw,d);};
 if(id=="krivets"){c.g=krivets();wh(4,7,0,44);
  f.fc={{RPoly({{-600,40},{600,40},{520,232},{-520,232}},28),420},{RPoly({{650,96},{872,96},{888,286},{700,250}},22),380}};
  f.lamps={{RPoly({{590,376},{862,432},{886,506},{628,452}},8),70,{{{650,404},{676,444}},{{722,420},{748,462}},{{794,436},{820,480}}},{},5.5}};
  f.sc={{RPoly({{1440,640},{1700,430},{1990,372},{1990,716},{1790,722}},26),1440,1790,118,1700,0.16,true},{RPoly({{400,232},{424,600},{640,622},{616,232}},18),640,400,84,372,0.12,false}};
  f.tc={{RPoly({{-560,170},{-500,430},{-300,455},{-340,210}},18),-300,-560,74}};
  f.hasTail=true;f.tailp=RPoly({{-880,806},{880,806},{812,590},{-812,590}},26);for(double y:{560.0,640.0,720.0})f.tails.push_back({{y,640},{y+34,760}});f.tailR=8;
  f.rc={{RPoly({{-560,470},{560,470},{500,560},{-500,560}},20),60},{RPoly({{770,220},{900,220},{920,500},{800,520}},20),500}};f.pipes={V3(120,700,-10)};f.pipeR=54;
  f.w0=430;f.w1=1090;f.d0=700;f.d1=1720;f.b0=1400;f.b1=1440;f.zb0=2.0e-4;f.r0=1720;f.r1=2760;f.ry=0.70;f.rtype=2;f.slats=5;f.wing={1,3010,1010,270,820,0.14,300,150,150,false,"carbon"};f.split=58;f.mirX=640;f.seat=V3(1150,-350,232);
  f.two=[](double x,double y,double z){return max(z-(300+0.02*x),420-x);};f.seamS={{{470,800},{420,640},{560,300},{1300,250},{1480,420},{1440,700},{1500,830}}};f.seamT={{{330,0},{250,380},{-120,520},{-560,560}}};}
 else if(id=="trakia"){c.g=trakia();wh(1,10,0.05,50);
  f.fc={{RPoly({{-440,150},{440,150},{560,330},{-560,330}},66),360},{RPoly({{690,150},{850,150},{860,300},{700,300}},40),300}};
  f.lamps={{RPoly({{520,468},{858,512},{900,560},{880,582},{540,528}},8),80,{{{548,498},{700,520},{880,556}}},{V3(650,520,20),V3(760,534,20)},4}};
  f.tc={{RPoly({{-160,250},{-160,330},{430,372},{430,292}},16),430,-160,54}};
  for(int i=0;i<4;i++){double x=470+i*92;f.sc.push_back({RPoly({{x,300},{x+30,640},{x+96,650},{x+66,300}},12),x+92,x,52,x-24-0.0882*300,0.0882,false});}
  f.hasTail=true;f.tailp=RPoly({{-640,690},{640,690},{560,520},{-560,520}},40);f.tails={{{170,612},{360,622},{560,640}}};f.tailR=8;f.pipes={V3(330,400,-20),V3(440,404,-26)};f.pipeR=42;
  f.w0=930;f.w1=1560;f.d0=1240;f.d1=2540;f.b0=2060;f.b1=2100;f.zb0=1.0e-4;f.r0=2160;f.r1=3300;f.ry=0.74;f.rtype=0;f.wing={1,3560,872,190,600,0.10,360,0,0,false,"paint"};f.split=40;f.mirX=1150;f.seat=V3(1830,-365,255);
  f.seamS={{{960,850},{930,640},{960,260},{1900,230},{2030,520},{2100,860}}};f.seamT={{{880,0},{880,420},{700,610},{-200,560},{-700,520},{-740,0}}};f.dt=48;}
 else if(id=="petrohan"){c.g=petrohan();wh(5,9,0,30);f.wf.dish=f.wr.dish=20;
  f.fc={{RPoly({{-470,300},{470,300},{430,470},{-430,470}},24),200},{RPoly({{590,280},{800,280},{800,430},{600,430}},24),180}};
  f.lamps={{RPoly({{600,560},{850,560},{862,672},{612,680}},16),70,{{{628,584},{628,656}},{{836,584},{842,648}}},{V3(700,618,34),V3(780,616,24)},6}};
  f.tc={{RPoly({{-420,-330},{-420,330},{-180,270},{-180,-270}},22),-180,-420,64}};
  f.w0=690;f.w1=1270;f.d0=900;f.d1=2640;f.b0=1690;f.b1=1750;f.zb0=0;f.db=20;f.dt=60;f.r0=2700;f.r1=2960;f.ry=0.80;f.rtype=0;f.skirt=true;f.diff=false;f.mirX=960;f.seat=V3(1560,-350,395);
  f.wing={1,2560,1424,250,600,0.16,430,120,110,true,"carbon"};f.tails={{{760,640},{772,860}},{{826,640},{832,840}}};f.tailR=11;f.pipes={V3(-1,0,0)};f.pipes.clear();f.pipes={V3(520,330,0)};f.pipeR=48;
  f.two=[](double x,double y,double z){return z-(470+0.22*(x-400)+0.0*y);};f.seamS={{{640,890},{600,700},{620,300},{1560,290},{1700,560},{1720,915}}};f.seamT={{{600,0},{600,420},{420,620},{-420,560},{-640,520}}};
  f.extra=[](GCar&C,vector<Part>&P,double q){Mesh a,b,l;for(double y:{-420.0,-150.0,150.0,420.0}){V3 o(-842,y,690);append(a,latheDir({{40,-60},{84,-20},{86,16},{80,20},{78,14}},26,o,V3(-1,0,0.03)));append(l,latheDir({{78,14},{50,24},{0,28}},24,o,V3(-1,0,0.03)));append(b,tube(Path({V3(-800,y,690),V3(-720,y,560)}),12,8));}P.push_back({"pods","body","black",F3(),{},0,false,0,Keep(),a});P.push_back({"podl","body","beamY",F3(),{},0,false,0,Keep(),l});P.push_back({"podb","body","satin",F3(),{},0,false,0,Keep(),b});
   Mesh m;for(double x:{440.0,2976.0})append(m,bbox(V3(x,800,206),V3(5,160,130),2,[](V3 p){return rotAx(p,'y',0.12);}));P.push_back({"flaps","body","strap",F3(),{},0,true,0,Keep(),m});
   P.push_back({"scoop","body","paint2",[&C](double x,double y,double z){double t=C.roofZ(x,y);double h=74*sstep(1390,1330,1390+(1390-x))*0+70*(1-sstep(1420,1960,x));double d=rmax(max(1330-x,x-1980),max(fabs(y)-210+0.05*(x-1330),z-(t+h)),16);d=max(d,t-20-z);return rmax(d,-max(max(fabs(y)-186,z-(t+h-13)),max(t+4-z,x-1500)),2);},{V3(1310,-230,1290),V3(2000,230,1440)},6*q,false,0.6,Keep(),Mesh()});
   P.push_back({"bumperbar","body","alu",F3(),{},0,false,0,Keep(),tube(Path({V3(-700,-560,250),V3(-838,-420,262),V3(-850,0,266),V3(-838,420,262),V3(-700,560,250)},6),20,10)});};}
 else if(id=="donka"){c.g=donka();wh(2,12,0,40);
  f.fc={{RPoly({{-300,190},{300,190},{250,318},{-250,318}},44),300},{RPoly({{500,170},{640,170},{640,290},{510,290}},44),260}};
  f.lamps={{RPoly({{470,380},{700,360},{716,530},{520,552}},62),52,{},{V3(560,462,42),V3(652,444,37)},4}};
  f.sc={{RPoly({{1290,620},{1560,470},{1770,430},{1770,650},{1640,690}},24),1290,1640,80,1545,0.16,true}};f.tc={{RPoly({{-520,-190},{-520,190},{-330,160},{-330,-160}},24),-330,-520,50}};
  f.hasTail=true;f.tailp=RPoly({{-740,742},{740,742},{700,420},{-700,420}},60);f.tailDep=60;f.w0=480;f.w1=1010;f.wm=26;f.d0=700;f.d1=1560;f.b0=1180;f.b1=1206;f.zb0=1.0e-4;f.dt=44;f.r0=1500;f.r1=2420;f.ry=0.92;f.rtype=1;f.slats=7;f.split=0;f.skirt=false;f.diff=false;f.mirX=560;f.seat=V3(1080,-260,196);
  f.two=[](double x,double y,double z){return x+560;};f.seamS={{{520,700},{470,560},{520,260},{1180,240},{1300,420},{1320,740}}};
  f.extra=[](GCar&C,vector<Part>&P,double q){Mesh t,b,r;for(double y:{70.0,170.0})for(int s=-1;s<=1;s+=2){V3 o(3020,s*y,600);append(t,tube(Path({V3(2860,s*y*0.8,560),V3(2960,s*y,570),V3(3040,s*y,600),V3(3180,s*y,660)},6),36,16,false));append(b,latheDir({{32,0},{0,0}},14,V3(3150,s*y,646),V3(0.92,0,0.39)));(void)o;}P.push_back({"horns","body","alu",F3(),{},0,false,0,Keep(),t});P.push_back({"hornb","body","black",F3(),{},0,false,0,Keep(),b});
   Mesh a;for(int s=-1;s<=1;s+=2)for(int k=0;k<2;k++){V3 o(C.tailX(k?500:612,0+606)+4-34,s*(k?500:612),606);append(a,latheDir({{46,-30},{46,0},{40,6},{0,10}},24,o,V3(1,0,0)));}P.push_back({"rounds","body","ledR",F3(),{},0,false,0,Keep(),a});
   P.push_back({"cap","body","alu",F3(),{},0,false,0,Keep(),latheDir({{58,-6},{58,10},{44,16},{40,26},{0,28}},28,V3(470,-560,C.Zh(470,560)),V3(0,-0.25,1))});};}
 else if(id=="tok"){c.g=tok();wh(7,5,0.32,26);
  f.fc={{RPoly({{-600,40},{600,40},{540,196},{-540,196}},24),260},{RPoly({{720,190},{800,190},{850,420},{770,420}},26),420}};
  f.lamps={{RPoly({{230,470},{880,496},{900,520},{890,532},{230,512}},7),46,{{{250,491},{560,500},{885,514}}},{},6}};f.sc={{RPoly({{440,250},{500,600},{760,560},{700,280}},20),760,440,90,372,0.17,false}};
  f.tails={{{190,664},{430,668},{640,672},{800,660}}};f.tailR=8;f.w0=230;f.w1=1500;f.wm=20;f.d0=620;f.d1=2420;f.b0=1840;f.b1=1868;f.zb0=1.0e-4;f.dt=40;f.r0=1560;f.r1=2900;f.ry=0.80;f.rtype=0;f.split=34;f.mirX=560;f.seat=V3(1430,-350,270);
  f.two=[](double x,double y,double z){return max(z-(330+0.03*x),0.0-x);};f.seamS={{{560,850},{520,640},{600,300},{1700,260},{1840,520},{1860,880}}};f.seamT={{{160,0},{90,330},{-300,520},{-640,480}}};}
 else if(id=="glarus"){c.g=glarus();c.g.s.twin=86;wh(0,16,0.10,48);
  f.fc={{RPoly({{-500,60},{500,60},{430,300},{-430,300}},36),340},{RPoly({{640,150},{840,150},{860,330},{690,316}},30),340}};
  f.lamps={{RPoly({{590,430},{860,462},{912,520},{870,560},{620,512}},10),80,{{{612,462},{660,506},{712,520},{752,500},{772,486},{800,512},{846,530},{890,522}}},{V3(716,476,18)},5}};
  f.sc={{RPoly({{1500,620},{1780,470},{1990,430},{1990,690},{1850,700}},24),1500,1840,92,1748,0.16,true}};f.tc={{RPoly({{-420,-300},{-420,300},{-190,240},{-190,-240}},22),-190,-420,66}};
  f.hasTail=true;f.tailp=RPoly({{-820,790},{820,790},{760,590},{-760,590}},30);f.tails={{{470,640},{520,700},{580,716},{626,690},{650,672},{684,704},{736,722},{784,706}}};f.tailR=7.5;f.pipes={V3(110,410,0)};f.pipeR=50;f.rc={{RPoly({{-300,320},{300,320},{260,500},{-260,500}},30),120}};
  f.open=true;f.openp=RPoly({{1010,-560},{1010,560},{1560,640},{1700,600},{1700,-600},{1560,-640}},90);f.openz=360;f.split=60;f.splitMat="beak";f.mirX=1010;f.seat=V3(1450,-350,262);
  f.two=[](double x,double y,double z){return max((716+0.030*(x-1100))-z,1180-x);};
  f.seamS={{{980,850},{940,640},{980,260},{1560,250},{1640,480},{1620,840}}};f.seamT={{{880,0},{870,420},{700,600},{-300,540},{-600,500}}};
  f.extra=[](GCar&C,vector<Part>&P,double q){Mesh g=patch2D([](double u,double v){return rmax(max(fabs(u)-640,-v),v-(150-2.0e-4*u*u),30);},-660,660,-4,160,16*q,[&](double u,double v){double x=930+2.6e-4*u*u;return V3(x+v*0.95,u*(1-v*0.0006),C.Zh(x,u)+v*0.62-6);},[](V3 p){return V3(-0.55,0,0.83).norm();});P.push_back({"screen0","body","glass",F3(),{},0,false,0,Keep(),g});
   Mesh h;for(int s=-1;s<=1;s+=2)append(h,tube(Path({V3(1700,s*250,840),V3(1716,s*256,1010),V3(1722,s*300,1064),V3(1722,s*440,1064),V3(1716,s*484,1010),V3(1700,s*490,840)},6),19,10));P.push_back({"hoops","body","alu",F3(),{},0,false,0,Keep(),h});
   P.push_back({"dash0","body","alcantara",[](double x,double y,double z){return rbox(x-1040-1.5e-4*y*y,y,z-740,70,560,70,40);},{V3(950,-580,650),V3(1190,580,830)},9*q,false,0.8,Keep(),Mesh()});};}
 else if(id=="smyana"){c.g=smyana();wh(6,18,0,20);
  f.fc={{RPoly({{-520,40},{520,40},{500,150},{-500,150}},20),300}};f.lamps={{RPoly({{650,430},{905,430},{905,640},{680,640}},34),80,{},{V3(728,582,36),V3(832,582,36),V3(728,488,36),V3(832,488,36)},4,"beamY"}};
  f.sc={{RPoly({{420,150},{450,560},{780,560},{780,150}},20),780,430,150,372,0.06,false}};f.w0=330;f.w1=1230;f.wm=16;f.d0=760;f.d1=1560;f.zb0=0;f.db=70;f.dt=40;f.r0=1560;f.r1=2500;f.ry=0.8;f.rtype=1;f.slats=9;f.split=30;f.skirt=true;f.mirX=560;f.seat=V3(1300,0,180);
  f.rc={{RPoly({{-820,240},{820,240},{820,560},{-820,560}},40),260}};f.tails={{{880,330},{880,600}},{{920,330},{920,590}}};f.tailR=9;f.wing={1,3380,1010,330,930,0.12,0,240,430,true,"carbon"};
  f.two=[](double x,double y,double z){auto b=[&](double c,double w){return fabs(x-c-0.0*z)-w;};return min(b(640,55),min(b(2380,55),max(fabs(z-470)-42,fabs(x-1500)-900)));};f.twoMat="reflex";
  f.extra=[](GCar&C,vector<Part>&P,double q){RPoly f({{1420,940},{1640,1060},{3560,1090},{3640,1050},{3600,640},{2300,720}},30);P.push_back({"fin","body","paint",[=](double x,double y,double z){return rmax(f(x,z),fabs(y)-9-0.0*x,4);},{V3(1400,-16,620),V3(3660,16,1110)},6*q,false,0.6,Keep(),Mesh()});
   Mesh s;P.push_back({"snork","body","black",[](double x,double y,double z){double d=rmax(rmax(fabs(y)-96,fabs(z-1052)-52,30),max(1270-x,x-1760),10);d=rmax(d,-max(rmax(fabs(y)-84,fabs(z-1052)-41,24),x-1500),2);return d;},{V3(1250,-110,980),V3(1780,110,1120)},6*q,false,0.7,Keep(),Mesh()});
   Mesh b;for(int i=0;i<3;i++)append(b,bbox(V3(1330+i*54,0,1120),V3(16,60-i*4,16),4));P.push_back({"beacon","body","beamY",F3(),{},0,false,0,Keep(),b});};}
 else if(id=="sharkolia"){c.g=sharkolia();wh(1,5,0,64);
  f.fc={{RPoly({{-800,560},{800,560},{790,712},{-790,712}},30),110},{RPoly({{-640,20},{640,20},{560,392},{-560,392}},30),260},{RPoly({{700,220},{850,220},{860,400},{712,400}},30),240}};
  f.sc={{RPoly({{440,420},{462,660},{560,664},{538,420}},10),556,440,46,392,0.09,false},{RPoly({{566,420},{588,660},{686,664},{664,420}},10),682,566,46,518,0.09,false},{RPoly({{2060,690},{2230,620},{2330,620},{2330,770},{2270,776}},16),2060,2270,54,2140,0.10,true}};
  f.hasTail=true;f.tailp=RPoly({{-850,920},{850,920},{830,740},{-830,740}},26);f.pipes={V3(560,330,0),V3(660,332,-6)};f.pipeR=46;f.w0=960;f.w1=1640;f.d0=1150;f.d1=2660;f.b0=1990;f.b1=2050;f.zb0=0.6e-4;f.dt=58;f.r0=2220;f.r1=2960;f.ry=0.84;f.rtype=0;f.split=36;f.diff=true;f.mirX=1130;f.seat=V3(1800,-370,360);
  f.seamS={{{960,900},{930,700},{950,280},{1900,264},{2020,540},{2060,930}}};f.seamT={{{880,0},{880,470},{780,660},{-600,640},{-840,560}}};
  f.extra=[](GCar&C,vector<Part>&P,double q){P.push_back({"shaker","body","black",[&C](double x,double y,double z){double t=C.top(x,fabs(y));double h=96*(1-sstep(330,720,x))+6;double d=rmax(max(110-x,x-740),max(fabs(y)-215,z-(t+h)),26);d=max(d,t-16-z);return rmax(d,-max(max(fabs(y)-190,z-(t+h-14)),max(t+6-z,x-300)),2);},{V3(90,-230,840),V3(760,230,1010)},6*q,false,0.6,Keep(),Mesh()});
   Mesh a,l,r;double dp[8][3]={{735,664,31},{660,618,38},{742,592,20},{594,672,24},{566,612,17},{520,654,26},{470,612,15},{440,668,17}};for(int s=-1;s<=1;s+=2)for(auto&d:dp){double R=d[2];V3 o(C.noseX(d[0],d[1])+46,s*d[0],d[1]);append(a,latheDir({{R+7,-40},{R+7,5},{R,8},{R-1,2}},20,o,V3(-1,0,0)));append(l,latheDir({{R-1,2},{R*0.6,R*0.22},{0,R*0.32}},18,o,V3(-1,0,0)));}P.push_back({"hr","body","satin",F3(),{},0,false,0,Keep(),a});P.push_back({"hl","body","beam",F3(),{},0,false,0,Keep(),l});
   for(int s=-1;s<=1;s+=2)for(int i=0;i<5;i++)for(int j=0;j<3;j++){if((i+j)%2)continue;double y=470+i*76,z=782+j*48;append(r,latheDir({{23,-20},{23,0},{16,6},{0,8}},14,V3(C.tailX(y,z)-18,s*y,z),V3(1,0,0)));}P.push_back({"dots","body","ledR",F3(),{},0,false,0,Keep(),r});
   Mesh g;for(int i=0;i<13;i++)append(g,bbox(V3(C.S.nose(0)+66,-372+i*62,636),V3(9,4,72),2));P.push_back({"bars","body","satin",F3(),{},0,false,0,Keep(),g});
};}
 return c;}
