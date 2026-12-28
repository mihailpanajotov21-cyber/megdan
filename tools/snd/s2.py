from raw import *;import raw,contextlib,io
rs,Q=pickle.load(open('/tmp/t/s/raw.pkl','rb'))
def layer(q,a,b,mode='on'):
    S=[Src(*z) for z in q];r2=list(a*(b/a)**(np.arange(7)/6));out=[]
    for i,r in enumerate(r2): out.append(rawloop(S,r,mode if i else 'any')[0])
    return out
# вторият слой свири в същия тон: броят гърмежи в секунда е кратен на този на V12
if not os.path.exists('/tmp/t/s/lay.pkl'):
    LY={'camaro':layer([('370277',8)],1450*1.5*.75,4400*1.5*.75*1.),'ferrari':layer([('113188',8)],1450*.75*1.,4400*.75*1.5),'mb':layer([('162501',4),('162525',4),('162528',4)],1450*1.5,4400*1.5)}
    pickle.dump(LY,open('/tmp/t/s/lay.pkl','wb'))
LY=pickle.load(open('/tmp/t/s/lay.pkl','rb'))
def mix(i,ls):
    y=Q['lam'][i]/np.std(Q['lam'][i])
    for n,g in ls: z=LY[n][i] if n in LY else Q[n][i];z=np.resize(z,len(y));y=y+g*z/np.std(z)
    return y
if __name__=='__main__':
    R=[]
    for ls in ([],[('camaro',1.)],[('ferrari',1.)],[('mb',.8)],[('camaro',1.),('mb',.6)],[('ast',.6),('camaro',.8)]):
        for dr,mid,top,rasp in ((1.4,4,1,0),(2.,5,2,0),(3,7,3,.0),(3,5,4,.35)):
            o=drive_wav([loud(mix(i,ls),dr,mid,top,rasp=rasp) for i in range(7)],rs,'/tmp/t/s/v.wav',0);p=J.judge(phone(o),OR);h=max(HUM,key=lambda c:p[ix[c]])
            R.append((p[A]+p[B]+.5*p[ix['Car']]-p[ix[h]],ls,dr,mid,top,rasp,'%.2f'%(p[A]+p[B]),'%.2f'%p[ix['Car']],h,'%.2f'%p[ix[h]]))
    for r in sorted(R,key=lambda r:-r[0]): print('%.2f'%r[0],*r[1:])
