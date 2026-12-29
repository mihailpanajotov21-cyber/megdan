// Добър играч с еднаква кола срещу седем: колко често печели и дали темпото им е равно. node test/win.mjs '{}' [трудност 0-2] [повторения] [сила от,до] [коли]
import { CARS, dims, stage, STAGES, R, drive, rubber } from './lib.mjs';
import { LEVELS } from '../js/ai.js';
import { rivalsFor, carOf } from '../js/cars.js';
const ov=JSON.parse(process.argv[2]||'{}'),lvl=+process.argv[3],K=+process.argv[4]||4,[a0,a1]=(process.argv[5]||'1.5,1.65').split(',').map(Number),cs=process.argv[6]?.split(',')||CARS.filter(c=>!c.secret).map(c=>c.id);
Object.assign(LEVELS[lvl],ov);
LEVELS[9]={...LEVELS[2],corner:.97,top:0,hold:1,wait:0,push:0,wob:.25,boost:.25,gain:.2};
const all=STAGES.filter(s=>(s.mode==='laps'||s.mode==='race')&&!s.jet);let W=0,N=0,PL=0,BP=0;const D=[],Q=[...Array(12)].map(()=>[]),row=[];
for(const c of all){let w=0,n=0,pl=0;for(let k=0;k<K;k++){const S=stage(c),P=S.P,id=cs[(k*7+all.indexOf(c)*3)%cs.length],own=carOf(id),ids=rivalsFor(id,7),line=P.line*4,goal=P.closed?line+c.laps*P.len:P.end*4,m=[...ids,own].map((q,i)=>new R.Racer(q,dims[q.id],S,i)),me=m[7],sk=a0+(a1-a0)*Math.random();
 m[6].boss=true;me.man=true;for(const q of S.things){q.got=0;q.lap=undefined;q.hit=0}
 const tm=m.map(()=>[0]);let t=0,i=0;while(t<400&&m.some(q=>!q.done)){if(i++%4===0)for(const q of m)if(!q.done){if(q===me){LEVELS[9].hold=sk;drive(me,m,9,R.DT*4,null);me.skill=sk;me.gain=.2}else drive(q,m,lvl,R.DT*4,me)}
  for(const [j,q] of m.entries()){q.step(R.DT,{go:true,hands:q===me,rubber:q===me?0:rubber(q,me,lvl)});R.things(q,S,R.DT);while(tm[j].length<13&&q.S>=line+tm[j].length*(goal-line)/12)tm[j].push(t);if(!q.done&&q.S>=goal)q.done=t}
  for(const q of S.things)if(q.got>0)q.got=Math.max(0,q.got-R.DT);R.drafts(m,R.DT);t+=R.DT}
 const f=m.slice(0,7).map(q=>q.done),pl1=1+f.filter(x=>x<me.done).length;pl+=pl1;if(pl1===1)w++;n++;D.push(me.done-Math.min(...f));if(m[6].done===Math.min(...f))BP++;
 if(P.closed)for(let j=0;j<12;j++)for(let r=0;r<7;r++)Q[j].push((tm[r][j+1]-tm[r][j])/(goal-line)*12000)}
 W+=w;N+=n;PL+=pl;row.push(c.id.slice(0,6)+' '+w+'/'+n)}
const A=x=>x.reduce((p,q)=>p+q,0)/x.length;console.log('ниво',lvl,'победи',Math.round(W/N*100)+'%','място',(PL/N).toFixed(1),'разлика с първия',A(D).toFixed(1),'Пенчо води',Math.round(BP/N*100)+'%','| темпо',Q.map((x,i)=>A(x).toFixed(1)+(i%4===3?' |':'')).join(' '),row.join(' '))
