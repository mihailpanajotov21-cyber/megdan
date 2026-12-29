"""Двигател от запис: записът се развива по ъгъл на колянния вал, всяка поредна честота (кратна на един работен цикъл) се
измерва отделно от шума, и от тях се сглобява безшевен кръг на точни обороти. Нищо не е от чужд двигател и нищо не е синтезатор:
силата на всяка честота, фазата ѝ и шумът са измерени от записа."""
import numpy as np,pickle
from trk import SR,resample_poly;from rec import HERE
M=2048;OR=16000;import os;WB=.05
DB=pickle.load(open(HERE+'/trk.pkl','rb'))
def gsm(a,s,ax=0):
    k=np.exp(-.5*(np.arange(-int(3*s),int(3*s)+1)/s)**2);k/=k.sum();p=[(0,0)]*a.ndim;p[ax]=(len(k)//2,)*2
    return np.apply_along_axis(lambda v:np.convolve(v,k,'valid'),ax,np.pad(a,p,mode='edge'))
FG=np.geomspace(25,9000,103) # решетка по честота, 1/12 октава
def env_at(P,rc,sm): # средна сила по честота (не по поредност), гладка
    n,K=P.shape;f=np.arange(K)[None]*rc[:,None]/120;b=np.digitize(f.ravel(),FG);s=np.bincount(b,P.ravel(),minlength=104)[1:104];c=np.bincount(b,minlength=104)[1:104]
    k=np.exp(-.5*(np.arange(-30,31)/(sm*12))**2);return np.convolve(np.pad(s,30,mode='edge'),k,'valid')/np.maximum(np.convolve(np.pad(c*1.,30,mode='edge'),k,'valid'),1e-9)+1e-14
class Rec:
    """разложен запис: H[цикъл,k] чист тон, r[цикъл,M] остатък (шум и неравности), rc обороти"""
    def __init__(s,name,sm=1.6,flt=None,drop=None):
        x,R,t,cf=DB[name];xs=resample_poly(x,4,1);ph=np.concatenate([[0],np.cumsum((R[:-1]+R[1:])/2/120*np.diff(t))]);n=int(ph[-1]);g=np.arange(n*M)/M;tt=np.interp(g,ph,t)
        y=np.interp(tt*SR*4,np.arange(len(xs)),xs).reshape(n,M);s.rc=np.interp(np.arange(n)+.5,ph,R);s.tc=np.interp(np.arange(n)+.5,ph,t);s.name=name
        C=np.fft.rfft(y,axis=1)[:,:M//2]/M;f=np.arange(M//2)[None]*s.rc[:,None]/120
        # подравняване на циклите един спрямо друг
        w=((f>50)&(f<1500))*1.;T=C[0].copy();k=np.arange(M//2);sh=np.linspace(-.04,.04,81);E=np.exp(2j*np.pi*k[None]*sh[:,None]);tot=0
        for i in range(1,n):
            q=(np.conj(T)*C[i]*w[i])*np.exp(2j*np.pi*k*tot);v=(E*q).sum(1).real;d=sh[v.argmax()];tot+=d*.7;C[i]*=np.exp(2j*np.pi*k*tot);T=.8*T+.2*C[i]
        s.lev=np.sqrt((abs(C[:,1:])**2*((f>60)&(f<4000))[:,1:]).sum(1))+1e-9;lv=np.exp(gsm(np.log(s.lev),2.));C/=lv[:,None];s.lev=lv
        s.H=gsm(C.real,sm)+1j*gsm(C.imag,sm);Rz=C-s.H;s.bias=1-2*(1/(2*np.sqrt(np.pi)*sm)) ;s.C=C
        z=np.zeros((n,M//2+1),complex);z[:,:M//2]=Rz*M;s.r=np.fft.irfft(z,M,axis=1)
        s.P=abs(s.H)**2;s.N=abs(Rz)**2/max(.3,1-1/(2*np.sqrt(np.pi)*sm)) # сила на тона и на шума
        s.P=np.maximum(s.P-s.N*(1/(2*np.sqrt(np.pi)*sm)),s.P*.02);s.ok=np.ones(n,bool);hf=np.log((s.N*((f>1500)&(f<6500))).sum(1)+1e-12);pk=np.log(np.abs(s.r).max(1)/(s.r.std(1)+1e-9));md=gsm(np.array([np.median(hf[max(0,i-12):i+13]) for i in range(n)]),2);s.clean=(hf<md+.55)&(pk<np.median(pk)+.45)
        if drop is not None:
            for a,b in drop: s.ok&=~((s.rc>=a)&(s.rc<=b))
def steady(q,w=3.):
    n=len(q.rc);y=q.r.ravel();Y=np.fft.rfft(y);k=np.fft.rfftfreq(len(y),1/M);EN=env_at(q.N[q.ok&q.clean],q.rc[q.ok&q.clean],.5);cs=2.**np.arange(0,9.6,.5);lk=np.log2(np.maximum(k,.25));out=np.zeros(len(y));t=np.arange(len(y))/M
    for j,c in enumerate(cs):
        d=(lk-np.log2(c))/.5;W=np.where(abs(d)<1,np.cos(np.pi/2*np.minimum(1,abs(d)))**2,0.)
        if j==0: W[d<0]=1
        if j==len(cs)-1: W[d>0]=1
        x=np.fft.irfft(Y*W,len(y));e=gsm((x.reshape(n,M)**2).mean(1),w);e=np.interp(t,np.arange(n)+.5,np.sqrt(e+1e-16));g=np.sqrt(np.interp(np.log(np.clip(c*q.rc/120,25,9000)),np.log(FG),EN)*max(1,(W**2).sum()*M/len(y))*2);out+=x/e*np.interp(t,np.arange(n)+.5,gsm(g,1.5))
    q.r=out.reshape(n,M);return q
class Model:
    """колко силна е всяка поредна честота на всякакви обороти: собствен рисунък на двигателя × резонансите на ауспуха"""
    def __init__(s,recs,cyl,K=400,it=12):
        recs=[steady(q) for q in recs];s.cyl=cyl;s.recs=recs;s.K=K;A=[];rr=[];W=[]
        for q in recs:
            P=q.P[q.ok][:,1:K+1];N=q.N[q.ok][:,1:K+1];A.append(.5*np.log(P+1e-12));rr.append(q.rc[q.ok]);W.append(P/(P+.5*N)+.02)
        A=np.concatenate(A);rr=np.concatenate(rr);W=np.concatenate(W);k=np.arange(1,K+1);f=k[None]*rr[:,None]/120;W=W*(f<8500)*(f>30);lf=np.log(FG);b=np.clip(np.digitize(f,FG)-1,0,102)
        o=np.zeros(K);e=np.zeros(103);g=np.zeros(len(A));cl=2*cyl//2 # рисунъкът се повтаря през броя гърмежи
        for j in range(it):
            r=A-o[None]-g[:,None];s1=np.bincount(b.ravel(),(W*r).ravel(),minlength=103);s0=np.bincount(b.ravel(),W.ravel(),minlength=103);kk=np.exp(-.5*(np.arange(-12,13)/2.2)**2);e=np.convolve(np.pad(s1,12),kk,'valid')/(np.convolve(np.pad(s0,12),kk,'valid')+.5);miss=np.convolve(np.pad(s0,12),kk,'valid')<1
            if miss.any() and (~miss).any(): e[miss]=np.interp(np.flatnonzero(miss),np.flatnonzero(~miss),e[~miss])
            ef=e[b];r=A-ef-g[:,None];o=(W*r).sum(0)/(W.sum(0)+2.);m=np.array([np.average(o[i::cyl],weights=W.sum(0)[i::cyl]+1e-6) for i in range(cyl)]);m=np.tile(m,K//cyl+1)[:K];q=W.sum(0)/(W.sum(0)+12);o=q*o+(1-q)*m;o-=np.average(o,weights=W.sum(0))
            r=A-ef-o[None];g=(W*r).sum(1)/W.sum(1);g-=g.mean()
        s.o=o;s.e=e;s.err=np.sqrt(np.average((A-e[b]-o[None]-g[:,None])**2,weights=W))*8.686
    def amp(s,r,K,tol=.07):
        """амплитуди на k=1..K при r оборота: измерените, където ги има, иначе моделът"""
        k=np.arange(1,K+1);f=k*r/120;mod=np.interp(np.log(f),np.log(FG),s.e)+np.pad(s.o,(0,max(0,K-s.K)),mode='edge')[:K]
        num=np.zeros(K);den=np.zeros(K);no=np.zeros(K)
        for q in s.recs:
            w=np.exp(-.5*(np.log(q.rc/r)/tol)**2)*q.ok;w[w<.02]=0
            if w.sum()<.5: continue
            KK=min(K,q.P.shape[1]-1);num[:KK]+=(w[:,None]*q.P[:,1:KK+1]).sum(0);den[:KK]+=w.sum()
        have=den>3
        if have.any():
            mea=.5*np.log(num/np.maximum(den,1e-9)+1e-12);u=np.minimum(1,den/14)*.75;off=np.average((mea-mod)[have],weights=np.exp(2*mod[have])+1e-9);mod=np.where(have,u*mea+(1-u)*(mod+off),mod+off)
        return np.exp(mod)
    def phases(s,r,K):
        q=min(s.recs,key=lambda q:abs(np.log(q.rc/r)).min());w=np.exp(-.5*(np.log(q.rc/r)/.06)**2)*q.ok;i=int((gsm(w,3)).argmax());z=q.H[max(0,i-2):i+3,1:K+1].sum(0);p=np.angle(z);return np.pad(p,(0,K-len(p)),mode='wrap')
def loopR(recs,r,N,rg,tol=.09):
    """N цикъла остатък от записа: дълги истински парчета, слепени с равна мощност, затворени в кръг"""
    a=np.concatenate([q.rc[q.ok] for q in recs]);r=np.clip(r,np.percentile(a,6),np.percentile(a,96))
    while True:
        P=[]
        for q in recs:
            n=len(q.rc);nr=(abs(np.log(q.rc/r))<tol)&q.ok&(q.clean|(tol>1.))
            i=0
            while i<n:
                if nr[i]:
                    j=i
                    while j<n and nr[j]: j+=1
                    if j-i>=6: P.append((q,i,j))
                    i=j
                else: i+=1
        if sum(j-i for _,i,j in P)>=min(36,N*.7) and P or tol>2.5: break
        tol*=1.3
    X=2;y=np.zeros((N+X)*M);pos=0;last=None;rr=[]
    while pos<N:
        c=[p for p in P if p is not last] or P;w=np.array([j-i for _,i,j in c],float);q,i,j=c[rg.choice(len(c),p=w/w.sum())];L=min(j-i,rg.integers(12,34),N+X-pos)
        if L<X+2: L=min(j-i,N+X-pos,X+2)
        a=rg.integers(i,j-L+1);z=q.r[a:a+L].ravel().copy();F=X*M;u=np.sin(np.linspace(0,np.pi/2,F));z[:min(F,len(z))]*=u[:len(z)];z[-F:]*=u[::-1][-len(z):] if len(z)>=F else 1
        y[pos*M:pos*M+len(z)]+=z[:len(y)-pos*M];rr+=list(q.rc[a:a+L]);last=(q,i,j) if len(P)>1 else None;pos+=L-X
    y[:X*M]+=y[N*M:];return y[:N*M],np.median(rr)
def loopC(recs,r,N,rg,ph,tol=.09):
    """N цикъла истински запис (тон и шум заедно), парчетата подравнени по ъгъл и слепени; затворено в кръг"""
    a=np.concatenate([q.rc[q.ok] for q in recs]);r=np.clip(r,np.percentile(a,4),np.percentile(a,97))
    while True:
        P=[]
        for q in recs:
            n=len(q.rc);nr=(abs(np.log(q.rc/r))<tol)&q.ok&(q.clean|(tol>1.));i=0
            while i<n:
                if nr[i]:
                    j=i
                    while j<n and nr[j]: j+=1
                    if j-i>=6: P.append((q,i,j))
                    i=j
                else: i+=1
        if sum(j-i for _,i,j in P)>=min(30,N*.6) and P or tol>2.5: break
        tol*=1.25
    X=2;K=recs[0].H.shape[1];h=np.zeros((N+X)*M);y=np.zeros((N+X)*M);pos=0;last=None;rr=[];sh=np.linspace(-.5,.5,361);k=np.arange(K)
    while pos<N:
        c=[p for p in P if p is not last] or P;w=np.array([j-i for _,i,j in c],float);q,i,j=c[rg.choice(len(c),p=w/w.sum())];L=min(j-i,int(rg.integers(14,40)),N+X-pos);L=max(L,min(j-i,X+3))
        a=int(rg.integers(i,j-L+1));Hs=q.H[a:a+L];f=k*q.rc[a]/120;mz=Hs.mean(0)*((f>40)&(f<1500));p=np.pad(ph,(1,0))[:K];p=np.pad(p,(0,K-len(p)))
        d=sh[(np.exp(2j*np.pi*k[None,:120]*sh[:,None])@(mz*np.exp(-1j*p))[:120]).real.argmax()];rot=np.exp(2j*np.pi*k*d)
        z=np.zeros((L,M//2+1),complex);z[:,:K]=Hs*rot*M;hh=np.fft.irfft(z,M,axis=1).ravel()
        rz=np.roll(q.r[a:a+L].ravel(),-int(round(d*M)));F=X*M;t=np.linspace(0,1,F);ul=t;up=np.sin(t*np.pi/2);n=len(hh);e=len(h)-pos*M;m=min(n,e)
        A=np.ones(n);A[:F]=ul;A[-F:]=np.minimum(A[-F:],ul[::-1]);B=np.ones(n);B[:F]=up;B[-F:]=np.minimum(B[-F:],up[::-1])
        if n>e: # последното парче се подрязва до края
            A=A[:e];B=B[:e];A[-F:]=ul[::-1];B[-F:]=up[::-1]
        h[pos*M:pos*M+m]+=(hh[:m]*A[:m]);y[pos*M:pos*M+m]+=(rz[:m]*B[:m]);rr+=list(q.rc[a:a+L]);last=(q,i,j) if len(P)>1 else None;pos+=L-X
    for v in (h,y): v[:X*M]+=v[N*M:]
    return h[:N*M],y[:N*M],np.median(rr)
def octs(f,tab): # крива по точки {Hz: dB}
    a=np.array(sorted(tab.items()),float);return np.interp(np.log(np.maximum(f,20)),np.log(a[:,0]),a[:,1])
SOFT={40:-22,63:-9,100:-2,160:0,250:0,400:0,630:-1,900:-3.5,1250:-7,1800:-11.5,2500:-17,3500:-25,5000:-34,8000:-48}
def make(mod,r,sec=3.4,u=.5,hnr=None,noise=1.,tgt=SOFT,al=.7,drive=.5,shift=None,boost=None,seed=1,ph=None,wob=1.,tilt=0.,bw=2.2,real=0.,hs=.8,wb=WB,fm=()):
    """един кръг. u: къде е в обхвата (0 ниско, 1 високо); noise: колко шум спрямо записаното; al: колко силно се дърпа към меката крива"""
    rg=np.random.default_rng(seed+int(r*7));c=r/120;N=max(8,round(sec*c));Ns=round(N/c*OR);r=N*120*OR/Ns;c=r/120
    K=min(1000,int(7600/c));k=np.arange(1,K+1);f=k*c;A=mod.amp(r,K)
    if boost is not None: A=A*10**(boost(k,u)/20)
    ph=ph if ph is not None else mod.phases(r,K);p=ph[:K] if len(ph)>=K else np.resize(ph,K)
    # тонът: всяка честота с бавно, малко, затворено в кръг люлеене
    Y=np.zeros(N*M//2+1,complex) if False else np.zeros(Ns//2+1,complex);B=max(1,int(round(bw*Ns/OR)))
    for i in range(K):
        j0=(i+1)*N;am=np.zeros(2*B+1,complex);am[B]=1
        g=wob*(wb+.012*min(20,(i+1)/mod.cyl*2));d=np.arange(1,B+1);sp=np.exp(-.5*(d/(B*.5))**2);sp/=np.sqrt((sp**2).sum()*2)
        a=(rg.standard_normal(B)+1j*rg.standard_normal(B))*sp*g;b=(rg.standard_normal(B)+1j*rg.standard_normal(B))*sp*g*.8
        am[B+1:]+=a+1j*b;am[:B]+=(np.conj(a)+1j*np.conj(b))[::-1]
        lo,hi=j0-B,j0+B+1
        if hi<len(Y) and lo>0: Y[lo:hi]+=A[i]*np.exp(1j*p[i])*am
    HT=Y*Ns/2*2
    hz=None
    if real: hz,z,rr=loopC(mod.recs,r,N,rg,ph)
    else: z,rr=loopR(mod.recs,r,N,rg)
    Z=np.fft.rfft(z)[:Ns//2+1]*(Ns/len(z));Z=np.pad(Z,(0,max(0,Ns//2+1-len(Z))))
    F=np.fft.rfftfreq(Ns,1/OR)
    if abs(np.log(r/rr))>.05: # остатъкът е от други обороти: спектърът му се връща на мястото си по честота
        EN=env_at(np.concatenate([q.N[q.ok] for q in mod.recs]),np.concatenate([q.rc[q.ok] for q in mod.recs]),.35);h=lambda x:np.interp(np.log(np.maximum(x,25)),np.log(FG),.5*np.log(EN));Z*=np.exp(np.clip(h(F)-h(F*rr/r),-1.6,1.6))
    Z*=noise
    if hz is not None: # истинският тон, със силата на всяка честота, каквато е при тези обороти
        Q=np.fft.rfft(hz)[:Ns//2+1]*(Ns/len(hz));Q=np.pad(Q,(0,max(0,Ns//2+1-len(Q))));G=np.ones(len(Q));w=N//2
        for i in range(K):
            a,b=(i+1)*N-w,(i+1)*N+w+1
            if b<len(Q): G[a:b]=np.clip(np.sqrt((abs(HT[a:b])**2).sum()/((abs(Q[a:b])**2).sum()+1e-20)),.05,20)
        HT=(1-real)*HT+real*Q*G
    band=lambda S:np.array([ (abs(S[(F>=a/2**.25)&(F<a*2**.25)])**2).sum() for a in FG[::6]])+1e-9
    if hnr is not None: # колко тонът да е над шума по честоти {Hz: dB}
        sm3=lambda v:np.convolve(np.pad(v,2,mode='edge'),[.1,.2,.4,.2,.1],'valid');lim=octs(FG[::6],hnr);g=np.clip((10*np.log10(sm3(band(HT))/sm3(band(Z)))-lim)*hs,-30,9);Z*=10**(np.interp(np.log(np.maximum(F,25)),np.log(FG[::6]),g)/20)
    S=HT+Z
    # към меката крива, плавно (по октава), така че рисунъкът на колата остава
    ps=band(S);sm=np.convolve(np.pad(10*np.log10(ps),3,mode='edge'),np.hanning(9)[1:-1]/np.hanning(9).sum(),'valid');q=2**(shift(u) if shift else (u-.5)*.55);T=octs(FG[::6]/q,tgt)+tilt*np.log2(np.maximum(FG[::6],60)/500);e=T-sm;e-=np.average(e,weights=10**(T/10));lowk=FG[::6]<c*max(1,.9)
    G=al*np.clip(e,-30,24);G[FG[::6]>2200]=(al+(1-al)*np.clip(np.log2(FG[::6]/2200)/1.2,0,1))[FG[::6]>2200]*np.clip(e,-40,18)[FG[::6]>2200]
    for f0,wd,gd in fm: G=G+gd*np.exp(-.5*(np.log2(FG[::6]/f0)/wd)**2) # резонансите, по които се познава колата
    S*=10**(np.interp(np.log(np.maximum(F,25)),np.log(FG[::6]),G)/20)*(1/(1+(38/np.maximum(F,.1))**6))/np.sqrt(1+(F/6600)**14)
    y=np.fft.irfft(S,Ns);y/=y.std()
    # бавното люлеене на силата в кръга се изравнява
    kk=int(.2*OR);en=np.fft.irfft(np.fft.rfft(y*y)*np.exp(-.5*(np.fft.rfftfreq(Ns,1/OR)/2.2)**2),Ns);y/=np.sqrt(np.maximum(en,.2))**.8
    if drive: # съвсем леко, при 4 пъти по-висока честота
        Y=np.fft.rfft(y);o=np.fft.irfft(np.pad(Y,(0,Ns*2+1-len(Y))),Ns*4)*4;v=np.tanh(o*drive)/drive;Y=np.fft.rfft(v)[:Ns//2+1]/4;Y[F<20]=0;y=np.fft.irfft(Y/np.sqrt(1+(F/7000)**16),Ns);y/=y.std()
    return y,r
