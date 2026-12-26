# Преместване на адреса: два местни сървъра играят стария и новия. python3 test/move.py
import subprocess,json,re
from playwright.sync_api import sync_playwright as S
P=[subprocess.Popen(['python3','-m','http.server',str(p)],stdout=-3,stderr=-3) for p in(8131,8132)]
src=open('js/move.js').read()
with S() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--host-resolver-rules=MAP old.github.io 127.0.0.1,MAP new.test 127.0.0.1','--unsafely-treat-insecure-origin-as-secure=http://old.github.io:8131,http://new.test:8132'])
    def ctx(live):
        c=b.new_context(viewport={'width':844,'height':392},locale='en-US',service_workers='block');g=c.new_page();g.set_default_timeout(170000);g.on('pageerror',lambda e:print('ERR',e))
        c.route('**/js/move.js',lambda r:r.fulfill(body=src.replace('https://playsixthgear.com/','http://new.test:8132/'),content_type='text/javascript'))
        c.route('http://new.test:8132/home.json',lambda r:r.fulfill(body='{"game":"Sixth Gear"}' if live==1 else '<html>parked</html>',content_type='application/json',headers={'access-control-allow-origin':'*'}) if live else r.abort())
        return c,g
    SAVE="import('./js/store.js').then(x=>{const v=x.save;v.coins=54321;v.races=7;v.cars=['petrohan','tenekiata','sharkolia','musala'];v.car='musala';v.rk={pts:260,s:0,w:9,l:2,best:2};x.store();localStorage.setItem('megdan2.acc','{\"uid\":\"u\",\"refresh\":\"SECRET\"}');localStorage.setItem('megdan2.top.x','{\"t\":61.2}');localStorage.setItem('megdan2.ghost.x','G'.repeat(200000))})"
    for live,name in((0,'новият го няма'),(2,'чужд паркиран адрес'),(1,'новият е готов')):
        c,g=ctx(live);g.goto('http://old.github.io:8131/');g.wait_for_selector('#h-solo',state='visible');g.wait_for_timeout(1500)
        first=g.url;g.goto('http://old.github.io:8131/privacy.html') if live!=1 else None
        if live!=1:
            g.goto('http://old.github.io:8131/');g.wait_for_selector('#h-solo',state='visible');g.wait_for_timeout(1500);assert 'old.github.io' in g.url,g.url;print('ок:',name,'остава на стария');c.close();continue
        c.close()
        # напредък на стария, после се отваря пак
        c,g=ctx(0);g.goto('http://old.github.io:8131/');g.wait_for_selector('#h-solo',state='visible');g.evaluate(SAVE);g.wait_for_timeout(400)
        c.unroute('http://new.test:8132/home.json');c.route('http://new.test:8132/home.json',lambda r:r.fulfill(body='{"game":"Sixth Gear"}',content_type='application/json',headers={'access-control-allow-origin':'*'}))
        seen=[];g.on('framenavigated',lambda f:seen.append(f.url));g.goto('http://old.github.io:8131/');g.wait_for_url('http://new.test:8132/**');g.wait_for_selector('#h-solo',state='visible');g.wait_for_timeout(1500)
        r=g.evaluate("(()=>({url:location.href,s:JSON.parse(localStorage.getItem('megdan2')),acc:localStorage.getItem('megdan2.acc'),top:localStorage.getItem('megdan2.top.x'),gh:localStorage.getItem('megdan2.ghost.x')?.length,coins:app.save.coins,car:app.save.car}))()")
        assert r['url']=='http://new.test:8132/',r['url'];assert r['coins']==54321 and r['car']=='musala' and r['s']['rk']['pts']==260 and r['top'] and r['gh']==200000,r;assert not(r['acc'] and 'SECRET' in r['acc'])
        print('ок:',name,'| монети',r['coins'],'кола',r['car'],'| най-дълъг адрес',max(map(len,seen)))
        # втори път: новата игра вече има свой напредък и не се презаписва
        g.evaluate("(()=>{app.save.coins=777;app.save.races=20;app.store()})()");g.goto('http://old.github.io:8131/');g.wait_for_url('http://new.test:8132/**');g.wait_for_selector('#h-solo',state='visible');g.wait_for_timeout(800);assert g.evaluate('app.save.coins')==777;print('ок: по-новият напредък остава')
        g.goto('http://new.test:8132/#m=broken!!');g.reload();g.wait_for_selector('#h-solo',state='visible');assert g.evaluate('app.save.coins')==777;print('ок: повреден адрес не пречи');c.close()
for x in P:x.kill()
