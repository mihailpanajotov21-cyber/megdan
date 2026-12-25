# една кола в отделен файл: pack1.py <код> <изходен файл>. Чете out/g_КОД.bin, out/l_КОД.bin, out/g_КОД.bin.gnd и размерите от out/КОД.json
import json,sys,struct,gzip,base64,numpy as np
cid,dst=sys.argv[1:3];O='/home/claude/car/out/'
def load(f):
    d=open(f,'rb').read();L=struct.unpack('<I',d[:4])[0];J=json.loads(d[4:4+L]);o=4+L
    for m in J:m['v']=int(m['v']);m['V']=np.frombuffer(d,np.float32,m['v']*7,o).reshape(-1,7);o+=m['v']*28
    for m in J:m['i']=int(m['i']);m['I']=np.frombuffer(d,np.uint32,m['i'],o);o+=m['i']*4
    return J
def octa(n,nb):
    n=n/np.abs(n).sum(1,keepdims=True);x,y=n[:,0],n[:,1];s=lambda a:np.where(a>=0,1,-1);b=n[:,2]<0;q=(1<<(nb-1))-1
    return np.rint(np.where(b,(1-abs(y))*s(x),x)*q).astype(np.int64),np.rint(np.where(b,(1-abs(x))*s(y),y)*q).astype(np.int64)
zz=lambda d:np.where(d>=0,2*d,-2*d-1)
src=open('/home/claude/m/models/pack.py').read();a=src.index('def merge');b=src.index('cars=[];blob');exec(src[a:b])
cars=[];blob=[];dim=json.load(open(O+cid+'.json'))
for i,f,g in((cid,'g_',1),(cid+'.l','l_',0)):
    meta,b=enc(merge(load(O+f+cid+'.bin')));g=np.frombuffer(open(O+'g_'+cid+'.bin.gnd','rb').read(),np.uint8).reshape(112,224)[::2,::2].tobytes() if g else b''
    cars.append(dict(id=i,dim=dim,meshes=meta,len=len(b),gnd=len(g)));blob+=[b,g];print(i,sum(m['i']//3*(2 if m['r'] else 1) for m in meta))
js=json.dumps(dict(step=2.5e-4,nb=9,ao=63,cars=cars),separators=(',',':')).encode();z=gzip.compress(struct.pack('<I',len(js))+js+b''.join(blob),9)
open(dst,'wb').write('Мегдан: мрежата на тайната кола, по два размера (.l е лекият). След този ред идва base64 от gzip, разчита го loadFleet в js/cars.js.\n'.encode()+base64.b64encode(z));print(len(z)*4//3)
