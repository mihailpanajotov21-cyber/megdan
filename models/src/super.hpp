// Новите суперколи: остри и много ниски, двигател зад седалките
#pragma once
inline Spl denseS(const VPd&p,double b){Tab t(p,b);VPd o;for(double x=p[0].first;x<=p.back().first+1;x+=40)o.push_back({x,t(x)});return Spl(o);}
struct LineV{VPd y,z;double b=235;};
inline std::shared_ptr<Sect> sect(const vector<LineV>&L,vector<double>bu,double r,int hi,bool mono=false,int m=6){auto s=std::make_shared<Sect>();for(auto&l:L)s->l.push_back({Tab(l.y,l.b),Tab(l.z,l.b)});s->bu=bu;s->r=r;s->hi=hi;s->mono=mono;s->m=m;s->build();return s;}
// кабината: таван, ръб на тавана, основа точно върху каросерията
inline std::shared_ptr<Sect> cabinS(const std::shared_ptr<Sect>&lo,VPd roof,VPd yr,double drop,VPd yb,double r=7,double b=110,double crown=8){auto s=std::make_shared<Sect>();Tab z(roof,b),y1(yr,b),y2(yb,b),zero(VPd{{0,0},{1,0}},0),zb=zero;for(int i=0;i<Tab::N;i++)zb.v[i]=lo->top(Tab::X0+i*Tab::DX,y2.v[i])-5;Tab deep=zero;for(auto&a:deep.v)a=480;
 s->l={{zero,z},{y1,z+(-drop)},{y2,zb},{y2+34,deep}};s->bu={crown,7,0};s->r=r;s->hi=1;s->mono=true;s->m=6;s->build();return s;}
// острие между две линии: дебело в средата, тънко по ръбовете
inline Mesh blade(const vector<V3>&a,const vector<V3>&b,double th,double ed=1.2,double mid=0.42){Mesh m;int n=a.size();auto q=[&](V3 A,V3 B,V3 C,V3 D,V3 out){V3 N=(B-A).cross(D-A);if(N.len()<1e-9)N=(C-B).cross(D-B);N=N.norm();if(N.dot(out)<0)N=-N;uint32_t o=m.p.size();for(auto&p:{A,B,C,D}){m.p.push_back(p);m.n.push_back(N);}uint32_t t[6]={o,o+1,o+2,o,o+2,o+3};m.idx.insert(m.idx.end(),t,t+6);};
 vector<V3>N(n);for(int i=0;i<n;i++){V3 t=(a[min(i+1,n-1)]-a[max(i-1,0)]+b[min(i+1,n-1)]-b[max(i-1,0)]).norm();N[i]=(b[i]-a[i]).cross(t).norm();}
 auto P=[&](int i,int k,int s){V3 A=a[i],B=b[i],M=A*(1-mid)+B*mid;return k==0?A+N[i]*(s*ed/2):k==1?M+N[i]*(s*th/2):B+N[i]*(s*ed/2);};
 for(int i=0;i+1<n;i++){for(int s=-1;s<=1;s+=2)for(int k=0;k<2;k++)q(P(i,k,s),P(i,k+1,s),P(i+1,k+1,s),P(i+1,k,s),N[i]*s);q(P(i,0,-1),P(i,0,1),P(i+1,0,1),P(i+1,0,-1),a[i]-b[i]);q(P(i,2,-1),P(i,2,1),P(i+1,2,1),P(i+1,2,-1),b[i]-a[i]);}
 for(int e=0;e<2;e++){int i=e?n-1:0;V3 o=e?a[n-1]-a[n-2]:a[0]-a[1];for(int k=0;k<2;k++)q(P(i,k,-1),P(i,k,1),P(i,k+1,1),P(i,k+1,-1),o);}
 fixWind(m);return m;}
