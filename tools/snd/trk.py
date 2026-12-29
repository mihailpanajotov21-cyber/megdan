"""Следи оборотите на двигателя в запис"""
import numpy as np
from rec import rd
from scipy.signal import resample_poly
SR=24000
def viterbi(x,cyl,lo,hi,win=.12,hop=.01,jump=.03,fmax=2500,W=None,A=None):
    """обороти по кадри. ff=цил*об/120 е честотата на гърмежите; гледа и половинките"""
    n=int(win*SR);h=int(hop*SR);N=16384;X=np.pad(x,(n//2,n//2+n));T=len(x)//h+1;w=np.hanning(n);df=SR/N
    F=np.stack([np.abs(np.fft.rfft(X[i*h:i*h+n]*w,N))[:int(fmax*1.3/df)] for i in range(T)])
    L=np.log(F+1e-5);k=int(70/df);c=np.cumsum(np.pad(L,((0,0),(k+1,k)),mode='edge'),1);E=np.clip(L-(c[:,2*k+1:]-c[:,:-2*k-1])/(2*k+1),0,3)
    r=np.exp(np.arange(np.log(lo),np.log(hi),.006));fc=r/120;S=np.zeros((T,len(r)))
    W=W or {cyl:1.,2*cyl:.8,3*cyl:.6,4*cyl:.5,5*cyl:.4,cyl/2:.35,1.5*cyl:.35,2.5*cyl:.25}
    for q,g in W.items():
        ix=(fc*q/df).round().astype(int);ok=fc*q<fmax;ix=np.clip(ix,1,F.shape[1]-2);S+=g*np.maximum(np.maximum(E[:,ix],E[:,ix-1]),E[:,ix+1])*ok
    if A: # коридор около отчетените на око точки
        g=np.interp(np.arange(T)*hop,[a[0] for a in A],np.log([a[1] for a in A]));S-=60*np.maximum(0,abs(np.log(r)[None]-g[:,None])-.17)
    m=int(jump/.006)+1;D=np.zeros_like(S);B=np.zeros(S.shape,int);D[0]=S[0];nr=len(r)
    for t in range(1,T):
        best=np.full(nr,-1e9);bi=np.zeros(nr,int)
        for d in range(-m,m+1):
            v=np.full(nr,-1e9);v[max(0,d):nr+min(0,d)]=D[t-1][max(0,-d):nr-max(0,d)]-.10*abs(d);u=v>best;best[u]=v[u];bi[u]=np.arange(nr)[u]-d
        D[t]=S[t]+best;B[t]=bi
    p=np.zeros(T,int);p[-1]=D[-1].argmax()
    for t in range(T-1,0,-1): p[t-1]=B[t,p[t]]
    R=r[p];ker=np.hanning(9);ker/=ker.sum();return np.exp(np.convolve(np.pad(np.log(R),4,mode='edge'),ker,'valid')),np.arange(T)*hop,S[np.arange(T),p]
def refine(x,R,t,cyl,it=3,cyc=8,fmax=2500):
    """уточнява оборотите в ъглова област с дълъг прозорец"""
    xs=resample_poly(x,4,1);
    for j in range(it):
        ph=np.concatenate([[0],np.cumsum((R[:-1]+R[1:])/2/120*np.diff(t))]);K=16;ppc=512 # отчети на цикъл
        nC=ph[-1];g=np.arange(int(nC*ppc))/ppc;tt=np.interp(g,ph,t);y=np.interp(tt*SR*4,np.arange(len(xs)),xs)
        L=int(cyc*ppc);hop=ppc//2;w=np.hanning(L);cen=[];dv=[];conf=[]
        rat=np.exp(np.linspace(-.02,.02,41)/(1+j))
        for a in range(0,len(y)-L,hop):
            Y=np.abs(np.fft.rfft(y[a:a+L]*w,L*4));mr=np.interp(tt[a+L//2],t,R);best=np.zeros(len(rat))
            ks=np.arange(1,int(min(fmax/(mr/120),120)));ks=ks[(ks%(cyl/2)==0)|(ks<2*cyl)]
            ix=(ks[None]*rat[:,None]*cyc*4);i0=ix.astype(int);V=Y[i0]*(1-(ix-i0))+Y[i0+1]*(ix-i0)
            loc=np.array([np.mean(Y[max(0,int(k*cyc*4)-16):int(k*cyc*4)+16]) for k in ks])+1e-9
            sc=np.minimum(V/loc,4).sum(1);b=sc.argmax();cen.append(tt[a+L//2]);dv.append(np.log(rat[b]) if sc[b]>1.05*np.median(sc) else 0);conf.append(sc[b]/np.median(sc))
        if len(dv)<4: break
        dv=np.array(dv);ker=np.hanning(7);ker/=ker.sum();dv=np.convolve(np.pad(dv,3,mode='edge'),ker,'valid');R=R*np.exp(np.interp(t,cen,dv))
    return R,np.interp(t,cen,conf) if len(dv)>=4 else np.ones(len(t))
def angular(x,R,t,M=1024):
    xs=resample_poly(x,4,1);ph=np.concatenate([[0],np.cumsum((R[:-1]+R[1:])/2/120*np.diff(t))]);n=int(ph[-1]);g=np.arange(n*M)/M;tt=np.interp(g,ph,t);y=np.interp(tt*SR*4,np.arange(len(xs)),xs)
    return y.reshape(n,M),np.interp(np.arange(n)+.5,ph,R),np.interp(np.arange(n)+.5,ph,t)
