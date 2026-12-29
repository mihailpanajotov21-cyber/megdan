"""Оборотите във всички записи -> trk.pkl"""
import pickle,sys;from trk import *;from src import S;from rec import HERE;from multiprocessing import Pool
def one(n):
    k,cyl,lo,hi,cut,W=S[n][:6];A=S[n][6] if len(S[n])>6 else None;x=rd(k)
    if cut: x=x[int(cut[0]*SR):int(cut[1]*SR)]
    R,t,q=viterbi(x,cyl,lo,hi,W=W,A=[(a-(cut[0] if cut else 0),b) for a,b in A] if A else None,jump=.09 if A else .03);R,c=refine(x,R,t,cyl);return n,(x,R,t,c)
if __name__=='__main__':
    with Pool(2) as p: pickle.dump(dict(p.map(one,list(S))),open(HERE+'/trk.pkl','wb'))
