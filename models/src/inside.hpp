#pragma once
#include "vihren_parts.hpp"
// кутия с фаски (директна мрежа)
inline Mesh bbox(V3 c,V3 h,double b,std::function<V3(V3)> rot=nullptr){Mesh m;auto quad=[&](V3 a,V3 d,V3 e,V3 f,V3 n){if((d-a).cross(e-a).dot(n)<0)std::swap(d,f);uint32_t o=m.p.size();for(auto&p:{a,d,e,f}){m.p.push_back(p);m.n.push_back(n);}uint32_t t[6]={o,o+1,o+2,o,o+2,o+3};m.idx.insert(m.idx.end(),t,t+6);};
 auto tri=[&](V3 a,V3 d,V3 e,V3 n){if((d-a).cross(e-a).dot(n)<0)std::swap(d,e);uint32_t o=m.p.size();for(auto&p:{a,d,e}){m.p.push_back(p);m.n.push_back(n);}m.idx.push_back(o);m.idx.push_back(o+1);m.idx.push_back(o+2);};
 double H[3]={h.x,h.y,h.z};auto mk=[&](double*v){return V3(v[0],v[1],v[2]);};
 for(int a=0;a<3;a++)for(int s=-1;s<=1;s+=2){int u=(a+1)%3,w=(a+2)%3;V3 q[4];int S[4][2]={{-1,-1},{1,-1},{1,1},{-1,1}};for(int i=0;i<4;i++){double v[3];v[a]=s*H[a];v[u]=S[i][0]*(H[u]-b);v[w]=S[i][1]*(H[w]-b);q[i]=mk(v);}double n[3]={0,0,0};n[a]=s;quad(q[0],q[1],q[2],q[3],mk(n));}
 for(int a=0;a<3;a++){int u=(a+1)%3,w=(a+2)%3;for(int s=-1;s<=1;s+=2)for(int t=-1;t<=1;t+=2){double v[4][3];for(int i=0;i<4;i++){v[i][a]=(i==1||i==2?1:-1)*(H[a]-b);v[i][u]=s*(i<2?H[u]:H[u]-b);v[i][w]=t*(i<2?H[w]-b:H[w]);}double n[3]={0,0,0};n[u]=s*0.7071;n[w]=t*0.7071;quad(mk(v[0]),mk(v[1]),mk(v[2]),mk(v[3]),mk(n));}}
 for(int i=0;i<8;i++){double s=i&1?1:-1,t=i&2?1:-1,r=i&4?1:-1;tri(V3(s*h.x,t*(h.y-b),r*(h.z-b)),V3(s*(h.x-b),t*h.y,r*(h.z-b)),V3(s*(h.x-b),t*(h.y-b),r*h.z),V3(s,t,r).norm());}
 if(rot){for(auto&p:m.p)p=rot(p);for(auto&n:m.n)n=rot(n);}for(auto&p:m.p)p=p+c;return m;}
inline void fixWind(Mesh&m){for(size_t i=0;i+2<m.idx.size();i+=3){V3 a=m.p[m.idx[i]],b=m.p[m.idx[i+1]],d=m.p[m.idx[i+2]];if((b-a).cross(d-a).dot(m.n[m.idx[i]]+m.n[m.idx[i+1]]+m.n[m.idx[i+2]])<0)std::swap(m.idx[i+1],m.idx[i+2]);}}
// цилиндър/тяло по ос dir от точка o
inline Mesh latheDir(const vector<P2>&pr,int seg,V3 o,V3 dir){Mesh m=lathe(pr,seg,V3());V3 n=dir.norm(),a=n.cross(fabs(n.z)<0.9?V3(0,0,1):V3(1,0,0)).norm(),b=n.cross(a);xform(m,[&](V3 p){return o+a*p.x+n*p.y+b*p.z;},[&](V3 p){return a*p.x+n*p.y+b*p.z;});fixWind(m);return m;}
inline Mesh strip(const vector<V3>&c,const vector<V3>&nrm,double w,double th=2){Mesh m;int n=c.size();for(int s=0;s<1;s++)for(int i=0;i<n;i++){V3 t=(c[min(i+1,n-1)]-c[max(i-1,0)]).norm(),b=t.cross(nrm[i]).norm();for(int k=0;k<4;k++){double u=(k==0||k==3)?1:0.86;double sg=k<2?-1:1;V3 p=c[i]+b*(sg*w/2*u)+nrm[i]*((k==1||k==2)?th:0);m.p.push_back(p);m.n.push_back((nrm[i]+b*(sg*((k==0||k==3)?1.0:0.12))).norm());}}
 for(int i=0;i+1<n;i++)for(int k=0;k<3;k++){uint32_t a=i*4+k;uint32_t t[6]={a,a+1,a+4,a+1,a+5,a+4};m.idx.insert(m.idx.end(),t,t+6);}fixWind(m);return m;}
