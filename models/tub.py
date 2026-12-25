# Вътрешна обшивка на суперколите: пипа out/g_ID.bin след ./out/fleet и преди ./out/lod
# 1) маха гърба на страничните въздухозаборници, който се виждаше през стъклата; 2) добавя под, врати, преградата отпред и отзад (материал cabtub)
import json,struct,sys,numpy as np
SILL={'sokol':.736,'brasnach':.762,'zmey':.750,'hala':.693,'musala':.750,'overkill':.735}
def load(f):
    d=open(f,'rb').read();L=struct.unpack('<I',d[:4])[0];J=json.loads(d[4:4+L]);o=4+L;V=[];I=[]
    for m in J: n=int(m['v']);V.append(np.frombuffer(d,np.float32,n*7,o).reshape(n,7).copy());o+=n*28
    for m in J: n=int(m['i']);I.append(np.frombuffer(d,np.uint32,n,o).reshape(-1,3).copy());o+=n*4
    return J,V,I
def save(f,J,V,I):
    for m,v,i in zip(J,V,I): m['v']=len(v);m['i']=i.size
    t=json.dumps(J,separators=(',',':')).encode();open(f,'wb').write(struct.pack('<I',len(t))+t+b''.join(v.astype('<f4').tobytes() for v in V)+b''.join(i.astype('<u4').tobytes() for i in I))
def order(v,t): # точките по реда на първа употреба, както ги иска пакетирането
    u,fi=np.unique(t.ravel(),return_index=True);u=u[np.argsort(fi)];mp=np.zeros(len(v),np.uint32);mp[u]=np.arange(len(u));return v[u],mp[t]
def tub(x):
    P=[];T=[]
    def quad(a,b,c,d,n,ao): # редът на точките се обръща, ако лицето гледа обратно
        q=np.array([a,b,c,d],float);m=np.cross(q[1]-q[0],q[2]-q[0]);k=len(P)
        for p,s in zip(q,ao): P.append([*p,*n,s])
        T.extend([[k,k+1,k+2],[k,k+2,k+3]] if m@np.array(n)>0 else [[k,k+2,k+1],[k,k+3,k+2]])
    zf,zm,zr,yt,yf,w=.76,.50,-.60,.808,.14,.60;xf=x-.075
    for s in (1,-1):
        n=np.array([-s*.96,.28,0.]);n/=np.linalg.norm(n)
        quad([s*(x-.012),yt,zm],[s*(x-.012),yt,zr],[s*w,yf,zr],[s*w,yf,zm],n,(.75,.75,.35,.35))
        quad([s*xf,.735,zf],[s*(x-.012),yt,zm],[s*w,yf,zm],[s*w,yf,zf],n,(.6,.75,.35,.3))
    quad([-w,yf,zf],[w,yf,zf],[w,yf,zr],[-w,yf,zr],[0,1,0],(.35,.35,.35,.35))
    quad([-xf,.735,zf],[xf,.735,zf],[w,yf,zf],[-w,yf,zf],[0,0,-1],(.5,.5,.3,.3))
    quad([-(x-.012),yt,zr],[x-.012,yt,zr],[w,yf,zr],[-w,yf,zr],[0,0,1],(.6,.6,.35,.35))
    quad([-.50,.875,zr-.01],[.50,.875,zr-.01],[x-.012,yt,zr],[-(x-.012),yt,zr],[0,0,1],(.7,.7,.6,.6))
    return np.array(P,np.float32),np.array(T,np.uint32)
for c in sys.argv[1:]:
    f=f'/home/claude/car/out/g_{c}.bin';J,V,I=load(f);K=[k for k,m in enumerate(J) if m['m']!='cabtub'];J=[J[k] for k in K];V=[V[k] for k in K];I=[I[k] for k in K];cut=0;x=SILL[c]
    for k,m in enumerate(J):
        if m['o']!='body' or m['m'] not in('paint','paint2','black','satin','groove','frit','carbon'):continue
        v,t=V[k],I[k];p=v[t,:3].mean(1);n=v[t,3:6].mean(1);s=np.sign(p[:,0]);ax=np.abs(p[:,0])
        bad=(p[:,2]>-.60)&(p[:,2]<-.06)&(p[:,1]>.28)&(p[:,1]<.84)&(ax<x-.03)&(ax>.40)&(n[:,0]*s<-.12)
        cut+=bad.sum();t=t[~bad];V[k],I[k]=order(v,t)
    P,T=order(*tub(x));J.append({'n':'tub','o':'body','m':'cabtub','r':0,'v':0,'i':0});V.append(P);I.append(T);save(f,J,V,I);print(c,'махнати',cut,'добавени',len(T))
