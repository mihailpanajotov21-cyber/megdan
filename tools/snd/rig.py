import sys,base64,numpy as np,json,http.server,threading,functools,os
from playwright.sync_api import sync_playwright
from scipy.io import wavfile
IDS='petrohan tenekiata sharkolia brasnach donka vihren krivets tok smyana glarus trakia sokol zmey hala musala overkill'.split()
from rec import HERE
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
    def translate_path(s,p):
        p=p.split('?')[0]
        if p=='/rig.html': return HERE+'/rig.html'
        return s.directory+p
    def end_headers(s): s.send_header('Cache-Control','no-store');super().end_headers()
class Rig:
    def __init__(s,root):
        s.srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=root));threading.Thread(target=s.srv.serve_forever,daemon=True).start()
        Rig.PW=getattr(Rig,'PW',None) or sync_playwright().start();s.pw=Rig.PW;s.b=s.pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);s.p=s.b.new_page()
        s.p.on('pageerror',lambda e:print('ERR',e));s.p.on('console',lambda m:print('LOG',m.text) if m.type=='error' else None)
        s.p.goto(f'http://127.0.0.1:{s.srv.server_port}/rig.html');s.p.wait_for_function('window.ready')
    def render(s,id,**o):
        d=np.frombuffer(base64.b64decode(s.p.evaluate('([i,o])=>render(i,o)',[id,o])),'<f4');return d.reshape(-1,2) if o.get('stereo') else d
    def close(s): s.b.close();s.srv.shutdown()
SC={
 'run':dict(plan=[[0,1],[13,0],[16,1],[18.5,0,1]],dur=20),   # тръгване, всички предавки, пусната газ, пак газ, спирачка
 'high':dict(plan=[[0,1,0,.97]],v0=92,dur=6),
 'mid':dict(plan=[[0,.6,0,.42]],v0=40,dur=6),
 'still':dict(plan=[[0,0]],dur=2),
 'demo':dict(plan=[[0,1],[5.2,0]],dur=7.5,vmax=70),
}
if __name__=='__main__':
    root,out=sys.argv[1:3];ids=sys.argv[3:] or IDS;os.makedirs(out,exist_ok=True);r=Rig(root)
    for id in ids:
        for k,o in SC.items():
            d=r.render(id,**o);wavfile.write(f'{out}/{id}_{k}.wav',48000,d.astype('f'))
        print(id,flush=True)
    r.close()
