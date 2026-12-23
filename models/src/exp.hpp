#pragma once
#include "tin.hpp"
#include "bake.hpp"
struct Out{string name,node,mat;Mesh m;bool mir;vector<float>ao;};
inline V3 toG(V3 p,double xc){return V3(-p.y*0.001,p.z*0.001,-(p.x-xc)*0.001);}
// печена светлина, махане на невидимото, опростяване, запис
inline void bakeExport(vector<Part>&P,const Spec*S,WheelSpec*wf,WheelSpec*wr,const string&out,double es,double fin,double xc,bool gnd,int N1=96,bool keepAll=false){double t0=now();vector<Out>O;for(auto&p:P){p.err*=es;Mesh m=buildPart(p,true);if(!m.idx.empty())O.push_back({p.name,p.node,p.mat,m,p.mir,{}});}
 if(wf)for(int ax=0;ax<2;ax++)for(auto&k:buildWheel(ax?*wr:*wf))O.push_back({k.name,string(k.fixed?"hub":"wheel")+(ax?"R":"F"),k.mat,k.m,true,{}});
 auto tr=[](const string&m){return m=="glass"||m=="lens";};auto place=[&](const Out&o){Mesh m=o.m;int ax=-1;if(o.node=="wheelF"||o.node=="hubF")ax=0;if(o.node=="wheelR"||o.node=="hubR")ax=1;if(ax>=0){V3 c(ax?S->wb:0,ax?S->yor-S->wr/2:S->yof-S->wf/2,ax?S->rr:S->rf);for(auto&p:m.p)p=p+c;}return m;};
 BVH A;for(auto&o:O){if(tr(o.mat))continue;Mesh m=place(o);A.addMesh(m);if(o.mir)A.addMesh(mirrorY(m));}A.build();int before=0,after=0;
 for(auto&o:O){Mesh m=place(o);size_t n=m.p.size();vector<float>ao(n);vector<char>sn(n,1);bool inner=o.node=="body";
  #pragma omp parallel for schedule(dynamic,256)
  for(size_t i=0;i<n;i++){float a;char s1;aoPoint(A,m.p[i],m.n[i],N1,i*7+1,a,s1);ao[i]=tr(o.mat)?1:a;sn[i]=s1;}
  before+=m.tris()*(o.mir?2:1);Mesh r;r.p=o.m.p;r.n=o.m.n;for(size_t t=0;t+2<m.idx.size();t+=3){uint32_t a=m.idx[t],b=m.idx[t+1],d=m.idx[t+2];bool k=keepAll||!inner||sn[a]||sn[b]||sn[d];if(!k){V3 p=(m.p[a]+m.p[b]+m.p[d])*(1/3.),nn=(m.n[a]+m.n[b]+m.n[d]).norm();float x;char s1;aoPoint(A,p,nn,20,t,x,s1);k=s1;}if(k){r.idx.push_back(a);r.idx.push_back(b);r.idx.push_back(d);}}
  if(r.tris()>200&&inner){size_t nv=r.p.size();vector<float>pos(nv*3),at(nv*4);for(size_t i=0;i<nv;i++){pos[i*3]=r.p[i].x-r.p[0].x;pos[i*3+1]=r.p[i].y-r.p[0].y;pos[i*3+2]=r.p[i].z-r.p[0].z;at[i*4]=r.n[i].x;at[i*4+1]=r.n[i].y;at[i*4+2]=r.n[i].z;at[i*4+3]=ao[i];}float w[4]={0.16f,0.16f,0.16f,0.05f};float sc=meshopt_simplifyScale(pos.data(),nv,12),re;vector<uint32_t>o2(r.idx.size());size_t k=meshopt_simplifyWithAttributes(o2.data(),r.idx.data(),r.idx.size(),pos.data(),nv,12,at.data(),16,w,4,nullptr,0,(float)(fin/sc),0,&re);o2.resize(k);r.idx=o2;}
  vector<uint32_t>rm(r.p.size(),~0u);Mesh z;vector<float>za;for(auto&i:r.idx){if(rm[i]==~0u){rm[i]=z.p.size();z.p.push_back(r.p[i]);z.n.push_back(r.n[i]);za.push_back(ao[i]);}i=rm[i];}z.idx=r.idx;o.m=z;o.ao=za;after+=z.tris()*(o.mir?2:1);}
 if(gnd){const int W=224,H=112;vector<uint8_t>g(W*H);double cx=S->wb/2;
  #pragma omp parallel for schedule(dynamic,64)
  for(int i=0;i<W*H;i++){double x=cx+((i%W+0.5)/W-0.5)*6400,y=((i/W+0.5)/H-0.5)*3200;double s=0;const int N=96;double r1=((i*2654435761u)>>8)/16777216.0;for(int k=0;k<N;k++){double u=(k+0.5)/N,ph=2*M_PI*(k*0.618033988+r1);double r=sqrt(u);float o[3]={(float)x,(float)y,0.5f},d[3]={(float)(r*cos(ph)),(float)(r*sin(ph)),(float)sqrt(1-u)};if(A.hit(o,d,6000)>=5999)s+=1;}g[i]=(uint8_t)(255*pow(s/N,0.9)+0.5);}FILE*f=fopen((out+".gnd").c_str(),"wb");fwrite(g.data(),1,g.size(),f);fclose(f);}
 FILE*f=fopen(out.c_str(),"wb");string js="[";vector<float>vb;vector<uint32_t>ib;for(auto&o:O){if(o.m.idx.empty())continue;bool lc=o.node.substr(0,5)=="wheel"||o.node.substr(0,3)=="hub";meshopt_optimizeVertexCache(o.m.idx.data(),o.m.idx.data(),o.m.idx.size(),o.m.p.size());vector<uint32_t>rm(o.m.p.size(),~0u);uint32_t nx=0;Mesh z;z.p.resize(o.m.p.size());z.n=z.p;vector<float>za(z.p.size());for(auto&k:o.m.idx){if(rm[k]==~0u){rm[k]=nx;z.p[nx]=o.m.p[k];z.n[nx]=o.m.n[k];za[nx]=o.ao[k];nx++;}k=rm[k];}
  char b[300];snprintf(b,300,"%s{\"n\":\"%s\",\"o\":\"%s\",\"m\":\"%s\",\"r\":%d,\"v\":%u,\"i\":%zu}",js.size()>1?",":"",o.name.c_str(),o.node.c_str(),o.mat.c_str(),o.mir?1:0,nx,o.m.idx.size());js+=b;for(uint32_t k=0;k<nx;k++){V3 p=lc?V3(-z.p[k].y*0.001,z.p[k].z*0.001,-z.p[k].x*0.001):toG(z.p[k],xc);V3 n(-z.n[k].y,z.n[k].z,-z.n[k].x);float a[7]={(float)p.x,(float)p.y,(float)p.z,(float)n.x,(float)n.y,(float)n.z,za[k]};vb.insert(vb.end(),a,a+7);}ib.insert(ib.end(),o.m.idx.begin(),o.m.idx.end());}
 js+="]";uint32_t L=js.size();fwrite(&L,4,1,f);fwrite(js.data(),1,L,f);fwrite(vb.data(),4,vb.size(),f);fwrite(ib.data(),4,ib.size(),f);fclose(f);if(getenv("STAT"))for(auto&o:O)if(o.m.tris()>700)fprintf(stderr,"   %-9s %-9s %6d%s\n",o.name.c_str(),o.mat.c_str(),o.m.tris(),o.mir?" x2":"");
 fprintf(stderr,"%s: %d -> %d tris %.1fs\n",out.c_str(),before,after,now()-t0);}
