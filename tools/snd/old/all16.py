from s2 import *;from export import pack;from multiprocessing import Pool
RP=('320096',12,700,5000,1.,(.4,21.5));CAM=('370277',8)
# своят запис, обхват; втори слой: запис, колко силно
K={
'petrohan':([('162501',4),('162525',4),('162528',4)],4,(1000,6200),None),
'tenekiata':([('340675',1,1500,9000)],1,(1600,6600),None),
'sharkolia':([('205505',8),('205510',8)],8,(820,4000),(CAM,8,.8)),
'brasnach':([('113188',8)],8,(950,4600),(('90404',6),6,.9)),
'donka':([('319397',4,1500,8000),('319395',4,1500,8000)],4,(1700,6200),(('162501',4),4,.6)),
'vihren':([('90404',6)],6,(900,4000),(('162501',4),4,.6)),
'krivets':([('113188',8)],8,(850,3900),(CAM,8,.8)),
'tok':([CAM],8,(850,6500),None),
'smyana':([('433584',4,700,7000)],4,(900,5800),(('162501',4),4,.5)),
'glarus':([('182785',8),('432638',8)],8,(800,3500),(CAM,8,.8)),
'trakia':([RP],12,(900,3900),(CAM,8,1.)),
'sokol':([('128611',8,3000,11000)],8,(2700,9800),(CAM,8,.7)),
'zmey':([('113180',12),('113183',12)],12,(800,3300),(CAM,8,1.1)),
'hala':([CAM],8,(780,4300),(('113188',8),8,.9)),
'musala':([('112076',12,1200,6000,1.,None,.12)],12,(1450,4400),(CAM,8,1.)),
'overkill':([('112076',12,1200,6000,1.,None,.12)],12,(1280,3900),(CAM,8,1.3)),
}
SET3=[(3,7,3,0),(2,5,2,0),(3,5,4,.35),(1.5,4,1,0)]
def one(id):
    q,cy,(a,b),ly=K[id];S=[Src(*z) for z in q];rs=list(a*(b/a)**(np.arange(7)/6));ro=list(a*(b/a)**np.array([.05,.35,.65,.95]))
    on=[rawloop(S,r,'on' if i else 'any',sec=1.8)[0] for i,r in enumerate(rs)];of=[rawloop(S,r,'off',sec=1.45)[0] for r in ro];l1=l2=None
    if ly:
        s2=Src(*ly[0]);top=np.percentile(s2.R[s2.ok],99)*1.15;rt=min((c for c in (.5,.75,1.,1.5)),key=lambda c:abs(np.log(b*cy/ly[1]*c/top)));f=cy/ly[1]*rt
        l1=[rawloop([s2],r*f,'on' if i else 'any',sec=1.8)[0] for i,r in enumerate(rs)];l2=[rawloop([s2],r*f,'off',sec=1.45)[0] for r in ro]
    mx=lambda y,z,g:y/np.std(y)+(g*np.resize(z,len(y))/np.std(z) if z is not None and g else 0)
    best=(-9,)
    for g in ({0,ly[2]} if ly and id not in('musala','hala','overkill') else {ly[2] if ly else 0}):
        for st in ([SET3[0]] if id=='musala' else SET3):
            L=[loud(mx(y,l1[i] if l1 else None,g),st[0],st[1],st[2],rasp=st[3]) for i,y in enumerate(on)];p=J.judge(phone(drive_wav(L,rs,f'/tmp/t/s/v_{id}.wav',0)),OR);h=max(HUM,key=lambda c:p[ix[c]]);v=p[A]+p[B]+.5*p[ix['Car']]-p[ix[h]]
            if v>best[0]: best=(v,g,st,L,p[A]+p[B],p[ix['Car']],h,p[ix[h]])
    _,g,st,L,*inf=best;P=[('on',r,y) for r,y in zip(rs,L)]+[('off',r,loud(mx(y,l2[j] if l2 else None,g*.8),1.4,st[1]-1,0)) for j,(r,y) in enumerate(zip(ro,of))]
    P=[(t,r,y/np.std(y)*.3) for t,r,y in P];m=max(max(np.abs(y).max() for _,_,y in P)/.97,1);n=pack(f'/tmp/t/s/snd/{id}.bin',{'lo':a,'hi':b,'k':round(float(m),4)},[(t,r,y/m) for t,r,y in P])
    return id,n,g,st,inf
if __name__=='__main__':
    os.makedirs('/tmp/t/s/snd',exist_ok=True)
    with Pool(2) as p:
        for id,n,g,st,i in p.imap_unordered(one,sys.argv[1:] or list(K)): print(id.ljust(10),n,'слой',g,st,'форсиране %.2f кола %.2f %s %.2f'%tuple(i),flush=True)
