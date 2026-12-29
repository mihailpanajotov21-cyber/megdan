import sys,numpy as np,json,warnings;warnings.filterwarnings('ignore')
from scipy.io import wavfile
from scipy.signal import welch,butter,sosfilt,sosfiltfilt,stft
import pyloudnorm as pyln
from rig import IDS
def bands(x,sr=48000):
    f,P=welch(x,sr,nperseg=8192);b=lambda a,c:10*np.log10(P[(f>=a)&(f<c)].sum()+1e-15)
    m=(f>40)&(f<12000);cen=(f[m]*P[m]).sum()/P[m].sum()
    A=(12194**2*f**4)/((f**2+20.6**2)*np.sqrt((f**2+107.7**2)*(f**2+737.9**2)*1.0+1e-9)*(f**2+12194**2)+1e-9);PA=P*A**2
    ca=(f[m]*PA[m]).sum()/PA[m].sum()
    return dict(body=b(100,800),bite=b(2000,6000),low=b(40,250),mid=b(250,800),hi=b(6000,12000),cen=cen,cenA=ca)
def phone(x,sr=48000): # говорител на телефон: под 300 Hz почти нищо, връх около 1-3 кХц
    y=sosfilt(butter(3,350,'high',fs=sr,output='sos'),x);return sosfilt(butter(2,9000,'low',fs=sr,output='sos'),y)
def lufs(x,sr=48000): return pyln.Meter(sr).integrated_loudness(x.astype('d'))
def steadiness(x,sr=48000): # колко се люлее силата, дБ (ст. отклонение по 50 мс), и модулация 1-20 Hz
    k=int(.02*sr);e=np.sqrt(np.convolve(x*x,np.ones(k)/k,'valid')[::k//2]);d=20*np.log10(e+1e-9);d=d-np.convolve(d,np.ones(201)/201,'same')
    return d[100:-100].std() if len(d)>220 else d.std()
def sharp(x,sr=48000):
    from mosqito.sq_metrics import sharpness_din_st,loudness_zwst
    y=x[:sr*2].astype('d')*2.0 # 0 dBFS ~ 100 dB SPL: силно, но еднакво за всички
    N,Ns,b=loudness_zwst(y,sr);S=sharpness_din_st(y,sr,weighting='din');return float(N),float(np.squeeze(S))
if __name__=='__main__':
    d=sys.argv[1];rows=[];ids=sys.argv[2:] or IDS
    print('кола       | LUFS run high | тяло-ухап дБ run/high | център run high | острота сон high/тел. | люлеене | връх')
    for id in ids:
        R=lambda k:wavfile.read(f'{d}/{id}_{k}.wav')[1]
        r,h,m,s=R('run'),R('high'),R('mid'),R('still');br,bh=bands(r),bands(h);h2=h[48000:]
        N,S=sharp(h2);_,Sp=sharp(phone(h2))
        q=dict(id=id,lr=lufs(r),lh=lufs(h2),br=br['body']-br['bite'],bh=bh['body']-bh['bite'],cr=br['cen'],ch=bh['cen'],N=N,S=S,Sp=Sp,st=steadiness(h2),pk=float(np.abs(r).max()),still=float(np.abs(s[24000:]).max()),lrp=lufs(phone(r)));rows.append(q)
        print(f"{id:10} | {q['lr']:6.1f} {q['lh']:6.1f} | {q['br']:6.1f} {q['bh']:6.1f} | {q['cr']:5.0f} {q['ch']:5.0f} | {N:5.1f} {S:4.2f} {Sp:4.2f} | {q['st']:4.2f} | {q['pk']:.2f} | спряла {q['still']:.4f} | тел {q['lrp']:.1f}",flush=True)
    json.dump(rows,open(f'{d}/meas.json','w'),default=float)
