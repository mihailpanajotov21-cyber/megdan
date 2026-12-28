from lam3 import *
def seam(x,g):
    n=len(x)-g;w=np.linspace(0,np.pi/2,g);y=x[:n].copy();y[:g]=x[:g]*np.sin(w)+x[n:]*np.cos(w);k=int(.12*OR);e=np.sqrt(np.convolve(np.tile(y*y,3),np.ones(k)/k,'same')[n:2*n]);y/=np.maximum(e,1e-4);return y
t=resample_poly(load('178889'),OR,SR)[int(3.55*OR):int(5.6*OR)];t=seam(t,int(.4*OR));t=shape(t,lambda f:bell(f,1700,1.2,5)/(1+(500/np.maximum(f,1))**4)/np.sqrt(1+(f/7500)**6));t=np.tanh(t/np.std(t)*.7);t*=.97/np.abs(t).max()
j=resample_poly(load('162439'),OR,SR)[int(10*OR):int(13.3*OR)];j=seam(j,int(.5*OR));j=shape(j,lambda f:bell(f,1200,1.5,6)/(1+(120/np.maximum(f,1))**4)/np.sqrt(1+(f/8000)**6));j=np.tanh(j/np.std(j)*.6);j*=.97/np.abs(j).max()
print(common('/tmp/t/s/snd/common.bin',[('tire',0,t),('jet',0,j)]),len(t)/OR,len(j)/OR)
p=J.judge(np.tile(t,6),OR);q=np.argsort(-p)[:5];print([(J.lab[str(i)],round(float(p[i]),2)) for i in q])
