from tune import *;import pickle
from scipy.signal import butter,sosfilt,fftconvolve
def rawloop(srcs,r,mode,sec=2.6,ln=.42,xf=.05,seed=1,tol=.16):
    """кръг от дълги цели парчета от записа: нищо не се осреднява, шумът и грубостта остават"""
    rg=np.random.default_rng(seed+int(r));m=OR*120/r;pool=[];tl=tol
    while len(pool)<12 and tl<3:
        pool=[]
        for s in srcs:
            for md in ([mode] if tl<.5 else [mode,'any']): 
                pool+=[(s,i) for i in np.where(getattr(s,md)&(abs(np.log(s.R/r))<tl))[0]]
        tl*=1.35
    cyc=max(3,round(ln*r/120));G=round(cyc*m);F=min(round(xf*OR),G//3);H=G-F;K=max(4,round(sec*OR/H));N=K*H;y=np.zeros(N);W=np.ones(G);a=np.linspace(0,np.pi/2,F);W[:F]=np.sin(a);W[-F:]=np.cos(a);used=[];rs=[]
    for k in range(K):
        ix=(k*H+np.arange(G))%N;best=(-9,)
        for j in rg.integers(0,len(pool),40):
            s,i=pool[j];c0=s.phi[i]-cyc/2
            if c0<0 or c0+cyc+1>=s.phi[-1]: continue
            pen=.35*sum(abs(s.t[i]-t)<.12 and s is q for q,t in used[-3:])
            M=round((cyc+1)*m);z=s.cyc(c0,cyc+1,M);z=z/(np.std(z)+1e-9)
            if k==0: best=(0,z[:G],s,i);break
            ref=y[ix[:F]];L=M-G;cc=np.array([ref@z[o:o+F]/(np.linalg.norm(ref)*np.linalg.norm(z[o:o+F])+1e-9) for o in range(0,L,3)]);o=int(cc.argmax());q=cc[o]-pen-.25*abs(np.log(s.R[i]/r))
            if q>best[0]: best=(q,z[o*3:o*3+G],s,i)
        z=best[1];y[ix]+=z[:G]*W;used.append((best[2],best[2].t[best[3]]));rs.append(best[2].R[best[3]])
    return y,r/np.median(rs)
def shape(y,f): # f(честоти)->усилване
    Y=np.fft.rfft(y);return np.fft.irfft(Y*f(np.fft.rfftfreq(len(y),1/OR)),len(y))
bell=lambda f,c,o,g:10**(g/20*np.exp(-.5*(np.log2(np.maximum(f,1)/c)/o)**2))
def loud(y,drive=3.,mid=8.,top=4.,low=0.,hp=90.,rasp=0.,seed=3):
    """за малък говорител: силата се качва там, където той свири (500-4000 Hz)"""
    y=shape(y,lambda f:bell(f,130,.8,low)*bell(f,900,1.,mid*.6)/(1+(hp/np.maximum(f,.1))**6));y/=np.std(y)
    N=len(y);k=int(.09*OR);e=np.sqrt(np.convolve(np.tile(y*y,3),np.hanning(k)/np.hanning(k).sum(),'same')[N:2*N]);y/=np.maximum(e,.25)**.6
    if rasp: # дрезгавина: шум, който избухва с всеки гърмеж
        n=np.random.default_rng(seed).standard_normal(N);n=shape(n,lambda f:bell(f,1700,1.1,18)*.12);p=np.maximum(0,y)**1.5;y=y+rasp*n/np.std(n)*p/np.std(p)*.5
    z=np.tanh(y*drive*.5+.15)-np.tanh(.15);z=.8*z+.2*np.clip(y*drive*.6,-1,1)
    z=shape(z,lambda f:bell(f,1500,1.2,mid)*bell(f,3500,.8,top)/np.sqrt(1+(f/9000)**6));z=np.tanh(z/np.std(z)*.75);z-=z.mean();return z
PH=butter(4,480,'high',fs=OR,output='sos')
phone=lambda o:sosfilt(PH,o)
HUM=['Microwave oven','Hum','Mains hum','Music','Siren','Whir','Mechanical fan','Vacuum cleaner','Buzz']
def rep(n,o):
    p=J.judge(phone(o),OR);q=J.judge(o,OR);t=np.argsort(-p)[:4];h=max(HUM,key=lambda c:p[ix[c]])
    x=phone(o);S=np.abs(np.stack([np.fft.rfft(x[i:i+1024]*np.hanning(1024)) for i in range(0,len(x)-1024,512)]))**2+1e-12;fl=np.median(np.exp(np.log(S[:,20:340]).mean(1))/S[:,20:340].mean(1))
    print(n.ljust(22),'телефон %.2f пълен %.2f'%(p[A]+p[B],q[A]+q[B]),'шум %.2f'%fl,'остава %.0f%%'%(100*x.std()/o.std()),'| ',', '.join('%s %.2f'%(J.lab[str(i)][:20],p[i]) for i in t),'| бучене: %s %.2f'%(h,p[ix[h]]),flush=True)
if __name__=='__main__':
    for k,a,b in (('112076',1.,5.4),('113180',0,8),('370277',5,17),('162525',1,7)): rep('ЗАПИС '+k,resample_poly(load(k),OR,SR)[int(a*OR):int(b*OR)])
    L=Src('112076',12,1200,6000,1.,None,.12);print('Lambo',L.R[L.ok].min().round(),L.R[L.ok].max().round(),'с газ',L.on.sum(),'без',L.off.sum())
    AS=[Src('113180',12),Src('320096',12,700,5000,1.,(.4,21.5))]
    rs=list(1450*(4400/1450)**(np.arange(7)/6));Q={n:[rawloop(s,r,'on' if i else 'any')[0] for i,r in enumerate(rs)] for n,s in (('lam',[L]),('ast',AS))}
    pickle.dump((rs,Q),open('/tmp/t/s/raw.pkl','wb'))
    for n,f in {'A суров':lambda i:loud(Q['lam'][i],2,5,2),'B див':lambda i:loud(Q['lam'][i],4.5,9,6,rasp=.8),'C дебел':lambda i:loud(Q['lam'][i]/np.std(Q['lam'][i])+.8*np.resize(Q['ast'][i],len(Q['lam'][i]))/np.std(Q['ast'][i]),3.5,8,4,3,rasp=.4),'само Lambo без обр.':lambda i:Q['lam'][i]}.items():
        rep(n,drive_wav([f(i) for i in range(7)],rs,'/tmp/t/s/v.wav',0))
