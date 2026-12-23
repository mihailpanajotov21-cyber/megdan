# колите за играта: packfleet2.py <файл> [коли]. Без списък: първите десет и шофьорът
import json,sys,struct,gzip,base64,numpy as np
from pack import load,octa,zz
ids=['vihren','krivets','trakia','petrohan','donka','tenekiata','tok','glarus','smyana','sharkolia','driver'] if len(sys.argv)<3 else sys.argv[2:]
D={l.split(' ',1)[0]:json.loads(l.split(' ',1)[1]) for l in open('out/fleet.txt')}
def merge(H):
    K={}
    for m in H:K.setdefault((m['o'],m['m'],m['r']),[]).append(m)
    out=[]
    for(o,mt,r),l in K.items():
        V=np.concatenate([m['V'] for m in l]);b=0;I=[]
        for m in l:I.append(m['I'].astype(np.int64)+b);b+=m['v']
        I=np.concatenate(I);out.append(dict(n=l[0]['n'],o=o,m=mt,r=r,v=len(V),i=len(I),V=V,I=I))
    return out
def enc(H,step=2.5e-4,nb=9):
    out=[];meta=[]
    def planes(a,n):
        for k in range(n):out.append(((a>>(8*k))&255).astype(np.uint8).tobytes())
    for m in H:
        P=np.rint(m['V'][:,:3]/step).astype(np.int64);c=((P.max(0)+P.min(0))//2);P=P-c
        for k in range(3):planes(zz(np.diff(P[:,k],prepend=0)),2)
        u,v=octa(m['V'][:,3:6].astype(np.float64)+1e-9,nb)
        for a in(u,v):planes(zz(np.diff(a,prepend=0)),2)
        ao=np.clip(np.rint(np.sqrt(np.clip(m['V'][:,6],0,1))*63),0,63).astype(np.int64);planes((np.diff(ao,prepend=0)&255).astype(np.uint32),1)
        I=m['I'].astype(np.int64);hw=np.maximum.accumulate(np.concatenate([[-1],I[:-1]]))+1;assert (hw>=I).all(),m['m'];planes((hw-I).astype(np.uint32),2 if m['v']<65536 else 3)
        meta.append(dict(o=m['o'],m=m['m'],r=m['r'],v=m['v'],i=m['i'],c=[int(x) for x in c]))
    return meta,b''.join(out)
cars=[];blob=[];tot=0
def add(i,src,gnd):
    global tot
    H=merge(load(src));meta,b=enc(H);t=sum(m['i']//3*(2 if m['r'] else 1) for m in H);tot+=t
    g=np.frombuffer(open(gnd,'rb').read(),np.uint8).reshape(112,224)[::2,::2].tobytes() if gnd else b''
    cars.append(dict(id=i,dim=D[i.split('.')[0]],meshes=meta,len=len(b),gnd=len(g)));blob.extend([b,g]);print(i,t,len(gzip.compress(b,9)))
for i in ids:
    add(i,f'out/g_{i}.bin',None if i=='driver' else f'out/g_{i}.bin.gnd');add(i+'.l',f'out/l_{i}.bin',None)
js=json.dumps(dict(step=2.5e-4,nb=9,ao=63,cars=cars),separators=(',',':')).encode();raw=struct.pack('<I',len(js))+js+b''.join(blob);z=gzip.compress(raw,9)
open(sys.argv[1],'wb').write(('Мегдан: мрежите на '+('десетте коли и на пилота' if len(sys.argv)<3 else 'петте суперколи')+', по два размера (.l е лекият). След този ред идва base64 от gzip, разчита го loadFleet в js/cars.js.\n').encode()+base64.b64encode(z));print(tot,len(raw),len(z),len(z)*4//3)
