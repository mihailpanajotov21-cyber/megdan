// Рамка около предното стъкло, както се вижда отвътре: ./out/frame модел.bin y z -> точки по ръба на стъклото (C) и по-навътре в колоната (O)
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <cstring>
#include <cmath>
#include <string>
#include <vector>
#include <algorithm>
using namespace std;
struct M{string o,m;int r;vector<float>v;vector<uint32_t>i;};struct V{float x,y,z;};
static V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}static V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};}static V operator*(V a,float k){return{a.x*k,a.y*k,a.z*k};}
static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static V cr(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}static V nrm(V a){return a*(1/sqrtf(dot(a,a)));}
static string fld(const string&s,const char*k){string q=string("\"")+k+"\":";size_t a=s.find(q);a+=q.size();if(s[a]=='"'){size_t b=s.find('"',a+1);return s.substr(a+1,b-a-1);}size_t b=s.find_first_of(",}",a);return s.substr(a,b-a);}
struct T{V a,b,c;bool g;};
int main(int c,char**v){FILE*f=fopen(v[1],"rb");fseek(f,0,2);size_t N=ftell(f);rewind(f);vector<char>d(N);if(fread(d.data(),1,N,f)!=N)return 1;fclose(f);uint32_t L;memcpy(&L,d.data(),4);string js(d.data()+4,L);vector<M>A;size_t p=0;
 while((p=js.find('{',p))!=string::npos){size_t e=js.find('}',p);string s=js.substr(p,e-p+1);p=e;M m;m.o=fld(s,"o");m.m=fld(s,"m");m.r=atoi(fld(s,"r").c_str());m.v.resize(7*atoi(fld(s,"v").c_str()));m.i.resize(atoi(fld(s,"i").c_str()));A.push_back(m);}
 char*q=d.data()+4+L;for(auto&m:A){memcpy(m.v.data(),q,m.v.size()*4);q+=m.v.size()*4;}for(auto&m:A){memcpy(m.i.data(),q,m.i.size()*4);q+=m.i.size()*4;}
 vector<T>R;for(auto&m:A){if(m.o!="body"||m.m.substr(0,3)=="cab")continue;for(int s=0;s<(m.r?2:1);s++)for(size_t t=0;t<m.i.size();t+=3){V p[3];for(int k=0;k<3;k++){float*w=&m.v[m.i[t+k]*7];p[k]={s?-w[0]:w[0],w[1],w[2]};}R.push_back({p[0],p[1],p[2],m.m=="glass"});}}
 V E={0,(float)atof(v[2]),(float)atof(v[3])};
 auto hit=[&](V D,bool g){float best=1e9;for(auto&t:R){if(t.g!=g)continue;V e1=t.b-t.a,e2=t.c-t.a,h=cr(D,e2);float a=dot(e1,h);if(fabsf(a)<1e-9f)continue;float iv=1/a;V s=E-t.a;float u=iv*dot(s,h);if(u<0||u>1)continue;V w=cr(s,e1);float x=iv*dot(D,w);if(x<0||u+x>1)continue;float k=iv*dot(e2,w);if(k>.02f&&k<best)best=k;}return best;};
 auto dir=[&](float ph,float ro){ // ph: 0 надолу, 90 наляво (+x), 180 нагоре; ro ъгъл от средата
  float el=6*M_PI/180;V F={0,sinf(el),cosf(el)},U={0,cosf(el),-sinf(el)},S={1,0,0};float a=ph*M_PI/180,r=ro*M_PI/180;return nrm(F*cosf(r)+(S*sinf(a)+U*(-cosf(a)))*sinf(r));};
 auto open=[&](V D){float g=hit(D,true),o=hit(D,false);return g<2.6f&&g<o;};
 printf("{\"C\":[");string O;for(int k=0;k<=36;k++){float ph=k*5,lo=1,hi=1;while(hi<80&&open(dir(ph,hi)))lo=hi,hi+=.7f;for(int i=0;i<9;i++){float m=(lo+hi)/2;(open(dir(ph,m))?lo:hi)=m;}
  V D=dir(ph,lo);float t=hit(D,true);V C=E+D*t,D2=dir(ph,lo+4.5f);float t2=min(hit(D2,false),hit(D2,true));V Q=E+D2*(t2>2.6f?t:t2);printf("%s[%.4f,%.4f,%.4f]",k?",":"",C.x,C.y,C.z);char b[99];sprintf(b,"%s[%.4f,%.4f,%.4f]",k?",":"",Q.x,Q.y,Q.z);O+=b;fprintf(stderr,"%5.0f ро %5.1f  C %.3f %.3f %.3f  O %.3f %.3f %.3f\n",ph,lo,C.x,C.y,C.z,Q.x,Q.y,Q.z);}
 printf("],\"O\":[%s]}\n",O.c_str());
 // прозорецът на вратата: долен и горен ръб, гледан от (x0, y, z)
 E.x=c>4?atof(v[4]):.28f;for(int az=30;az<=120;az+=6){float a=az*M_PI/180;auto dv=[&](float el){float e=el*M_PI/180;return V{sinf(a)*cosf(e),sinf(e),cosf(a)*cosf(e)};};float e0=99;for(float e=-25;e<25;e+=1.f)if(open(dv(e))){e0=e;break;}if(e0>90){fprintf(stderr,"врата %d: няма стъкло\n",az);continue;}
  float lo=e0,hi=e0-1;for(int i=0;i<9;i++){float m=(lo+hi)/2;(open(dv(m))?lo:hi)=m;}V D=dv(lo);V C=E+D*hit(D,true);V D2=dv(lo-1.5f);V Q=E+D2*hit(D2,false);float e1=e0;while(e1<60&&open(dv(e1)))e1+=.5f;V D3=dv(e1-.6f);V H=E+D3*hit(D3,true);fprintf(stderr,"врата %3d: долу %.3f %.3f %.3f  под него %.3f %.3f %.3f  горе %.3f %.3f %.3f\n",az,C.x,C.y,C.z,Q.x,Q.y,Q.z,H.x,H.y,H.z);}}
