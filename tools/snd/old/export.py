import pickle,json,struct,os,sys;from cars16 import *
MAP={**{i:i for i in 'petrohan sharkolia donka vihren krivets tok trakia sokol zmey hala musala'.split()},'petrohan':'mbd6','tenekiata':'atv1','brasnach':'v10','smyana':'startacc','glarus':'corv','overkill':'v16'}
ST=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767]
IX=[-1,-1,-1,-1,2,4,6,8]
def enc(y):
    x=np.clip(np.round(y*32767),-32768,32767).astype(int);p=int(x[0]);q=40;out=[];start=(p,q)
    for v in x:
        s=ST[q];d=int(v)-p;c=8 if d<0 else 0;d=abs(d);e=s>>3
        if d>=s: c|=4;d-=s;e+=s
        if d>=s>>1: c|=2;d-=s>>1;e+=s>>1
        if d>=s>>2: c|=1;e+=s>>2
        p=max(-32768,min(32767,p-e if c&8 else p+e));q=max(0,min(88,q+IX[c&7]));out.append(c)
    if len(out)%2: out.append(0)
    a=np.array(out,'u1');return start,(a[::2]|(a[1::2]<<4)).tobytes(),len(x)
def pack(path,meta,parts):
    blob=b'';L=[]
    for tag,rpm,y in parts:
        (p,q),b,n=enc(y);L.append([tag,round(rpm,1),n,p,q,len(blob)]);blob+=b
    h=json.dumps({**meta,'rate':OR,'loops':L},separators=(',',':')).encode();h+=b' '*(-len(h)%4);open(path,'wb').write(struct.pack('<I',len(h))+h+blob);return os.path.getsize(path)
if __name__=='__main__':
    D='/home/claude/m/data/snd';os.makedirs(D,exist_ok=True);tot=0
    for id,k in MAP.items():
        o=pickle.load(open(f'/tmp/t/s/k_{k}.pkl','rb'));a,b=C.get(k,{}).get('r') or __import__('try2').T[k]['r']
        P=[('on',r,y) for r,y in zip(o['ron'],o['on'])]+[('off',r,y) for r,y in zip(o['roff'],o['off'])];mx=max(np.abs(y).max() for _,_,y in P);P=[(t,r,y/mx*.97) for t,r,y in P]
        n=pack(f'{D}/{id}.bin',{'lo':a,'hi':b,'k':round(float(mx/.97),4)},P);tot+=n;print(id,k,n,'връх %.2f'%mx)
    # общи: пукот от ауспуха и реактивен шум
    x=load('385935');x=resample_poly(x,OR,SR);i=np.abs(x).argmax();x=x[max(0,i-200):i+int(.42*OR)];t=np.arange(len(x))/OR;f=np.fft.rfftfreq(len(x),1/OR);x=np.fft.irfft(np.fft.rfft(x)*(1/(1+(f/2600)**2))*(1/(1+(55/np.maximum(f,1))**4)),len(x));x*=np.minimum(1,(t[-1]-t)/.12);x/=np.abs(x).max()*1.03;print('пукот',len(x)/OR)
    def seamless(k,a,sec,lp):
        x=resample_poly(load(k),OR,SR);n=int(sec*OR);g=int(.5*OR);x=x[int(a*OR):int(a*OR)+n+g];w=np.linspace(0,1,g);y=x[:n].copy();y[:g]=x[:g]*np.sqrt(w)+x[n:n+g]*np.sqrt(1-w);e=np.sqrt(np.convolve(np.tile(y*y,3),np.ones(4800)/4800,'same')[n:2*n]);y/=np.maximum(e,1e-4);f=np.fft.rfftfreq(n,1/OR);y=np.fft.irfft(np.fft.rfft(y)*(1/(1+(f/lp)**4)),n);return y/np.abs(y).max()*.97
    n=pack(f'{D}/common.bin',{},[('bang',0,x),('jet',0,seamless('162439',10,3,7000))]);tot+=n;print('общо',tot/1e6,'MB')
