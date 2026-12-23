// Леки модели за съперниците: слива мрежите по материал и ги опростява. ./out/lod вход изход каросерия_мм колело_мм
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <cstring>
#include <cmath>
#include <map>
#include <string>
#include <vector>
#include <algorithm>
#include <array>
#include "../lib/moz/src/meshoptimizer.h"
using namespace std;struct M{string n,o,m;int r;vector<float>v;vector<uint32_t>i;};
static string fld(const string&s,const char*k){string q=string("\"")+k+"\":";size_t a=s.find(q);a+=q.size();if(s[a]=='"'){size_t b=s.find('"',a+1);return s.substr(a+1,b-a-1);}size_t b=s.find_first_of(",}",a);return s.substr(a,b-a);}
int main(int c,char**v){FILE*f=fopen(v[1],"rb");fseek(f,0,2);size_t N=ftell(f);rewind(f);vector<char>d(N);if(fread(d.data(),1,N,f)!=N)return 1;fclose(f);uint32_t L;memcpy(&L,d.data(),4);string js(d.data()+4,L);float eb=atof(v[3])/1000,ew=atof(v[4])/1000;
 vector<M>A;size_t p=0;while((p=js.find('{',p))!=string::npos){size_t e=js.find('}',p);string s=js.substr(p,e-p+1);p=e;M m;m.n=fld(s,"n");m.o=fld(s,"o");m.m=fld(s,"m");m.r=atoi(fld(s,"r").c_str());m.v.resize(7*atoi(fld(s,"v").c_str()));m.i.resize(atoi(fld(s,"i").c_str()));A.push_back(m);}
 char*q=d.data()+4+L;for(auto&m:A){memcpy(m.v.data(),q,m.v.size()*4);q+=m.v.size()*4;}for(auto&m:A){memcpy(m.i.data(),q,m.i.size()*4);q+=m.i.size()*4;}
 map<string,M>G;auto same=[](string m){ // дребните материали се сливат, за да са по-малко
   if(m=="groove"||m=="frit"||m=="dashtrim"||m=="alcantara"||m=="fabric"||m=="rad"||m=="belt"||m=="strap")return string("black");if(m=="alucast"||m=="titan"||m=="darkchrome"||m=="mirror"||m=="bare")return string("alu");return m;};
 for(auto&m:A){bool w=m.o.substr(0,5)=="wheel",h=m.o.substr(0,3)=="hub";if(h&&m.m!="caliper")continue;if(m.m.substr(0,3)=="cab"&&m.m!="cabin"&&m.m!="cage"&&m.m!="cabtub")continue;if(w&&(m.m=="alu"||m.m=="groove"||m.m=="black"||m.m=="satin"))continue;string mt=w||h?m.m:same(m.m),k=m.o+"|"+mt+"|"+to_string(m.r);M&g=G[k];g.n=m.n;g.o=m.o;g.m=mt;g.r=m.r;uint32_t b=g.v.size()/7;g.v.insert(g.v.end(),m.v.begin(),m.v.end());for(auto i:m.i)g.i.push_back(i+b);}
 vector<M>O;int tot=0;for(auto&kv:G){M&m=kv.second;size_t n=m.v.size()/7;bool w=m.o!="body";float e=w?ew:eb;if(m.m=="glass"||m.m=="lens")e*=.8;if(m.m=="black"||m.m=="satin"||m.m=="carbon"||m.m=="cage")e*=1.6;if(m.m=="caliper")e*=1.6;if(m.m=="rubber")e*=1.3;
  vector<float>P(n*3),T(n*4);for(size_t i=0;i<n;i++){for(int k=0;k<3;k++){P[i*3+k]=m.v[i*7+k];T[i*4+k]=m.v[i*7+3+k];}T[i*4+3]=m.v[i*7+6];}
  // сливане на еднакви точки с близки нормали
  vector<uint32_t>rm(n);meshopt_Stream st[1]={{P.data(),12,12}};size_t un=meshopt_generateVertexRemapMulti(rm.data(),m.i.data(),m.i.size(),n,st,1);vector<float>P2(un*3),T2(un*4,0.f);meshopt_remapVertexBuffer(P2.data(),P.data(),n,12,rm.data());vector<float>cn(un,0.f);for(size_t i=0;i<n;i++){if(rm[i]==~0u)continue;for(int k=0;k<4;k++)T2[rm[i]*4+k]+=T[i*4+k];cn[rm[i]]+=1;}for(size_t i=0;i<un;i++){float l=sqrt(T2[i*4]*T2[i*4]+T2[i*4+1]*T2[i*4+1]+T2[i*4+2]*T2[i*4+2])+1e-9;for(int k=0;k<3;k++)T2[i*4+k]/=l;T2[i*4+3]/=max(1.f,cn[i]);}
  vector<uint32_t>I(m.i.size()),R(m.i.size());meshopt_remapIndexBuffer(I.data(),m.i.data(),m.i.size(),rm.data());float w4[4]={.10f,.10f,.10f,.02f},re,sc=meshopt_simplifyScale(P2.data(),un,12);size_t k=meshopt_simplifyWithAttributes(R.data(),I.data(),I.size(),P2.data(),un,12,T2.data(),16,w4,4,nullptr,0,e/sc,meshopt_SimplifyPrune,&re);R.resize(k);
  size_t cap=w?(m.m=="rim"?2400:m.m=="rubber"?1500:m.m=="disc"?160:240):1u<<30;if(k>cap){vector<uint32_t>Q(R.size());size_t z=meshopt_simplifySloppy(Q.data(),R.data(),R.size(),P2.data(),un,12,cap,w?.09f:.05f,&re);if(z){Q.resize(z);R=Q;}}
  if(R.empty())continue;
  // нови нормали: средни по лицата, с ъгъл 40 градуса
  vector<float>FN(R.size());size_t nt=R.size()/3;for(size_t t=0;t<nt;t++){float*a=&P2[R[t*3]*3],*b=&P2[R[t*3+1]*3],*g=&P2[R[t*3+2]*3];float x=(b[1]-a[1])*(g[2]-a[2])-(b[2]-a[2])*(g[1]-a[1]),y=(b[2]-a[2])*(g[0]-a[0])-(b[0]-a[0])*(g[2]-a[2]),z=(b[0]-a[0])*(g[1]-a[1])-(b[1]-a[1])*(g[0]-a[0]);FN[t*3]=x;FN[t*3+1]=y;FN[t*3+2]=z;}
  vector<vector<uint32_t>>adj(un);for(size_t t=0;t<nt;t++)for(int k2=0;k2<3;k2++)adj[R[t*3+k2]].push_back(t);
  M o;o.n=m.n;o.o=m.o;o.m=m.m;o.r=m.r;map<array<int,4>,uint32_t>key;for(size_t t=0;t<nt;t++){float*fn=&FN[t*3];float fl=sqrt(fn[0]*fn[0]+fn[1]*fn[1]+fn[2]*fn[2])+1e-12;for(int k2=0;k2<3;k2++){uint32_t x=R[t*3+k2];float s[3]={0,0,0};for(auto u:adj[x]){float*g=&FN[u*3];float gl=sqrt(g[0]*g[0]+g[1]*g[1]+g[2]*g[2])+1e-12;if((g[0]*fn[0]+g[1]*fn[1]+g[2]*fn[2])/(gl*fl)>.72)for(int j=0;j<3;j++)s[j]+=g[j];}float l=sqrt(s[0]*s[0]+s[1]*s[1]+s[2]*s[2])+1e-12;array<int,4>K={(int)x,(int)lround(s[0]/l*30),(int)lround(s[1]/l*30),(int)lround(s[2]/l*30)};auto it=key.find(K);uint32_t id;if(it==key.end()){id=o.v.size()/7;key[K]=id;float a[7]={P2[x*3],P2[x*3+1],P2[x*3+2],s[0]/l,s[1]/l,s[2]/l,T2[x*4+3]};o.v.insert(o.v.end(),a,a+7);}else id=it->second;o.i.push_back(id);}}
  tot+=o.i.size()/3*(o.r?2:1);O.push_back(o);}
 string J="[";vector<float>vb;vector<uint32_t>ib;for(auto&m:O){size_t n=m.v.size()/7;vector<uint32_t>I(m.i.size()),rm(n);meshopt_optimizeVertexCache(I.data(),m.i.data(),m.i.size(),n);meshopt_optimizeVertexFetchRemap(rm.data(),I.data(),I.size(),n);vector<float>V(m.v.size());meshopt_remapVertexBuffer(V.data(),m.v.data(),n,28,rm.data());meshopt_remapIndexBuffer(I.data(),I.data(),I.size(),rm.data());char b[300];snprintf(b,300,"%s{\"n\":\"%s\",\"o\":\"%s\",\"m\":\"%s\",\"r\":%d,\"v\":%zu,\"i\":%zu}",J.size()>1?",":"",m.n.c_str(),m.o.c_str(),m.m.c_str(),m.r,n,I.size());J+=b;vb.insert(vb.end(),V.begin(),V.end());ib.insert(ib.end(),I.begin(),I.end());if(getenv("STAT"))fprintf(stderr,"  %s/%s %zu%s\n",m.o.c_str(),m.m.c_str(),I.size()/3,m.r?" x2":"");}
 J+="]";L=J.size();f=fopen(v[2],"wb");fwrite(&L,4,1,f);fwrite(J.data(),1,L,f);fwrite(vb.data(),4,vb.size(),f);fwrite(ib.data(),4,ib.size(),f);fclose(f);printf("%s %d триъгълника\n",v[2],tot);}
