import sys,numpy as np,json
from trk import *
from scipy.signal import sosfilt,butter,resample_poly
OR=24000
rng=np.random.default_rng(5)
class Src:
    def __init__(s,k,cyl,lo=700,hi=9000,scale=1.,cut=None,win=.16):
        x=load(k)
        if cut: x=x[int(cut[0]*SR):int(cut[1]*SR)]
        s.k=k;R,t,q=track(x,cyl,lo,hi,win=win);s.x=resample_poly(x,4,1).astype('f');s.sr=SR*4;s.dt=t[1]
        s.R=R*scale;s.phi=np.concatenate([[0],np.cumsum(R[:-1]/120*s.dt)]) # цикли
        xx=np.pad(x,(0,SR));e=np.array([np.sqrt(np.mean(xx[max(0,int((a-.04)*SR)):int((a+.04)*SR)+1]**2)+1e-12) for a in t]);s.e=e
        d=np.gradient(np.log(R),s.dt);ker=np.hanning(15);s.d=np.convolve(d,ker/ker.sum(),'same')
        s.ok=(e>np.percentile(e,95)*.06)&(q>np.percentile(q,12))
        s.on=s.ok&(s.d>.04);s.off=s.ok&(s.d<-.06);s.any=s.ok;s.t=t
    def cyc(s,c0,n,m):
        """m отчета от n цикъла, започвайки от цикъл c0"""
        p=c0+np.arange(m)*n/m;t=np.interp(p,s.phi,s.t);y=np.interp(t*s.sr,np.arange(len(s.x)),s.x);return y
def smooth(S,k=40):
    # обвивка: плъзгаща средна по логаритмична честота
    n=len(S);i=np.arange(n);c=np.concatenate([[0],np.cumsum(S)]);a=np.clip((i*.8-k).astype(int),0,n);b=np.clip((i*1.25+k).astype(int)+1,0,n);return (c[b]-c[a])/np.maximum(1,b-a)
def loop(srcs,r,mode='on',sec=1.5,ext=.6,tol=.09,cand=26,seed=0):
    """кръг на точно r оборота. srcs: [Src]"""
    rg=np.random.default_rng(seed+int(r));pool=[]
    for tl in (tol,tol*2,.4,9):
        pool=[]
        for s in srcs:
            for m in ([mode] if tl<.4 else [mode,'any']):
                ix=np.where(getattr(s,m)&(abs(np.log(s.R/r))<tl))[0];pool+=[(s,i) for i in ix if s.phi[i]>3 and s.phi[i]<s.phi[-1]-3]
        if len({(id(s),i//4) for s,i in pool})>=10: break
    if tl>=.4: # извън записаното: най-близките по обороти
        pool.sort(key=lambda a:abs(np.log(a[0].R[a[1]]/r)));pool=pool[:max(40,len(pool)//8)]
    g=max(4,2*round(.11*r/120));hop=g//2;C=max(3,round(sec*r/120/hop))*hop;m=OR*120/r;N=round(C*m);per=N/C;G=round(g*per);H=N*hop/C
    y=np.zeros(N);w=np.zeros(N);W=np.hanning(G+2)[1:-1];K=C//hop;Rs=[]
    for k in range(K):
        at=round(k*H);ix=(at+np.arange(G))%N;best=(-9,None)
        cs=[pool[j] for j in rg.integers(0,len(pool),cand)]
        for s,i in cs:
            half=(g+1.2)/2;c0=s.phi[i]-half
            if c0<0 or c0+g+1.2>=s.phi[-1]: continue
            M=round((g+1.2)*per);z=s.cyc(c0,g+1.2,M);z/=np.sqrt(np.mean(z*z))+1e-9
            if k==0: best=(0,z[:G],s,i);break
            ref=y[ix]*(w[ix]>.02);ww=np.sqrt(np.minimum(w[ix],1))*W;L=M-G # напасване по вълната
            a=ref*ww;cc=np.array([a@z[o:o+G] for o in range(0,L,2)]);nn=np.sqrt((a@a)*np.array([((ww*z[o:o+G])**2).sum() for o in range(0,L,16)])+1e-9);nn=np.repeat(nn,8)[:len(cc)]
            q=cc/nn;o=int(q.argmax());
            if q[o]>best[0]: best=(q[o],z[o*2:o*2+G],s,i)
        z=best[1]
        if z is None or len(z)<G: continue
        y[ix]+=z*W;w[ix]+=W;Rs.append(best[2].R[best[3]])
    y/=np.maximum(w,.3);f=r/np.median(Rs)
    if f>1.12 or f<.88: # височината се мести, а тембърът на колата остава
        Y=np.fft.rfft(y);E=np.sqrt(smooth(np.abs(Y)**2))+1e-9;i=np.arange(len(E));T=np.interp(i*f**ext,i,E);Hq=np.clip(T/E,.12,6);y=np.fft.irfft(Y*Hq,N)
    return y,r,f
def master(y,drive=1.6,lo=45,pres=4.,body=2.,air=0.):
    """мощ: стяга, добавя обертонове и присъствие; кръгово, за да няма щракване"""
    N=len(y);f=np.fft.rfftfreq(N,1/OR);Y=np.fft.rfft(y);bell=lambda c,o,g:10**(g/20*np.exp(-.5*(np.log2(np.maximum(f,1)/c)/o)**2))
    Y=Y*(1/(1+(lo/np.maximum(f,.1))**6))*bell(140,.7,body);y=np.fft.irfft(Y,N);y/=np.sqrt(np.mean(y*y))+1e-9
    # изравняване на силата в кръга
    k=int(.12*OR);e=np.sqrt(np.convolve(np.tile(y*y,3),np.hanning(k)/np.hanning(k).sum(),'same')[N:2*N]);y=y/np.maximum(e,.2)**.7
    y=np.tanh(y*drive*.6+.08)-np.tanh(.08)
    Y=np.fft.rfft(y)*bell(1500,1.1,pres)*bell(3800,.9,pres*.6+air)*(1/np.sqrt(1+(f/9500)**8));y=np.fft.irfft(Y,N);y-=y.mean();return y*.18/np.sqrt(np.mean(y*y))
