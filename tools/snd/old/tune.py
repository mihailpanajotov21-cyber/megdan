from try1 import *;import itertools,pickle,os
ix={v:int(k) for k,v in J.lab.items()};A=ix['Accelerating, revving, vroom'];B=ix['Race car, auto racing']
SET={'camaro':([('370277',8)],[900,6400]),'aston':([('113180',12),('320096',12)],[850,4000]),'lambo':([('112076',12,1200,9000)],[1400,5600]),'ferrari360':([('113188',8)],[850,4000]),'porsche':([('90404',6)],[900,3900]),'mustang':([('205505',8),('205510',8)],[850,4000])}
def build(cand,tol,sec):
    out={}
    for n,(q,(a,b)) in SET.items():
        S=[Src(*z) for z in q];rs=list(a*(b/a)**(np.arange(7)/6));out[n]=(rs,[loop(S,r,cand=cand,tol=tol,sec=sec)[0] for r in rs])
    return out
def room(o,wet):
    if not wet: return o
    r=np.random.default_rng(1);n=int(.9*OR);h=r.standard_normal(n)*np.exp(-np.arange(n)/(.16*OR));h[:int(.012*OR)]=0;h=np.convolve(h,[.25,.5,.25],'same');h/=np.sqrt((h*h).sum())
    from scipy.signal import fftconvolve;return o+wet*fftconvolve(o,h)[:len(o)]
def score(o): p=J.judge(o,OR);return p[A]+p[B],p[ix['Car']],p[ix['Music']]
if __name__=='__main__':
    for cand,tol,sec in ((26,.09,1.5),(5,.09,1.5),(1,.07,2.)):
        D=build(cand,tol,sec)
        for (dr,pr,bo,wet) in ((1.6,4,2,0),(1.6,4,2,.35),(.8,0,0,0),(.8,0,0,.35),(2.6,2,4,.35),(1.,6,3,.35)):
            r=[];
            for n,(rs,L) in D.items(): r.append(score(room(drive_wav([master(y,dr,45,pr,bo) for y in L],rs,'/tmp/t/s/x.wav',0),wet)))
            r=np.array(r);print(cand,sec,'drive',dr,'pres',pr,'body',bo,'wet',wet,'| ср.',r.mean(0).round(2),' '.join('%s %.2f'%(n[:5],a) for n,a in zip(D,r[:,0])),flush=True)
