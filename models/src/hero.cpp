#include "inside.hpp"
#include "bake.hpp"
struct Out{string name,node,mat;Mesh m;bool mir;vector<float>ao;};
static V3 G(V3 p,double xc){return V3(-p.y*0.001,p.z*0.001,-(p.x-xc)*0.001);} // към glTF оси, метри
int main(int c,char**v){double q=c>1?atof(v[1]):1;double es=c>2?atof(v[2]):1;string out=c>3?v[3]:"/home/claude/car/out/hero.bin";double cull=c>4?atof(v[4]):1;Vihren C;const Spec&S=C.S;double t0=now();auto P=C.parts(q);insideParts(C,P,q);engineParts(C,P,q);vector<Out>O;
 for(auto&p:P){p.err*=es;Mesh m=buildPart(p,true);O.push_back({p.name,p.node,p.mat,m,p.mir,{}});}
 // колела: местни координати, възли wheelF/wheelR + hub
 for(int ax=0;ax<2;ax++){WheelSpec w;w.R=ax?S.rr:S.rf;w.W=ax?S.wr:S.wf;w.rim=ax?264:250;w.rear=ax;w.q=q;w.disc=ax?188:196;w.calA=ax?M_PI-0.25:0.30;w.det=es>2.5?1:2;for(auto&k:buildWheel(w)){O.push_back({k.name,string(k.fixed?"hub":"wheel")+(ax?"R":"F"),k.mat,k.m,true,{}});}}
 fprintf(stderr,"parts %.1fs\n",now()-t0);
 auto tr=[&](const string&m){return m=="glass"||m=="lens";};auto wc=[&](int ax){return V3(ax?S.wb:0,ax?S.yor-S.wr/2:S.yof-S.wf/2,ax?S.rr:S.rf);};
 auto place=[&](const Out&o){Mesh m=o.m;if(o.node=="wheelF"||o.node=="hubF")for(auto&p:m.p)p=p+wc(0);if(o.node=="wheelR"||o.node=="hubR")for(auto&p:m.p)p=p+wc(1);return m;};
 BVH A,B;for(auto&o:O){if(tr(o.mat))continue;Mesh m=place(o);bool mv=o.node=="door"||o.node=="hood";A.addMesh(m);if(!mv)B.addMesh(m);if(o.mir){Mesh k=mirrorY(m);A.addMesh(k);if(!mv)B.addMesh(k);}}A.build();B.build();fprintf(stderr,"bvh %d tris %.1fs\n",A.T(),now()-t0);
 int before=0,after=0;for(auto&o:O){Mesh m=place(o);size_t n=m.p.size();vector<float>ao(n);vector<char>sn(n,1);bool inner=o.node=="body"||o.node=="door"||o.node=="hood"||o.node=="steering";
  #pragma omp parallel for schedule(dynamic,256)
  for(size_t i=0;i<n;i++){float a,b;char s1,s2=0;aoPoint(A,m.p[i],m.n[i],o.mat=="paint"||o.mat=="carbon"?176:64,i*7+1,a,s1);if(!s1||a<0.10){aoPoint(B,m.p[i],m.n[i],24,i*13+5,b,s2);if(o.node=="door"||o.node=="hood"){a=max(a,b*0.55f);}else a=max(a,b*0.35f);}ao[i]=tr(o.mat)?1:a;sn[i]=s1||s2;}
  before+=m.tris()*(o.mir?2:1);Mesh r;r.p=o.m.p;r.n=o.m.n;for(size_t t=0;t+2<m.idx.size();t+=3){uint32_t a=m.idx[t],b=m.idx[t+1],d=m.idx[t+2];bool k=sn[a]||sn[b]||sn[d];if(!k){V3 p=(m.p[a]+m.p[b]+m.p[d])*(1/3.),nn=(m.n[a]+m.n[b]+m.n[d]).norm();float x;char s1,s2;aoPoint(A,p,nn,16,t,x,s1);if(!s1)aoPoint(B,p,nn,16,t,x,s2);else s2=1;k=s1||s2;}if(k||!inner){r.idx.push_back(a);r.idx.push_back(b);r.idx.push_back(d);}}
  // финално опростяване с AO като признак
  if(r.tris()>300&&inner){size_t nv=r.p.size();vector<float>pos(nv*3),at(nv*4);for(size_t i=0;i<nv;i++){pos[i*3]=r.p[i].x-r.p[0].x;pos[i*3+1]=r.p[i].y-r.p[0].y;pos[i*3+2]=r.p[i].z-r.p[0].z;at[i*4]=r.n[i].x;at[i*4+1]=r.n[i].y;at[i*4+2]=r.n[i].z;at[i*4+3]=ao[i];}float w[4]={0.3f,0.3f,0.3f,0.06f};float sc=meshopt_simplifyScale(pos.data(),nv,12),re;vector<uint32_t>o2(r.idx.size());size_t k=meshopt_simplifyWithAttributes(o2.data(),r.idx.data(),r.idx.size(),pos.data(),nv,12,at.data(),16,w,4,nullptr,0,(float)(0.16*es/sc),meshopt_SimplifyLockBorder,&re);o2.resize(k);r.idx=o2;}
  vector<uint32_t>rm(r.p.size(),~0u);Mesh z;vector<float>za;for(auto&i:r.idx){if(rm[i]==~0u){rm[i]=z.p.size();z.p.push_back(r.p[i]);z.n.push_back(r.n[i]);za.push_back(ao[i]);}i=rm[i];}z.idx=r.idx;o.m=z;o.ao=za;after+=z.tris()*(o.mir?2:1);}
 fprintf(stderr,"ao+cull %d -> %d tris %.1fs\n",before,after,now()-t0);
 {const int W=224,H=112;vector<uint8_t>g(W*H);double cx=S.wb/2;
  #pragma omp parallel for schedule(dynamic,64)
  for(int i=0;i<W*H;i++){double x=cx+((i%W+0.5)/W-0.5)*6400,y=((i/W+0.5)/H-0.5)*3200;V3 n(0,0,1);double s=0;const int N=160;double r1=((i*2654435761u)>>8)/16777216.0;for(int k=0;k<N;k++){double u=(k+0.5)/N,ph=2*M_PI*(k*0.618033988+r1);double r=sqrt(u);float o[3]={(float)x,(float)y,0.5f},d[3]={(float)(r*cos(ph)),(float)(r*sin(ph)),(float)sqrt(1-u)};if(A.hit(o,d,6000)>=5999)s+=1;}g[i]=(uint8_t)(255*pow(s/N,0.9)+0.5);}
  FILE*f=fopen((out+".gnd").c_str(),"wb");fwrite(g.data(),1,g.size(),f);fclose(f);}
 // запис: JSON заглавие + сурови float32
 FILE*f=fopen(out.c_str(),"wb");string js="[";vector<float>vb;vector<uint32_t>ib;double xc=S.wb/2;for(size_t i=0;i<O.size();i++){auto&o=O[i];if(o.m.idx.empty())continue;bool lc=o.node.substr(0,5)=="wheel"||o.node.substr(0,3)=="hub";
  meshopt_optimizeVertexCache(o.m.idx.data(),o.m.idx.data(),o.m.idx.size(),o.m.p.size());vector<uint32_t>rm(o.m.p.size(),~0u);uint32_t nx=0;Mesh z;z.p.resize(o.m.p.size());z.n=z.p;vector<float>za(z.p.size());for(auto&k:o.m.idx){if(rm[k]==~0u){rm[k]=nx;z.p[nx]=o.m.p[k];z.n[nx]=o.m.n[k];za[nx]=o.ao[k];nx++;}k=rm[k];}
  char b[300];snprintf(b,300,"%s{\"n\":\"%s\",\"o\":\"%s\",\"m\":\"%s\",\"r\":%d,\"v\":%u,\"i\":%zu}",js.size()>1?",":"",o.name.c_str(),o.node.c_str(),o.mat.c_str(),o.mir?1:0,nx,o.m.idx.size());js+=b;
  for(uint32_t k=0;k<nx;k++){V3 p=lc?V3(-z.p[k].y*0.001,z.p[k].z*0.001,-z.p[k].x*0.001):G(z.p[k],xc);V3 n(-z.n[k].y,z.n[k].z,-z.n[k].x);float a[7]={(float)p.x,(float)p.y,(float)p.z,(float)n.x,(float)n.y,(float)n.z,za[k]};vb.insert(vb.end(),a,a+7);}ib.insert(ib.end(),o.m.idx.begin(),o.m.idx.end());}
 js+="]";uint32_t L=js.size();fwrite(&L,4,1,f);fwrite(js.data(),1,L,f);fwrite(vb.data(),4,vb.size(),f);fwrite(ib.data(),4,ib.size(),f);fclose(f);
 if(getenv("STAT"))for(auto&o:O)fprintf(stderr,"%-13s %-10s %7d%s\n",o.name.c_str(),o.mat.c_str(),o.m.tris(),o.mir?" x2":"");
 fprintf(stderr,"done %.1fs\n",now()-t0);}
