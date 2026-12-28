window.probeInit=async()=>{ const L=await import('/js/lang.js'); window.L_=L; const en=L.words('en'); const v=L.lang(); const W=v==='bg'?null:L.words(v);
  const strip=s=>s.replace(/\{\d\}/g,'').trim();
  window.foreign=new Set(); if(v!=='en'){ for(const k in en){ const own=v==='bg'?k.split('|')[0]:W[k]; if(en[k]!==own && /[A-Za-z]{3}/.test(en[k])) foreign.add(en[k]); } }
  // думи, които са еднакви с правилен надпис на този език, не са чужди
  const mine=new Set(v==='bg'?Object.keys(en).map(k=>k.split('|')[0]):Object.values(W)); for(const s of [...foreign]) if(mine.has(s)) foreign.delete(s);
  window.vv=v; };
window.probe=(tag='',root)=>{
  const out=[],mode=document.body.dataset.mode,app=document.getElementById('app');
  const R=root||document.getElementById({pads:'pads'}[mode]||mode)||app, A=app.getBoundingClientRect();
  const cs=new Map(),S=e=>{let s=cs.get(e); if(!s)cs.set(e,s=getComputedStyle(e)); return s};
  const vis=e=>{for(let x=e;x&&x!==document.body;x=x.parentElement){const s=S(x); if(s.display==='none'||s.visibility==='hidden'||+s.opacity<.05)return false} return true};
  const alpha=c=>{const m=/rgba?\(([^)]+)\)/.exec(c); if(!m)return 1; const a=m[1].split(/[ ,\/]+/); return a.length>3?+a[3]:1};
  const boxy=e=>{const s=S(e); return e.tagName==='BUTTON'||alpha(s.backgroundColor)>.04||s.backgroundImage!=='none'||(parseFloat(s.borderTopWidth)>0&&alpha(s.borderTopColor)>.05)};
  const name=e=>{let s=''; for(let x=e,i=0;x&&x!==R.parentElement&&i<4;x=x.parentElement,i++) s=(x.id?'#'+x.id:x.tagName.toLowerCase()+(x.className&&typeof x.className==='string'?'.'+x.className.trim().split(/\s+/)[0]:''))+(s?'>'+s:''); return s};
  const T=[],w=document.createTreeWalker(R,NodeFilter.SHOW_TEXT);
  while(w.nextNode()){ const n=w.currentNode,e=n.parentElement,x=n.nodeValue.trim(); if(!x||!e||['SCRIPT','STYLE','OPTION'].includes(e.tagName)||e.closest('svg')||!vis(e))continue;
    const r=document.createRange(); r.selectNodeContents(n); const q=[...r.getClientRects()].filter(a=>a.width>0); if(!q.length)continue; if(e.closest('#r-joblist')&&!e.closest('#r-jobs').classList.contains('open'))continue; if(e.id==='knob')continue; const lg=document.getElementById('h-langs'); if(mode==='home'&&lg&&!lg.hidden&&!e.closest('#h-langs'))continue;
    const b={l:Math.min(...q.map(a=>a.left)),r:Math.max(...q.map(a=>a.right)),t:Math.min(...q.map(a=>a.top)),b:Math.max(...q.map(a=>a.bottom))}; const fs=parseFloat(S(e).fontSize);
    // линията на буквите е по-ниска от кутията на реда
    const h=q[0].height, cut=Math.max(0,(h-fs*1.0)/2); b.t+=cut; b.b-=cut; b.lines=new Set(q.map(a=>Math.round(a.top))).size;
    T.push({n,e,x,b,fs}); }
  const push=(k,t,d)=>out.push({k,tag,x:t.x.slice(0,90),at:name(t.e),d:Math.round(d*10)/10});
  const scrollX=e=>e.closest('#s-tracks,.strip,#md-box');
  const scrollY=e=>{for(let x=e;x&&x!==app;x=x.parentElement){const s=S(x); if((s.overflowY==='auto'||s.overflowY==='scroll')&&x.scrollHeight>x.clientHeight+1)return x} return null};
  for(const t of T){ const {e,b}=t, sx=scrollX(e), sy=scrollY(e);
    if(!sx&&(b.r>A.right+1||b.l<A.left-1))push('извън екрана',t,Math.max(b.r-A.right,A.left-b.l));
    if(!sy&&!sx&&(b.b>A.bottom+1||b.t<A.top-1))push('извън екрана',t,Math.max(b.b-A.bottom,A.top-b.t));
    for(let x=e;x&&x!==app;x=x.parentElement){ const s=S(x),q=x.getBoundingClientRect();
      if(s.overflowX==='hidden'||s.overflowX==='clip'){ if(b.r>q.right+1||b.l<q.left-1)push(s.textOverflow==='ellipsis'?'многоточие':'отрязан',t,Math.max(b.r-q.right,q.left-b.l)); }
      if((s.overflowY==='hidden'||s.overflowY==='clip')&&x!==R&&!(sy&&x.contains(sy))&&(b.b>q.bottom+2||b.t<q.top-2))push('отрязан надолу',t,Math.max(b.b-q.bottom,q.top-b.t));
      if((s.overflowY==='auto'||s.overflowY==='scroll')&&!sx&&(b.r>q.right+1))push('отрязан',t,b.r-q.right);
    }
    let box=e; while(box&&box!==R&&!boxy(box))box=box.parentElement;
    if(box&&box!==R){ const q=box.getBoundingClientRect(),o=Math.max(b.r-q.right,q.left-b.l),o2=Math.max(b.b-q.bottom,q.top-b.t); t.box=box;
      if(o>1)push('излиза от кутията',t,o); else if(o>-2.5&&q.width<A.width*.9)push('опира в ръба',t,o); if(o2>1.5&&!(sy&&box.contains(sy)))push('излиза от кутията надолу',t,o2); }
    if(S(e).display!=='inline'&&e.scrollWidth>e.clientWidth+1&&e.clientWidth>0&&!sx)push('по-широк от мястото си',t,e.scrollWidth-e.clientWidth);
    if(window.vv&&!['bg','ru'].includes(vv)&&/[А-Яа-я]/.test(t.x)&&!e.closest('#h-langs,.seg button')&&!/^(Български|Русский)$/.test(t.x))push('кирилица',t,0);
    if(window.foreign?.has(t.x))push('на друг език?',t,0);
  }
  const hit=(p,q,m=2)=>{const w=Math.min(p.r,q.r)-Math.max(p.l,q.l),h=Math.min(p.b,q.b)-Math.max(p.t,q.t); return w>m&&h>m?Math.min(w,h):0};
  for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){ const p=T[i],q=T[j]; const k=hit(p.b,q.b); if(k&&!p.e.contains(q.e)&&!q.e.contains(p.e)&&scrollY(p.e)===scrollY(q.e)&&scrollX(p.e)===scrollX(q.e))push('върху „'+q.x.slice(0,30)+'“',p,k); }
  const B=[...R.querySelectorAll('button,input,.pad,#r-map,#r-speed,#knob')].filter(vis).map(e=>{const r=e.getBoundingClientRect(); return{e,b:{l:r.left,r:r.right,t:r.top,b:r.bottom}}});
  for(const t of T)for(const q of B){ if(q.e.contains(t.e)||t.e.contains(q.e)||q.e.id==='r-jobs')continue; if(mode==='home'&&document.getElementById('h-langs')&&!document.getElementById('h-langs').hidden)continue; const k=hit(t.b,q.b,3); if(k&&scrollY(t.e)===scrollY(q.e)&&scrollX(t.e)===scrollX(q.e))push('върху бутон '+name(q.e),t,k); }
  return out; };
window.ff=(sec,opt={})=>{ const p=app.play; if(!p)return 'no play'; let n=0; const D=opt.dt||1/60, was=app.R.render; app.R.render=()=>{}; let now=performance.now();
  try{ while(n<sec&&!p.ended&&app.play===p&&!(opt.until&&opt.until(p))){ now+=D*1000; app.input.read?.(now); opt.each?.(p,n); p.frame(D,now); app.hud.update(now,D); n+=D; } }finally{app.R.render=was} return {n,ended:p.ended,t:p.t}; };
