from tune import *;from multiprocessing import Pool
# записи, обхват [ниски, високи], екстри за обработката
C={
'petrohan':dict(s=[('162499',4),('162501',4),('162502',4),('162528',4)],r=(1000,7000),m=dict(drive=1.9,pres=4,body=3)),
'tenekiata':dict(s=[('49326',4,900,11000,1.,(5.5,22.5))],r=(1100,9200),m=dict(drive=1.6,pres=4,body=1)),
'sharkolia':dict(s=[('205505',8),('205510',8)],r=(820,4100),m=dict(drive=2.2,pres=4,body=4)),
'brasnach':dict(s=[('181187',8,5000,19000,1.,(5.8,18.5))],r=(3200,10800),m=dict(drive=1.5,pres=3,body=3)),
'donka':dict(s=[('319397',4,1500,8000),('319395',4,1500,8000)],r=(1700,6400),m=dict(drive=2.,pres=4,body=3)),
'vihren':dict(s=[('90404',6)],r=(900,4100),m=dict(drive=1.7,pres=5,body=2)),
'krivets':dict(s=[('113188',8)],r=(850,4400),m=dict(drive=1.6,pres=6,body=1)),
'tok':dict(s=[('370277',8)],r=(850,6600),m=dict(drive=2.,pres=4,body=4)),
'smyana':dict(s=[('410143',4,900,8000,1.,(2.2,13))],r=(1300,6500),m=dict(drive=1.7,pres=3,body=3)),
'glarus':dict(s=[('113212',8)],r=(720,2900),m=dict(drive=1.8,pres=5,body=2)),
'trakia':dict(s=[('320096',12,700,5000,1.,(.4,21.5))],r=(900,4000),m=dict(drive=1.7,pres=4,body=3)),
'sokol':dict(s=[('128611',8,3000,11000)],r=(2600,10000),m=dict(drive=1.6,pres=2,body=4)),
'zmey':dict(s=[('113180',12),('113183',12)],r=(800,3500),m=dict(drive=2.6,pres=5,body=5)),
'hala':dict(s=[('370277',8),('113188',8)],r=(780,4300),two=1,m=dict(drive=2.2,pres=4,body=4)),
'musala':dict(s=[('113180',12),('320096',12,700,5000,1.,(.4,21.5))],r=(950,5400),ext=.45,m=dict(drive=2.,pres=6,body=2)),
'overkill':dict(s=[('113180',12),('320096',12,700,5000,1.,(.4,21.5)),('112076',12,1200,9000)],r=(850,4700),two=1,m=dict(drive=2.6,pres=5,body=5)),
}
NON,NOFF=7,4
def one(id):
    c=C[id];S=[Src(*z) for z in c['s']];a,b=c['r'];on=list(a*(b/a)**(np.arange(NON)/(NON-1)));off=list(a*(b/a)**(np.array([.05,.35,.65,.95])));o={'on':[],'off':[],'ron':on,'roff':off,'id':id}
    for md,rs in (('on',on),('off',off)):
        for i,r in enumerate(rs):
            mode='any' if (md=='on' and i==0) else md
            y,_,f=loop(S,r,mode,sec=1.6 if md=='on' else 1.3,cand=6,ext=c.get('ext',.6))
            if c.get('two'):
                z=loop(S,r,mode,sec=1.6 if md=='on' else 1.3,cand=6,seed=99,ext=c.get('ext',.6))[0];n=len(y);z=np.interp(np.arange(n)*len(z)/n,np.arange(len(z)+1),np.append(z,z[0]));y=y/np.std(y)+np.roll(z/np.std(z),int(OR*120/r/16*1.0))
            m=dict(c['m']);
            if md=='off': m.update(drive=m['drive']*.6,pres=m['pres']-2)
            o[md].append(master(y,**m))
    return o
if __name__=='__main__':
    ids=sys.argv[1:] or list(C)
    with Pool(2) as p:
        for o in p.imap_unordered(one,ids):
            pickle.dump(o,open(f'/tmp/t/s/k_{o["id"]}.pkl','wb'));w=drive_wav(o['on'],o['ron'],f'/tmp/t/s/r_{o["id"]}.wav',0);q=J.judge(room(w,.3),OR);t=np.argsort(-q)[:4]
            Y=np.abs(np.fft.rfft(w[:OR*8]))**2;f=np.fft.rfftfreq(OR*8,1/OR)
            print(o['id'].ljust(10),'%.2f'%(q[A]+q[B]),'център %4.0f Hz'%((Y*f).sum()/Y.sum()),', '.join('%s %.2f'%(J.lab[str(i)][:24],q[i]) for i in t),flush=True)
