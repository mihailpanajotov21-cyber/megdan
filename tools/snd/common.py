import sys;from rec import rd;from codec import pack;import numpy as np
from scipy.signal import resample_poly
OR=16000
def seam(x,g):
    n=len(x)-g;w=np.linspace(0,np.pi/2,g);y=x[:n].copy();y[:g]=x[:g]*np.sin(w)+x[n:]*np.cos(w);return y
def shape(y,f): F=np.fft.rfftfreq(len(y),1/OR);return np.fft.irfft(np.fft.rfft(y)*f(np.maximum(F,1)),len(y))
def even(y,t=.15): e=np.fft.irfft(np.fft.rfft(y*y)*np.exp(-.5*(np.fft.rfftfreq(len(y),1/OR)*t*1.5)**2),len(y));return y/np.sqrt(np.maximum(e,1e-9))
def curve(tab):
    a=np.array(sorted(tab.items()),float);return lambda F:10**(np.interp(np.log(F),np.log(a[:,0]),a[:,1])/20)
def smooth(y): # гладък спектър по третинка октава
    F=np.fft.rfftfreq(len(y),1/OR);P=abs(np.fft.rfft(y))**2;g=np.geomspace(30,7900,60);v=np.array([P[(F>=c/1.15)&(F<c*1.15)].mean()+1e-12 for c in g]);return g,v
def to(y,tab,al=1.): g,v=smooth(y);t=curve(tab);return shape(y,lambda F:(t(F)/np.sqrt(np.interp(np.log(F),np.log(g),v)))**al)
# гуми: писукането остава, но по-ниско и по-меко
t=rd('178889',OR)[int(3.55*OR):int(5.6*OR)];t=even(seam(t,int(.4*OR)));t=to(t,{60:-40,250:-22,450:-8,700:-1,1000:0,1400:-2,2000:-8,3000:-17,4500:-28,7900:-45},.75);t=even(t);t*=.9/abs(t).max()
# реактивен шум: плътен рев в 100-900 Hz вместо съскане
j=rd('162439',OR)[int(9.5*OR):int(14.2*OR)];j=even(seam(j,int(.7*OR)),.3);j=to(j,{30:-30,60:-8,110:0,250:0,500:-2,900:-6,1500:-12,2500:-20,4000:-30,7900:-48},.85);j=even(j,.3);j*=.9/abs(j).max()
if __name__=='__main__': print(pack(sys.argv[1]+'/common.bin',{},[('tire',0,t),('jet',0,j)]),len(t)/OR,len(j)/OR,'rms',t.std(),j.std())