inline void insideParts(Vihren&C,vector<Part>&P,double q){
 auto add=[&](string n,string nd,string m,F3 f,V3 a,V3 b,double h,double e){P.push_back({n,nd,m,f,{a,b},h,false,e,Keep(),Mesh()});};
 auto mesh=[&](string n,string nd,string m,Mesh M,bool mir=false){P.push_back({n,nd,m,F3(),{},0,mir,0,Keep(),M});};
 const double DY=-372;auto rotY=[](double a){return [a](V3 p){return rotAx(p,'y',a);};};
 // под, тунел, преграда, прагове
 {Mesh f=bbox(V3(1505,0,150),V3(655,790,8),3);append(f,bbox(V3(862,0,470),V3(8,700,330),3));append(f,bbox(V3(2168,0,420),V3(8,690,280),3));append(f,bbox(V3(2560,0,694),V3(392,560,7),3));mesh("tub","body","carbon",f);}
 mesh("sill","body","satin",bbox(V3(1420,745,242),V3(500,52,88),16),true);
 add("tunnel","body","carbon",[](double x,double y,double z){double w=mixd(176,120,sstep(880,1300,x));double t=mixd(380,312,sstep(900,1250,x));return rmax(rmax(fabs(y)-w-0.14*(t-z),z-t,34),max(872-x,x-2160),4);},V3(866,-260,150),V3(2166,260,400),8*q,0.5);
 // табло: една карбонова греда
 add("dash","body","dashtrim",[&C](double x,double y,double z){double xc=1068+1.7e-4*y*y;double u=x-xc,v=z-(812-3.0e-5*y*y);double c=u/118,s=v/52;double f=(pow(pow(fabs(c),2.6)+pow(fabs(s),2.3),1/2.45)-1)*52;f=rmax(f,fabs(y)-712,24);double b=hypot((y+372)/178,1.0)*0;(void)b;double vis=rmax(rbox(x-1128,y+372,z-866,92,158,20,18),-1e9,1);return smin(f,vis,26);},V3(930,-725,740),V3(1290,725,900),6*q,0.3);
 add("dashlow","body","satin",[](double x,double y,double z){double xc=1040+1.7e-4*y*y;return rbox(x-xc,y,z-690,70,690,92,40);},V3(960,-700,590),V3(1210,700,790),9*q,0.6);
 // екран зад волана
 {auto R=rotY(-0.22);mesh("display","body","satin",bbox(V3(1206,DY,874),V3(11,142,70),6,R));Mesh s;V3 c(1206,DY,874);for(auto&p:{V3(11.6,-132,-61),V3(11.6,132,-61),V3(11.6,132,61),V3(11.6,-132,61)}){s.p.push_back(rotAx(p,'y',-0.22)+c);s.n.push_back(rotAx(V3(1,0,0),'y',-0.22));}s.idx={0,1,2,0,2,3};fixWind(s);mesh("screen","body","screen",s);}
 // конзола с ключове
 {auto R=rotY(-0.62);mesh("console","body","carbon",bbox(V3(1236,-60,640),V3(9,118,92),5,R));Mesh k,r,g;for(int i=0;i<4;i++)for(int j=0;j<3;j++){V3 o=V3(1236,-60,640)+rotAx(V3(9,-78+i*52,-52+j*50),'y',-0.62);V3 d=rotAx(V3(1,0,(i+j)%2?0.45:-0.45),'y',-0.62).norm();append(g,latheDir({{9,0},{9,3},{6,4},{0,4}},12,o,rotAx(V3(1,0,0),'y',-0.62)));Mesh&t=(i==0&&j==2)?r:k;append(t,latheDir({{2.6,0},{2.6,14},{4,18},{3.4,23},{0,24}},10,o,d));}mesh("switches","body","alu",k);mesh("switchr","body","strap",r);mesh("switchb","body","satin",g);}
 // волан (отделен възел)
 {V3 c(1372,DY,772);double A=-0.36;auto T=[=](V3 p){return rotAx(p,'y',A)+c;};auto loc=[=](double x,double y,double z){return rotAx(V3(x,y,z)-c,'y',-A);};
  vector<V3>r;for(int i=0;i<=72;i++){double a=2*M_PI*i/72;double s=sin(a),co=cos(a);double R=1/pow(pow(fabs(co)/150,2.9)+pow(fabs(s)/ (s<0?112:132),2.9),1/2.9);r.push_back(V3(0,R*co,R*s));}
  Path rp(r);add("swrim","steering","alcantara",[=](double x,double y,double z){V3 p=loc(x,y,z);double t;double d=rp.d(p.x,p.y,p.z);(void)t;double grip=(fabs(p.y)>95&&p.z>-60&&p.z<75)?4.5*sstep(95,120,fabs(p.y))*(1-sstep(45,75,fabs(p.z-8))):0;return d-(14.5+grip);},V3(1300,DY-185,620),V3(1440,DY+185,925),4*q,0.2);
  add("swplate","steering","carbon",[=](double x,double y,double z){V3 p=loc(x,y,z);double b=rmax(fabs(p.y)-78,fabs(p.z-2)-52,20);double sp=rmax(fabs(p.y)-146,fabs(p.z-10+0.0014*p.y*p.y*0.3)-17,8);double lo=rmax(fabs(p.y)-20,max(-108-p.z,p.z),6);double f=smin(b,min(sp,lo),16);return rmax(f,fabs(p.x+1)-5,2.5);},V3(1300,DY-160,650),V3(1440,DY+160,880),3*q,0.15);
  Mesh bt[3];int k=0;for(double yy:{-58.0,58.0})for(double zz:{36.0,12.0,-14.0}){V3 o=T(V3(4,yy,zz));append(bt[k%3],latheDir({{9,0},{9,3},{7.4,5.5},{0,6}},16,o,rotAx(V3(1,0,0),'y',A)));k++;}mesh("swb0","steering","ledR2",bt[0]);mesh("swb1","steering","btnG",bt[1]);mesh("swb2","steering","btnY",bt[2]);
  mesh("swknob","steering","alu",[&]{Mesh m;for(double yy:{-26.0,0.0,26.0})append(m,latheDir({{10,0},{10,8},{8.5,10},{0,10}},18,T(V3(4,yy,-32)),rotAx(V3(1,0,0),'y',A)));return m;}());
  mesh("swhub","steering","satin",latheDir({{34,0},{34,-14},{26,-22},{22,-70},{0,-70}},28,T(V3(-4,0,0)),rotAx(V3(1,0,0),'y',A)));
  V3 e=T(V3(-60,0,0)),ax=rotAx(V3(-1,0,0),'y',A);mesh("column","body","alu",tube(Path({e,e+ax*330}),17,16));}
 // скоростен лост с открит механизъм
 {V3 b(1548,-78,318);mesh("shiftbase","body","alu",bbox(b+V3(0,0,6),V3(112,52,7),3));append(P.back().pre,bbox(b+V3(-46,34,48),V3(34,5,40),2));append(P.back().pre,bbox(b+V3(-46,-34,48),V3(34,5,40),2));append(P.back().pre,latheDir({{20,-18},{20,18},{12,22},{0,22}},20,b+V3(-46,0,60),V3(0,1,0)));
  mesh("shiftrods","body","titan",tube(Path({b+V3(-46,-14,46),b+V3(-360,-10,34)}),8,10));append(P.back().pre,tube(Path({b+V3(-46,14,74),b+V3(-360,20,60)}),8,10));
  V3 k(1452,-104,650);mesh("shifter","body","alu",tube(Path({b+V3(-46,0,60),b+V3(-60,-4,140),b+V3(-78,-14,250),k},8),8.5,14));mesh("knob","body","knob",latheDir({{0,27},{13,24},{22.5,14},{26,0},{22,-14},{12,-23},{9,-26}},28,k+V3(0,0,20),V3(-0.18,-0.05,1)));}
 // седалка
 {Path cl({V3(1445,0,348),V3(1560,0,300),V3(1700,0,268),V3(1812,0,272),V3(1888,0,345),V3(1932,0,470),V3(1975,0,630),V3(2018,0,790),V3(2050,0,905),V3(2072,0,1000)},6);int n=cl.p.size();
  auto WI=Spl({{0,232},{0.25,238},{0.42,226},{0.6,236},{0.78,268},{0.88,215},{1,150}}),BO=Spl({{0,40},{0.2,95},{0.36,165},{0.5,190},{0.66,150},{0.78,118},{0.9,150},{1,120}});const int M=22;
  auto pt=[&](int i,double t,double off){V3 p=cl.p[i];V3 tg=(cl.p[min(i+1,n-1)]-cl.p[max(i-1,0)]).norm();V3 nn=V3(-tg.z,0,tg.x);if(nn.z<0&&i<n/2)nn=-nn;if(i>=n/2&&nn.x>0)nn=-nn;double s=(double)i/(n-1);double a=fabs(t);double b=BO(s)*pow(max(0.0,(a-0.42)/0.58),1.9);return V3(p.x+nn.x*(b+off),DY+t*WI(s)*(1-0.05*a*a),p.z+nn.z*(b+off));};
  auto grid=[&](double off,double sh){Mesh m;for(int i=0;i<n;i++)for(int j=0;j<=M;j++){double t=(2.0*j/M-1)*sh;m.p.push_back(pt(i,t,off));}m.n.assign(m.p.size(),V3(0,0,0));for(int i=0;i+1<n;i++)for(int j=0;j<M;j++){uint32_t a=i*(M+1)+j;uint32_t t[6]={a,a+1,a+M+1,a+1,a+M+2,a+M+1};m.idx.insert(m.idx.end(),t,t+6);}for(size_t i=0;i<m.idx.size();i+=3){V3 f=(m.p[m.idx[i+1]]-m.p[m.idx[i]]).cross(m.p[m.idx[i+2]]-m.p[m.idx[i]]);for(int k=0;k<3;k++)m.n[m.idx[i+k]]=m.n[m.idx[i+k]]+f;}for(auto&v:m.n)v=v.norm();return m;};
  Mesh in=grid(0,1);bool up=in.n[(n/4)*(M+1)+M/2].z>0;if(!up){for(auto&v:in.n)v=-v;fixWind(in);}mesh("seatin","body","alcantara",in);Mesh ou=grid(-13,1);if(ou.n[(n/4)*(M+1)+M/2].z>0)for(auto&v:ou.n)v=-v;fixWind(ou);mesh("seatout","body","carbon",ou);
  vector<V3>rim;for(int j=0;j<=M;j++)rim.push_back(pt(0,2.0*j/M-1,-6));for(int i=1;i<n;i++)rim.push_back(pt(i,1,-6));for(int j=M-1;j>=0;j--)rim.push_back(pt(n-1,2.0*j/M-1,-6));for(int i=n-2;i>=0;i--)rim.push_back(pt(i,-1,-6));mesh("seatrim","body","satin",tube(Path(rim),8.5,8,false));
  // възглавници
  auto pad=[&](double s0,double s1,double w0,double w1,double h){Mesh m;int I=12,J=12;for(int i=0;i<=I;i++)for(int j=0;j<=J;j++){double u=(double)i/I,v=2.0*j/J-1;double s=mixd(s0,s1,u);int k=clampd(s*(n-1),0,n-1);double e=(1-pow(fabs(2*u-1),6))*(1-pow(fabs(v),6));m.p.push_back(pt(k,v*mixd(w0,w1,u),2+h*e));}m.n.assign(m.p.size(),V3());for(int i=0;i<I;i++)for(int j=0;j<J;j++){uint32_t a=i*(J+1)+j;uint32_t t[6]={a,a+1,a+J+1,a+1,a+J+2,a+J+1};m.idx.insert(m.idx.end(),t,t+6);}for(size_t i=0;i<m.idx.size();i+=3){V3 f=(m.p[m.idx[i+1]]-m.p[m.idx[i]]).cross(m.p[m.idx[i+2]]-m.p[m.idx[i]]);for(int k=0;k<3;k++)m.n[m.idx[i+k]]=m.n[m.idx[i+k]]+f;}V3 c=m.n[(I/2)*(J+1)+J/2];bool fl=(s0<0.4)?c.z<0:c.x>0;for(auto&v:m.n)v=(fl?-v:v).norm();fixWind(m);return m;};
  Mesh pd=pad(0.05,0.33,0.62,0.60,26);append(pd,pad(0.46,0.60,0.58,0.62,22));append(pd,pad(0.62,0.78,0.62,0.66,22));append(pd,pad(0.86,0.97,0.55,0.55,28));mesh("seatpad","body","fabric",pd);
  // колани
  auto belt=[&](vector<V3>c,double w){Path p(c,8);vector<V3>nn;for(size_t i=0;i<p.p.size();i++){V3 t=(p.p[min(i+1,p.p.size()-1)]-p.p[max((int)i-1,0)]).norm();V3 u=t.cross(V3(0,1,0)).norm();if(u.x>0&&fabs(u.x)>fabs(u.z))u=-u;else if(fabs(u.z)>=fabs(u.x)&&u.z<0)u=-u;nn.push_back(u);}return strip(p.p,nn,w,3);};Mesh bl;for(int s=-1;s<=1;s+=2){double y=DY+s*88;append(bl,belt({V3(2128,DY+s*96,902),V3(2040,y,905),V3(1996,y,838),V3(1956,y-s*6,690),V3(1912,DY+s*62,540),V3(1862,DY+s*26,424),V3(1836,DY+s*8,398)},62));}
  for(int s=-1;s<=1;s+=2){Path p({V3(1836,DY+s*10,392),V3(1842,DY+s*90,366),V3(1866,DY+s*165,330),V3(1882,DY+s*214,262)},8);vector<V3>nn;for(auto&v:p.p)nn.push_back(V3(-0.62,s*0.30,0.72).norm());append(bl,strip(p.p,nn,58,3));}append(bl,belt({V3(1822,DY,384),V3(1770,DY,336),V3(1700,DY,308),V3(1640,DY,300)},46));mesh("belts","body","belt",bl);
  mesh("buckle","body","alu",latheDir({{31,0},{31,8},{26,13},{14,14},{12,11},{0,11}},28,V3(1834,DY,400),V3(-0.55,0,0.83)));
  Mesh sb=bbox(V3(1660,DY-196,215),V3(210,6,58),2);append(sb,bbox(V3(1660,DY+196,215),V3(210,6,58),2));mesh("seatrail","body","satin",sb);}
 // предпазна клетка
 {double r=19;auto rail=[&](double x,double y,double d){double z=C.topHull(x,y)-d;return V3(x,y,z);};auto sd=[&](double x,double z,double d){return V3(x,min(C.onHull(x,z),C.glassW(x,z))-d,z);};Mesh c;
  V3 h1=sd(2098,820,66),h2=sd(2098,960,64),h3=rail(2098,520,62),h4=rail(2098,430,60);h3.y=510;append(c,tube(Path({V3(2098,h1.y+4,160),V3(2098,h1.y+3,560),h1,h2,h3,h4,V3(2098,0,h4.z+6)},6),r,12));
  V3 a1=sd(1130,800,70),a2=sd(1215,905,62);V3 a3=rail(1420,585,64),a4=rail(1560,560,62),a5=rail(1800,548,62);append(c,tube(Path({V3(1060,690,160),V3(1078,700,500),a1,a2,a3,a4,a5,h3},6),r,12));
  append(c,tube(Path({V3(a4.x,a4.y,a4.z),V3(a4.x-6,300,C.topHull(1555,300)-56),V3(a4.x-8,0,C.topHull(1552,0)-56)},5),r,12));
  append(c,tube(Path({V3(1076,700,330),V3(2094,h1.y,640)}),r,12));append(c,tube(Path({V3(1078,702,620),V3(1560,695,470),V3(2094,h1.y+2,330)},6),r,12));
  append(c,tube(Path({V3(2100,430,h4.z-4),V3(2840,452,742),V3(2856,454,702)}),r,12));append(c,tube(Path({V3(1080,695,770),V3(1080,0,770)}),r*0.85,10));
  mesh("cage","body","cage",c,true);Mesh d;append(d,tube(Path({V3(2100,-h1.y+30,250),V3(2100,430,h4.z-20)}),r,12));append(d,tube(Path({V3(2116,-h1.y,900),V3(2116,h1.y,900)}),r*0.9,12));append(d,tube(Path({V3(2130,430,1010),V3(2800,-440,760)}),r*0.85,12));mesh("cage2","body","cage",d);
  Mesh g;for(int s=-1;s<=1;s+=2){append(g,latheDir({{42,-1},{42,5},{0,5}},20,V3(1066,s*690,158),V3(0,0,1)));append(g,latheDir({{42,-1},{42,5},{0,5}},20,V3(2098,s*(h1.y+4),158),V3(0,0,1)));}mesh("cagefeet","body","cage",g);}
 // педали, пожарогасител, резервоар, кутии
 {Mesh p;for(int i=0;i<3;i++){double y=DY-104+i*98;append(p,bbox(V3(958+(i==2?-8:0),y,322),V3(5,i==2?26:33,i==2?62:42),2,rotY(0.32)));append(p,tube(Path({V3(966,y,300),V3(938,y,176)}),8,10));}mesh("pedals","body","alu",p);mesh("footrest","body","satin",bbox(V3(960,DY-186,250),V3(6,38,90),2,rotY(0.5)));
  mesh("extin","body","caliper",latheDir({{0,-196},{30,-194},{50,-180},{56,-160},{56,150},{46,172},{22,182},{0,184}},28,V3(1500,350,232),V3(1,0.0,0)));mesh("extcap","body","alu",latheDir({{16,184},{16,214},{24,216},{24,232},{0,232}},18,V3(1500,350,232),V3(1,0,0)));Mesh b;for(double x:{1400.0,1600.0})append(b,latheDir({{59,-9},{59,9}},28,V3(x,350,232),V3(1,0,0)));append(b,bbox(V3(1500,350,168),V3(150,40,10),3));mesh("extband","body","satin",b);
  mesh("ecu","body","alu",bbox(V3(1840,380,205),V3(110,84,38),6));append(P.back().pre,bbox(V3(1120,350,330),V3(60,150,90),8));{Mesh f;for(int i=0;i<9;i++)append(f,bbox(V3(1756+i*21,380,250),V3(4,78,8),1));mesh("ecufins","body","alu",f);}
  add("tank","body","satin",[](double x,double y,double z){double b=rbox(x-2560,y,z-784,250,330,82,34);double g=min(fabs(fabs(x-2560)-130)-14,1e9);return rmax(b-(g<0?3:0),-1e9,1);},V3(2290,-350,690),V3(2830,350,880),7*q,0.4);mesh("tankcap","body","alu",latheDir({{58,-2},{58,8},{50,10},{50,16},{36,18},{0,18}},32,V3(2480,-170,866),V3(0,0,1)));}
 // врата отвътре
 P.push_back({"doorcard","door","satin",[&C](double x,double y,double z){double g=C.doorR(x,z)+7;if(g>40)return g;double h=C.hull(x,y,z);double arm=0;double u=max(x-1560,1560-x);(void)u;arm=16*(1-sstep(120,230,fabs(x-1500)))*(1-sstep(20,55,fabs(z-600)));return rmax(rmax(max(h+20.5,-(h+56+arm)),g,5),z-862,3);},{V3(880,560,190),V3(2080,960,900)},5*q,true,0.35,Keep(),Mesh()});
 {double y=C.onHull(1500,600)-86;mesh("doorpull","door","strap",tube(Path({V3(1440,y+16,612),V3(1452,y-16,606),V3(1500,y-26,598),V3(1548,y-16,606),V3(1560,y+16,612)},6),8,8),true);}
}
inline void engineParts(Vihren&C,vector<Part>&P,double q){
 auto add=[&](string n,string nd,string m,F3 f,V3 a,V3 b,double h,double e,bool mir=false){P.push_back({n,nd,m,f,{a,b},h,mir,e,Keep(),Mesh()});};
 auto mesh=[&](string n,string nd,string m,Mesh M,bool mir=false){P.push_back({n,nd,m,F3(),{},0,mir,0,Keep(),M});};
 double X0=92,XL=640; // редова шестица, леко наклонена надясно
 auto L=[](V3 p){double a=0.16;V3 o(0,-30,430);return rotAx(p-o,'x',a)+o;};auto LI=[](V3 p){double a=-0.16;V3 o(0,-30,430);return rotAx(p-o,'x',a)+o;};
 add("block","body","alucast",[=](double x,double y,double z){V3 p=LI(V3(x,y,z));double b=rbox(p.x-(X0+XL/2),p.y+30,p.z-400,XL/2,118,150,26);double rib=fabs(fmod(p.x-X0+1060,106)-53)-7;b=min(b,rmax(rbox(p.x-(X0+XL/2),p.y+30,p.z-380,XL/2-10,128,120,10),rib,4));double hd=rbox(p.x-(X0+XL/2),p.y+30,p.z-566,XL/2+6,122,32,12);return min(b,hd);},V3(60,-230,240),V3(770,190,640),6*q,0.4);
 F3 vc=[=](double x,double y,double z){V3 p=LI(V3(x,y,z));double w=104-0.0*p.z;double b=rmax(rbox(p.x-(X0+XL/2),p.y+30,p.z-622,XL/2+2,w,34,20),-1e9,1);double val=rmax(fabs(p.y+30)-26,-(p.z-640),6);b=rmax(b,-val,5);return b;};
 add("valvecover","body","caliper",vc,V3(60,-190,560),V3(770,140,700),4*q,0.22);
 {Mesh c,t;for(int i=0;i<6;i++){V3 o=L(V3(X0+53+i*107,-30,642));append(c,bbox(o,V3(24,19,15),5,[](V3 p){return rotAx(p,'x',0.16);}));append(t,latheDir({{5,0},{5,5},{0,5}},8,L(V3(X0+53+i*107+17,-30,657)),V3(0,0,1)));}mesh("coils","body","satin",c);mesh("coilbolts","body","alu",t);
  mesh("oilcap","body","alu",latheDir({{27,0},{27,10},{23,14},{0,14}},24,L(V3(X0+70,42,654)),V3(0,-0.16,1)));}
 // всмукване: шест отделни тръби към карбонова кутия (дясно), изпускане отляво
 {Mesh it,hc,fl;for(int i=0;i<6;i++){double x=X0+53+i*107;append(it,tube(Path({L(V3(x,86,574)),V3(x,178,606),V3(x,232,592),V3(x,262,560)},6),25,16,false));append(hc,latheDir({{30,-7},{30,7}},18,V3(x,206,603),V3(0,1,-0.05)));double xe=mixd(x,330+(i%3)*44+(i>2?170:0),1);append(fl,tube(Path({L(V3(x,-150,560)),V3(x,-232,548),V3(mixd(x,xe,0.35),-284,490),V3(mixd(x,xe,0.8),-300,390),V3(xe,-300,250)},7),21,14,false));}
  mesh("runners","body","alu",it);mesh("clamps","body","satin",hc);mesh("headers","body","titan",fl);
  add("airbox","body","carbon",[=](double x,double y,double z){double t=sstep(80,300,x);double b=rbox(x-(X0+XL/2),y-342,z-560,XL/2+8,92-10*(1-t),64,40);double rib=rmax(fabs(z-560)-4,-1e9,1);b=min(b,rmax(b-5,rib,2));double sn=cone2(V3(x,y,z),V3(100,345,560),V3(-250,392,470),58,70);return smin(b,sn,30);},V3(-340,230,370),V3(765,470,650),6*q,0.35);
  mesh("rail","body","caliper",tube(Path({L(V3(X0+20,112,628)),L(V3(X0+XL-20,112,628))}),9,12));}
 // отпред: ремъчни шайби, маркучи към радиатора, казанче
 {Mesh pl,bt;auto pu=[&](V3 o,double r){append(pl,latheDir({{r,-14},{r+3,-12},{r+3,-9},{r,-7},{r,7},{r+3,9},{r+3,12},{r,14},{r*0.7,14},{r*0.6,6},{r*0.25,6},{r*0.2,16},{0,16}},32,o,V3(-1,0,0)));};pu(V3(66,-30,330),74);pu(V3(66,-150,440),40);pu(V3(66,96,470),46);pu(V3(66,-20,540),34);
  vector<V3>b;double R[4]={76,42,36,48};V3 o[4]={V3(66,-30,330),V3(66,-150,440),V3(66,-20,540),V3(66,96,470)};for(int i=0;i<4;i++)for(int k=0;k<=6;k++){double base[4]={-M_PI*0.95,M_PI*0.98,M_PI*0.62,M_PI*0.25};double a0=base[i],a1=i==0?-M_PI*0.12:i==1?M_PI*0.62:i==2?M_PI*0.40:-M_PI*0.10;double a=mixd(a0,a1,k/6.0);b.push_back(o[i]+V3(0,R[i]*cos(a),R[i]*sin(a)));}b.push_back(b[0]);Path bp(b);Mesh m;for(size_t i=0;i<bp.p.size();i++)for(int s=-1;s<=1;s+=2){m.p.push_back(bp.p[i]+V3(s*11,0,0));V3 c(66,-26,430);m.n.push_back((bp.p[i]-c).norm());}for(size_t i=0;i+1<bp.p.size();i++){uint32_t a=i*2;uint32_t t[6]={a,a+1,a+2,a+1,a+3,a+2};m.idx.insert(m.idx.end(),t,t+6);}fixWind(m);mesh("pulleys","body","alu",pl);mesh("beltv","body","rubber",m);
  mesh("hoses","body","rubber",tube(Path({V3(82,-70,600),V3(-20,-120,630),V3(-190,-250,600),V3(-330,-300,520),V3(-420,-300,430)},8),24,14));append(P.back().pre,tube(Path({V3(84,60,330),V3(-60,120,300),V3(-260,240,230),V3(-440,260,200)},8),24,14));
  mesh("tankexp","body","alu",latheDir({{0,-96},{58,-94},{66,-86},{66,86},{58,94},{0,96}},32,V3(610,-420,600),V3(0,0,1)));append(P.back().pre,latheDir({{24,94},{24,108},{30,109},{30,122},{0,123}},22,V3(610,-420,600),V3(0,0,1)));}
 // кули и разпорка
 {Mesh t,b,s;append(t,latheDir({{96,-190},{92,-20},{78,0},{52,4},{50,0},{0,0}},36,V3(20,462,640),V3(0,0,1)));append(b,latheDir({{44,2},{44,12},{26,14},{24,34},{13,36},{13,50},{0,50}},28,V3(20,462,640),V3(0,0,1)));for(int i=0;i<4;i++){double a=M_PI/4+i*M_PI/2;append(b,latheDir({{8,0},{8,12},{0,12}},6,V3(20+62*cos(a),462+62*sin(a),642),V3(0,0,1)));}
  mesh("towers","body","satin",t,true);mesh("towertops","body","alu",b,true);append(s,tube(Path({V3(28,456,676),V3(120,200,716),V3(150,0,722)},6),15,14));append(s,tube(Path({V3(28,456,676),V3(420,330,704),V3(812,200,760)},4),13,14));mesh("brace","body","alu",s,true);}
 // резервоарчета и кабели
 {Mesh r,c;for(int i=0;i<3;i++){append(r,latheDir({{23,0},{25,6},{25,50},{23,56}},20,V3(792,-250-i*62,690),V3(0,0,1)));append(c,latheDir({{27,56},{27,72},{0,74}},20,V3(792,-250-i*62,690),V3(0,0,1)));}mesh("reservoirs","body","lens2",r);mesh("rescaps","body","satin",c);
  Mesh w;append(w,tube(Path({V3(800,60,700),V3(700,10,690),V3(560,-8,686),V3(300,-10,690),V3(140,-14,688)},8),7,8));append(w,tube(Path({V3(800,330,690),V3(500,440,650),V3(140,452,560),V3(-200,440,520)},8),9,8));mesh("loom","body","rubber",w);}
 mesh("baywall","body","satin",bbox(V3(845,0,560),V3(5,560,260),2));mesh("bayfloor","body","black",bbox(V3(120,0,190),V3(660,520,4),1));
}
