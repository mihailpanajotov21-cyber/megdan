import sys,os,time;from cars import *;from codec import pack;from multiprocessing import Pool
from scipy.signal import bilinear_zpk,zpk2sos,sosfilt
def kw(y): # тегло като в LUFS, кръгово
    F=np.fft.rfftfreq(len(y),1/OR);h=1+.585*(F/1500)**4/(1+(F/1500)**4);h*=F**2/(F**2+38**2);return np.fft.irfft(np.fft.rfft(y)*h,len(y))
def phone(y): # каквото остава от говорителя на телефона
    F=np.fft.rfftfreq(len(y),1/OR);return np.fft.irfft(np.fft.rfft(y)*(1/np.sqrt(1+(420/np.maximum(F,1))**6)),len(y))
def one(a):
    id,out=a;L=loops(id);P=[]
    for r,y in L:
        y=y/np.sqrt((kw(y)**2).mean()*.6+(phone(kw(y))**2).mean()*.9);P.append(('on',r,y*.2)) # еднакво силно и на слушалки, и на телефон
    m=max(abs(y).max() for _,_,y in P)/.95;n,S=pack(f'{out}/{id}.bin',{'lo':C[id]['r'][0],'hi':C[id]['r'][1],'k':round(float(m),4)},[(t,r,y/m) for t,r,y in P]);return id,n,m,min(S)
if __name__=='__main__':
    out=sys.argv[1];os.makedirs(out,exist_ok=True);t=time.time()
    with Pool(2) as p:
        for id,n,m,s in p.imap_unordered(one,[(i,out) for i in (sys.argv[2:] or C)]): print(id.ljust(10),n,'връх %.2f'%m,'SNR %.0f'%s,flush=True)
    print('%.0f сек'%(time.time()-t))