// права призма от многоъгълник (u,v) с дебелина w0..w1
inline Mesh prism(vector<P2>p,std::function<V3(double,double,double)>f,double w0,double w1){Mesh m;double A=0;int n=p.size();for(int i=0;i<n;i++)A+=p[i].x*p[(i+1)%n].y-p[(i+1)%n].x*p[i].y;if(A<0)std::reverse(p.begin(),p.end());
 vector<int>id(n);for(int i=0;i<n;i++)id[i]=i;vector<std::array<int,3>>T;auto cr=[&](int a,int b,int c){return (p[b].x-p[a].x)*(p[c].y-p[a].y)-(p[b].y-p[a].y)*(p[c].x-p[a].x);};
 int g=0;while(id.size()>2&&g++<400){bool ok=false;for(size_t i=0;i<id.size();i++){int a=id[(i+id.size()-1)%id.size()],b=id[i],c=id[(i+1)%id.size()];if(cr(a,b,c)<=1e-9)continue;bool in=false;for(int k:id)if(k!=a&&k!=b&&k!=c&&cr(a,b,k)>=0&&cr(b,c,k)>=0&&cr(c,a,k)>=0)in=true;if(in)continue;T.push_back({a,b,c});id.erase(id.begin()+i);ok=true;break;}if(!ok)break;}
 V3 cen;for(auto&q:p)cen=cen+f(q.x,q.y,(w0+w1)/2);cen=cen*(1.0/n);auto tri=[&](V3 a,V3 b,V3 c,V3 out){V3 N=(b-a).cross(c-a).norm();if(N.dot(out)<0)N=-N;uint32_t o=m.p.size();for(auto&q:{a,b,c}){m.p.push_back(q);m.n.push_back(N);}m.idx.insert(m.idx.end(),{o,o+1,o+2});};
 for(int s=0;s<2;s++){double w=s?w1:w0,o=s?w0:w1;for(auto&t:T){V3 a=f(p[t[0]].x,p[t[0]].y,w);V3 out=a-f(p[t[0]].x,p[t[0]].y,o);tri(a,f(p[t[1]].x,p[t[1]].y,w),f(p[t[2]].x,p[t[2]].y,w),out);}}
 for(int i=0;i<n;i++){P2 a=p[i],b=p[(i+1)%n];double nx=b.y-a.y,ny=a.x-b.x,l=hypot(nx,ny)+1e-9;V3 A0=f(a.x,a.y,w0),B0=f(b.x,b.y,w0),A1=f(a.x,a.y,w1),B1=f(b.x,b.y,w1);V3 M=f((a.x+b.x)/2,(a.y+b.y)/2,(w0+w1)/2),O=f((a.x+b.x)/2+nx/l,(a.y+b.y)/2+ny/l,(w0+w1)/2)-M;tri(A0,B0,B1,O);tri(A0,B1,A1,O);}
 fixWind(m);return m;}
inline Part MP(string n,string mat,Mesh m,bool mir=true){return {n,"body",mat,F3(),{},0,mir,0,Keep(),m};}
// кух профил: пръстен на ауспух
inline Mesh hollow(const vector<P2>&a,const vector<P2>&b,std::function<V3(double,double,double)>f,double w0,double w1){Mesh m;int n=a.size();P2 c{0,0};for(auto&p:a){c.x+=p.x/n;c.y+=p.y/n;}auto q=[&](V3 A,V3 B,V3 C,V3 D,V3 o){V3 N=(B-A).cross(D-A).norm();if(N.dot(o)<0)N=-N;uint32_t k=m.p.size();for(auto&p:{A,B,C,D}){m.p.push_back(p);m.n.push_back(N);}m.idx.insert(m.idx.end(),{k,k+1,k+2,k,k+2,k+3});};
 V3 fw=f(c.x,c.y,1)-f(c.x,c.y,0);for(int i=0;i<n;i++){int j=(i+1)%n;P2 h{(a[i].x+a[j].x)/2,(a[i].y+a[j].y)/2};V3 o=f(h.x,h.y,0)-f(c.x,c.y,0);q(f(a[i].x,a[i].y,w0),f(a[j].x,a[j].y,w0),f(a[j].x,a[j].y,w1),f(a[i].x,a[i].y,w1),o);q(f(b[i].x,b[i].y,w0),f(b[j].x,b[j].y,w0),f(b[j].x,b[j].y,w1),f(b[i].x,b[i].y,w1),-o);q(f(a[i].x,a[i].y,w1),f(a[j].x,a[j].y,w1),f(b[j].x,b[j].y,w1),f(b[i].x,b[i].y,w1),fw);}
 fixWind(m);return m;}
