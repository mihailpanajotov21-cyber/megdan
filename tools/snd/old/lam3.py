from s2 import *;from export import pack
def common(path,extra=[]):
    n=int(.34*OR);t=np.arange(n)/OR;g=np.random.default_rng(4);out=[]
    x=resample_poly(load('385935'),OR,SR);k=np.abs(x).argmax();x=np.resize(np.pad(x[max(0,k-60):k-60+n],(0,n)),2*n)[:n];x=x/np.abs(x).max()
    lam=load('112076');lam=resample_poly(lam,OR,SR);hp=lambda z:z-np.convolve(z,np.ones(64)/64,'same')
    for q,(dk,lp,c) in enumerate(((.045,3000,650),(.07,2200,480),(.032,4200,850))): # гърмежи от шум и истински откат, без тон: иначе се чува барабан
        w=shape(g.standard_normal(n),lambda f:1/np.sqrt(1+(f/lp)**6)*bell(f,c,1.3,12)/(1+(110/np.maximum(f,1))**4));w=w/np.std(w)
        am=np.exp(-t/dk)*np.minimum(1,t/.0012)*(1+.6*np.interp(t,np.arange(0,.36,.004),g.standard_normal(90)));tail=.16*np.exp(-t/.11)
        y=np.tanh((w*(am+tail)+x*1.1*np.exp(-t/.08))*1.7)*np.minimum(1,(t[-1]-t)/.08);out.append(('bang',0,y/np.abs(y).max()*.97))
    return pack(path,{},out+extra)
if __name__=='__main__':
    V={'a':([],2,5,2,0),'b':([('camaro',1.)],3,7,3,0),'c':([('camaro',1.),('mb',.6)],3,5,4,.35)};L=Src('112076',12,1200,6000,1.,None,.12);C8=Src('370277',8);roff=[1500,2100,3000,4100]
    offL=[rawloop([L],r,'off',sec=1.8)[0] for r in roff];offC=[rawloop([C8],r*1.125,'off',sec=1.8)[0] for r in roff];os.makedirs('/tmp/t/s/v3',exist_ok=True)
    for v,(ls,dr,mid,top,ra) in V.items():
        P=[('on',r,loud(mix(i,ls),dr,mid,top,rasp=ra)) for i,r in enumerate(rs)]
        for j,r in enumerate(roff):
            y=offL[j]/np.std(offL[j]);y=y+(.8*np.resize(offC[j],len(y))/np.std(offC[j]) if ls else 0);P.append(('off',r,loud(y,1.4,mid-1,0)))
        P=[(t,r,y/np.std(y)*.3) for t,r,y in P];mx=max(np.abs(y).max() for _,_,y in P);print(v,'връх %.2f'%mx,pack(f'/tmp/t/s/v3/{v}.bin',{'lo':1450,'hi':4400,'k':round(float(max(mx/.97,1)),4)},[(t,r,y/max(mx/.97,1)) for t,r,y in P]))
    print(common('/tmp/t/s/v3/common.bin'))
