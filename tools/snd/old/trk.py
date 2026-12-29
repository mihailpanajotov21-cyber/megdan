import sys,numpy as np,wave
from scipy.signal import resample_poly,stft,butter,sosfiltfilt
sys.path.insert(0,'/home/claude/es/ast');import judge as J
SR=22050
def load(k):
    x,sr=J.rd(f'/home/claude/es/fsd/w/{k}.wav');return resample_poly(x,SR,sr) if sr!=SR else x
def track(x,cyl,lo=700,hi=9000,win=.16,hop=.01,jump=.035,half=.25,H=(1,2,3,4,.5,1.5)):
    """обороти по кадри: ff=цил*об/120 е честотата на гърмежите"""
    n=int(win*SR);h=int(hop*SR);N=16384;X=np.pad(x,(n//2,n//2));T=(len(X)-n)//h+1;w=np.hanning(n)
    F=np.stack([np.abs(np.fft.rfft(X[i*h:i*h+n]*w,N)) for i in range(T)]);df=SR/N
    # изсветляване: спрямо околните честоти
    L=np.log(F+1e-6);k=int(60/df);c=np.cumsum(np.pad(L,((0,0),(k+1,k)),mode='edge'),1);E=np.maximum(0,L-(c[:,2*k+1:]-c[:,:-2*k-1])/(2*k+1))
    r=np.exp(np.arange(np.log(lo),np.log(hi),.008));ff=r*cyl/120;S=np.zeros((T,len(r)))
    W={1:1.,2:.7,3:.5,4:.35,.5:half,1.5:half}
    for q in H:
        ix=np.clip((ff*q/df).round().astype(int),0,N//2);S+=W[q]*(np.maximum(np.maximum(E[:,ix],E[:,np.maximum(ix-1,0)]),E[:,np.minimum(ix+1,N//2)])*(ff*q<SR/2-100))
    for q in (.25,.75,1.25): # между хармониците трябва да е празно
        ix=np.clip((ff*q/df).round().astype(int),0,N//2);S-=.25*E[:,ix]
    m=int(jump/.008)+1;D=np.zeros_like(S);B=np.zeros(S.shape,int);D[0]=S[0]
    for t in range(1,T):
        best=np.full(len(r),-1e9);bi=np.zeros(len(r),int)
        for d in range(-m,m+1):
            v=np.full(len(r),-1e9);v[max(0,d):len(r)+min(0,d)]=D[t-1][max(0,-d):len(r)-max(0,d)]-.12*abs(d);u=v>best;best[u]=v[u];bi[u]=np.arange(len(r))[u]-d
        D[t]=S[t]+best;B[t]=bi
    p=np.zeros(T,int);p[-1]=D[-1].argmax()
    for t in range(T-1,0,-1): p[t-1]=B[t,p[t]]
    R=r[p];ker=np.hanning(9);ker/=ker.sum();R=np.exp(np.convolve(np.pad(np.log(R),4,mode='edge'),ker,'valid'));return R,np.arange(T)*hop,S[np.arange(T),p]