inline vector<P2> grow(const vector<P2>&p,double r){return RPoly(p,-r).v;} // r>0 навън
inline vector<P2> ring(double y,double z,double R,int n=22){vector<P2>o;for(int i=0;i<n;i++){double a=2*M_PI*i/n;o.push_back({y+R*cos(a),z+R*sin(a)});}return o;}
struct Exh{vector<P2>p;bool mir;};
// ауспуси: дупка в каросерията и метален пръстен в нея
inline void exhausts(Feat&f,const vector<Exh>&E){for(auto&e:E)f.rc.push_back({RPoly(e.p,2),130});}
inline Mesh exhMesh(const GCar&C,const vector<Exh>&E,double out=16){Mesh m;for(auto&e:E)for(int s=-1;s<=1;s+=2){if(s<0&&!e.mir)continue;append(m,hollow(grow(e.p,-1.5),grow(e.p,-10),[=,&C](double y,double z,double w){return V3(C.tailX(fabs(y),z)+w,s*y,z);},-46,out));}return m;}
// седалки и табло, за да не е празна зад стъклата
inline void seats(GCar&C,vector<Part>&P){double x=C.F.seat.x,y0=fabs(C.F.seat.y),z=C.F.seat.z;Mesh a,b,d;for(int s=-1;s<=1;s+=2){auto F=[=](double u,double v,double w){return V3(x+u,s*y0+w,z+v);};
  append(a,prism({{-250,10},{120,0},{150,96},{-240,120}},F,-215,215));append(a,prism({{110,20},{215,20},{372,560},{352,640},{286,640},{262,560}},F,-205,205));append(a,prism({{306,630},{372,640},{392,700},{330,700}},F,-110,110));
  for(int k=-1;k<=1;k+=2)append(a,prism({{60,60},{180,60},{300,470},{200,470}},F,k>0?205:-250,k>0?250:-205));append(b,prism({{100,96},{116,96},{268,560},{254,566}},F,-96,96));append(b,prism({{-230,121},{96,100},{96,104},{-230,126}},F,-96,96));}
 double fx=C.F.w0+390,zb=C.S.gz-24;append(d,prism({{fx-190,zb+4},{fx+60,zb-6},{fx+112,zb-44},{fx+80,zb-150},{fx-60,zb-190},{fx-190,zb-150}},[](double u,double v,double w){return V3(u,w,v);},-640,640));
 append(d,latheDir({{150,-12},{164,0},{150,12}},26,V3(fx+190,-y0,zb-40),V3(1,0,0.42)));append(d,latheDir({{40,-10},{40,8},{0,10}},14,V3(fx+190,-y0,zb-40),V3(1,0,0.42)));append(d,bbox(V3(fx+190,-y0,zb-40),V3(5,150,13),2));
 append(d,bbox(V3(x+520,0,560),V3(10,700,300),3));append(d,bbox(V3(x-40,0,250),V3(560,90,120),10));
 P.push_back(MP("seats","cabseat",a,false));P.push_back(MP("seatc","cabtrim",b,false));P.push_back(MP("dashb","cabdash",d,false));}
// вертикална перка в равнината x,z на дадено y, с наклон навън
inline Mesh fin(vector<P2>xz,double y,double th,double lean=0,double z0=0){return prism(xz,[=](double u,double v,double w){return V3(u,y+w+lean*(v-z0),v);},-th/2,th/2);}
// общата основа: размери, гуми, сплайнове, които строителят чете
inline Spec superBase(double wb){Spec s=tpl(wb);s.rf=345;s.rr=362;s.wf=265;s.wr=350;s.yof=998;s.yor=1020;s.archF=371;s.archR=390;s.gc=92;s.nk=6;s.tk=7;s.gz=830;s.rk=20;s.ug={{300,16},{3600,16}};s.pc={{200,2.6e-4},{900,2.2e-4},{1300,0.8e-4},{1700,0},{2600,-0.6e-4},{3600,-0.6e-4}};s.lip=9;s.lipw=24;return s;}
// всичко над каросерията (стъкла, колони, таван) до дадено място назад: за черен таван
inline std::function<double(double,double,double)> blackTop(const Spec&s,double x1,double k){auto B=std::make_shared<Body>();B->S=s;return [=](double x,double y,double z){if(z<600||x<B->S.cx0-60)return 60.0;return max(clampd(B->cabin(x,y,z)-B->lower(x,y,z),-60,60),(x-(x1+k*(z-900)))*0.8);};}
inline bool superCar(const string&id,Car&c){Feat&f=c.f;Spec s;GSpec&g=c.g;g.id=id;auto wh=[&](int st,int n,double tw,double d){f.wf=WS(g.s,false,st,n,tw,d);f.wr=WS(g.s,true,st,n,tw,d);};
 #include "super7.inc"
 #include "over.inc"
 return false;}
