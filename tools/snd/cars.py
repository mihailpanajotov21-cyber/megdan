from syn import *
def mult(n,g,g0=0.,rest=0.,top=1e9): # n: гърмежите в един цикъл; g: колко дБ отгоре за тях (при ниски g0), rest: за всички други
    return lambda k,u:np.where((k%n==0)&(k<=top),g0+(g-g0)*u,rest*u)
def v12(sing,half,rest):
    return lambda k,u:np.where(k%12==0,sing*u,np.where(k%6==0,half*u,rest*(.35+.65*u)))
A={60:9,250:8,800:4,2000:-1,4000:-4,8000:-7} # с колко дБ тонът е над шума, по честоти
AN={60:6,250:5,800:1,2000:-4,4000:-7,8000:-10}
def tg(mid,hi=0.): # меката крива: тяло 120-900 Hz, после плавно надолу. mid<0: по-плътно
    t={40:-22,63:-10,100:-4,160:-1.5,250:0,400:1,630:1,900:-1,1250:-4,1800:-9,2500:-15,3500:-23,5000:-32,8000:-46}
    return {f:v+(mid*np.log2(f/400) if f<1000 else mid*1.3)+(hi*np.clip(np.log2(f/900),0,1.5)/1.5 if f>900 else 0) for f,v in t.items()}
D=dict(hnr=A,noise=1.,wob=4.,al=.7,drive=.5)
O=lambda q,cyl,r,mid=-1.,**k:{**D,'q':q.split(),'cyl':cyl,'r':r,'tgt':tg(mid),**k}
BN={60:12,250:11,800:7,2000:2,4000:-1,8000:-4}
C={
'petrohan':O('mb_exh',4,(950,6400),.3,hnr=AN,al=.45,fm=[(320,.45,4),(1150,.5,4)]),
'tenekiata':O('atv',1,(1100,6800),0.,hnr=AN,al=.45,fm=[(880,.3,6)]),
'sharkolia':O('must6',8,(800,6200),-1.3,al=.5,boost=('odd',2,3),fm=[(170,.5,2)]),
'brasnach':O('pass',8,(1200,8600),-.5,wob=6.,al=.5,fm=[(900,.45,3),(150,.6,-3)]),
'donka':O('rally rally5',4,(1800,8000),0.,wb=.03,hnr=AN,al=.4,fm=[(780,.4,6),(200,.5,-3)]),
'vihren':O('porsche',6,(950,7200),-.3,wb=.02,al=.4,fm=[(440,.4,5)]),
'krivets':O('audi',8,(900,5400),0.,hnr=BN,al=.4,fm=[(760,.35,4),(1500,.4,3)]),
'smyana':O('bike4',4,(1300,8800),-.4,hnr=BN,fm=[(500,.4,3)]),
'glarus':O('vette50',8,(550,4000),-1.,hnr=AN,wob=6.,al=.4,fm=[(210,.5,3),(820,.4,2)]),
'trakia':O('rapide aston',12,(700,5200),-1.,wob=3.,boost=('v12',3,6,-3),fm=[(300,.5,3)]),
'sokol':O('z4',8,(2800,10000),.5,hnr=AN,al=.4,fm=[(1200,.45,5),(200,.6,-3)]),
'zmey':O('aston',12,(850,6200),-.5,hnr=AN,al=.4,boost=('v12',0,0,4),fm=[(190,.5,3),(620,.4,4)]),
'hala':O('camaro',8,(700,5000),-1.2,al=.4,boost=('blow',10,20)),
'musala':O('aston lambo',12,(1300,9400),-.5,boost=('v12',3,1,0),fm=[(800,.45,3)]),
'overkill':O('aston',12,(900,8200),-1.,boost=('v12',0,3,2),fm=[(420,.5,3)]),
}
def odd(g3,g5): return lambda k,u:np.where(k%8==0,-1.,np.where(k%2==1,g3+(k>8)*(g5-g3),0.))*np.where(k<40,1,0)
def blow(g,k0): return lambda k,u:np.where((k==k0)|(k==2*k0),g*(.3+.7*u)-4*(k==2*k0),0.)
BF={'v12':v12,'mult':mult,'blow':blow,'odd':odd}
NL,SEC=10,3.45
def model(id):
    c=C[id];R=[Rec(n) for n in c['q']];return Model(R,c['cyl'])
def loops(id,nl=NL,sec=SEC,**over):
    c={**C[id],**over};m=model(id);a,b=c['r'];rs=a*(b/a)**(np.arange(nl)/(nl-1));K=1000;ph=m.phases(c.get('pr',np.exp(np.median(np.log(m.recs[0].rc)))),K);L=[]
    for i,r in enumerate(rs):
        kw={k:c[k] for k in ('hnr','noise','tgt','al','drive','shift','boost','wob','tilt','bw','real','hs','wb') if k in c};
        if kw.get('boost'): kw['boost']=BF[kw['boost'][0]](*kw['boost'][1:])
        L.append(make(m,r,sec=sec,u=i/(nl-1),ph=ph,**kw))
    return [(r,y) for y,r in L]
