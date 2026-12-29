"""Опаковка: 4 бита на отчет, предсказване с 10 коефициента за всеки кръг (много по-малко шум от обикновения IMA ADPCM)"""
import numpy as np,json,struct,os
from numba import njit
ST=np.array([7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767.])/16
IX=np.array([-1,-1,-1,-1,2,4,6,8])
ORD=10
def lpc(x,o=ORD):
    R=np.fft.irfft(abs(np.fft.rfft(x*32768,2*len(x)))**2)[:o+1];R=R*np.exp(-.5*(2*np.pi*25/16000*np.arange(o+1))**2);R[0]*=1+1e-5
    T=np.array([[R[abs(i-j)] for j in range(o)] for i in range(o)]);a=np.linalg.solve(T,R[1:]);return np.round(a*.996**np.arange(1,o+1),5)
@njit(cache=True)
def enc(x,a,q0,B=12):
    """пази B най-добри пътя наведнъж и избира накрая: по-малко шум при същия файл"""
    n=len(x);o=len(a);H=np.zeros((B,o));Q=np.full(B,q0);E=np.full(B,1e30);E[0]=0.;code=np.zeros((n,B),np.uint8);par=np.zeros((n,B),np.uint8);H2=np.zeros((B,o));Q2=np.zeros(B,np.int64);ce=np.zeros(B*3);cc=np.zeros(B*3,np.int64);cv=np.zeros(B*3)
    for i in range(n):
        m=0
        for b in range(B):
            if E[b]>1e29:
                for j in range(3): ce[m]=1e30;cc[m]=0;cv[m]=0;m+=1
                continue
            p=0.
            for k in range(o): p+=a[k]*H[b,k]
            s=ST[Q[b]];d=x[i]-p;c=8 if d<0 else 0;d=abs(d);t=int(d/s*4)
            for j in (-1,0,1):
                u=min(7,max(0,min(7,t)+j));
                if j!=0 and u==min(7,t): ce[m]=1e30;cc[m]=0;cv[m]=0;m+=1;continue
                e=(u+.5)*s*.25;v=p-e if c else p+e;w=v-x[i];ce[m]=E[b]+w*w;cc[m]=c|u;cv[m]=v;m+=1
        ix=np.argsort(ce)[:B]
        for b in range(B):
            z=ix[b];pb=z//3;code[i,b]=cc[z];par[i,b]=pb
            if ce[z]>1e29: E[b]=1e30;continue
            for k in range(o-1,0,-1): H2[b,k]=H[pb,k-1]
            H2[b,0]=cv[z];Q2[b]=max(0,min(88,Q[pb]+IX[cc[z]&7]))
        for b in range(B):
            z=ix[b]
            if ce[z]>1e29: E[b]=1e30
            else:
                for k in range(o): H[b,k]=H2[b,k]
                Q[b]=Q2[b]
        E0=ce[ix[0]]
        for b in range(B):
            if ce[ix[b]]<1e29: E[b]=ce[ix[b]]
        # два еднакви пътя не носят нищо
        for b in range(1,B):
            for g in range(b):
                if E[b]<1e29 and E[g]<1e29 and Q[b]==Q[g] and abs(H[b,0]-H[g,0])<1e-9 and abs(H[b,1]-H[g,1])<1e-9: E[b]=1e30
    b=0;out=np.zeros(n,np.uint8)
    for i in range(n-1,-1,-1): out[i]=code[i,b];b=par[i,b]
    return out
@njit(cache=True)
def dec(c,a,q):
    n=len(c);o=len(a);x=np.zeros(n+o)
    for i in range(n):
        m=c[i]&7;e=(m+.5)*ST[q]*.25;v=0.
        for k in range(o): v+=a[k]*x[i+o-1-k]
        v=v-e if c[i]&8 else v+e;q=max(0,min(88,q+IX[m]));x[i+o]=v
    return x[o:]
PRE=96
def encode(x):
    """отпред се записва и краят на кръга (PRE отчета), за да е влязъл в крак още от първия отчет; играта ги маха"""
    a=lpc(x);x=np.concatenate([x[-PRE:],x]);X=x*32768.;best=(1e99,)
    for q in (24,40,56):
        c=enc(X[:3000],a,q);y=dec(c,a,q);e=((y-X[:3000])**2).mean()
        if e<best[0]: best=(e,q)
    q=best[1];c=enc(X,a,q);y=dec(c,a,q);e=((y-X)[PRE:]**2).mean();snr=10*np.log10((X*X).mean()/e);c=np.append(c,0) if len(c)%2 else c
    return a,q,(c[::2]|(c[1::2]<<4)).astype('u1').tobytes(),y[PRE:]/32768,snr
def pack(path,meta,parts,rate=16000):
    blob=b'';L=[];S=[]
    for tag,rpm,y in parts:
        a,q,b,d,s=encode(y);L.append([tag,round(float(rpm),2),len(y)+PRE,PRE,q,len(blob),[float(v) for v in a]]);blob+=b;S.append(s)
    h=json.dumps({**meta,'rate':rate,'loops':L},separators=(',',':')).encode();h+=b' '*(-len(h)%4);open(path,'wb').write(struct.pack('<I',len(h))+h+blob);return os.path.getsize(path),S
