()=>{ const m=LUCY.mini,I=LUCY.INP,S=LUCY.S,ts=LUCY.toScreen; const V=(x,y,z)=>{const v=LUCY.L.pos.clone();v.set(x,y,z);return v;};
const tapXY=(x,y)=>{I.on=true;I.x=x;I.y=y;m.down({x,y,dx:0,dy:0});I.on=false;m.up({x,y,sx:0,sy:0,tap:true,dt:.05});};
const tap=p=>{const s=ts(p);tapXY(s.x,s.y);}; const hold=(x,y)=>{ if(!I.on){I.on=true;I.x=x;I.y=y;m.down({x,y,dx:0,dy:0});} else {const dx=x-I.x,dy=y-I.y;I.x=x;I.y=y;m.move({x,y,dx,dy,sx:x-(m.joy?m.joy.x:x),sy:y-(m.joy?m.joy.y:y)});} }; const rel=(t)=>{ if(I.on){I.on=false;m.up({x:I.x,y:I.y,sx:0,sy:0,tap:!!t,dt:1});} };
const stick=(dx,dy)=>{ const d=Math.hypot(dx,dy)||1; I.on=true; m.joy={x:200,y:500,dx:dx/d*60,dy:dy/d*60}; }; const mvx=(cur,to,k)=>{ const d=(to-cur)/k; if(Math.abs(d)>.5) m.def.move(m,{dx:Math.max(-60,Math.min(60,d)),dy:0,sx:d,sy:0,x:200,y:400}); };
let cd=0; const every=(n,f)=>{ if(--cd<=0){cd=n;f();} }; const L=LUCY.L; const mem={};
window.PIL={
 bohrer:s=>{const d=s.d.position; if(s.st==='fest') every(9,()=>tap(V(d.x,d.y,d.z+.4))); else if(s.st==='warn'&&s.lane===s.dl) every(12,()=>tapXY(s.lane===0?300:90,700)); },
 roller:s=>{let t=null; for(const o of s.o){const z=o.g.position.z; if(z>-9&&z<0&&o.kind==='x'&&Math.abs(o.g.position.x-s.tx)<o.r+.35){t=o.g.position.x>0?o.g.position.x-1.5:o.g.position.x+1.5;}} if(t===null){const l=s.o.filter(o=>o.kind==='l'&&o.g.position.z<-.2).sort((a,b)=>b.g.position.z-a.g.position.z)[0]; if(l)t=l.g.position.x;} if(t!==null)mvx(s.tx,t,.0125);},
 tauben:s=>{const c=s.p.filter(c=>c.st===0).sort((a,b)=>Math.hypot(a.pos.x,a.pos.z)-Math.hypot(b.pos.x,b.pos.z))[0]; if(c)stick(c.pos.x-L.pos.x,c.pos.z-L.pos.z); else {I.on=false;m.joy=null;}},
 becher:s=>{if(s.st==='wahl')every(20,()=>tap(V(s.c[s.at].position.x,1.15,.1)));},
 klingel:s=>{if(s.st==='da'&&!s.done&&(s.k==='post'||s.k==='dieb')&&s.len-s.q>.35)tapXY(200,400);},
 socken:s=>{every(16,()=>{ if(s.o.length>=2)return; mem.k=mem.k||{}; const o=s.c.filter(c=>!c.ok&&!c.to); if(!o.length)return; const c=s.o.length?(o.find(c=>c.id===s.o[0].id&&c.seen)||o[Math.random()*o.length|0]):o[Math.random()*o.length|0]; c.seen=1; tap(c.g.position);});},
 eis:s=>{const o=s.sp.filter(o=>!o.hot)[0]; if(!o){rel();return;} const h=s.sp.find(q=>q.hot&&Math.hypot(q.x-L.nosePos().x,q.z-L.nosePos().z)<.45); const p=ts(V(o.x,0,o.z)); if(h&&h!==o){rel();return;} hold(p.x,p.y);},
 kehrer:s=>{let ax=0,az=0; const k=s.k.slice().sort((a,b)=>a.position.distanceTo(L.pos)-b.position.distanceTo(L.pos))[0]; if(k){const d=k.position.distanceTo(L.pos);ax=(k.position.x-L.pos.x)/d;az=(k.position.z-L.pos.z)/d;} for(const q of s.m){const dx=L.pos.x-q.g.position.x,dz=L.pos.z-q.g.position.z,d=Math.hypot(dx,dz); if(d<2){ax+=dx/d*(2-d)*2.2;az+=dz/d*(2-d)*2.2;}} stick(ax,az);},
 fliegen:s=>{every(14,()=>{const f=s.f.find(f=>!f.w&&f.age>.7); if(f)tap(f.pos);});},
 frisbee:s=>{mvx(s.tx,s.st==='flug'?s.d.position.x:0,.0125); if(s.st==='flug'&&1-s.q/s.T>.80&&L.jumpY<=0)m.def.up(m,{tap:true});},
 huerde:s=>{const o=s.o.find(o=>!o.ok&&o.g.position.x>L.pos.x-.2); if(!o)return; const t=(o.g.position.x-L.pos.x)/s.v; if(o.kind==='t'){if(t<.35&&s.duck<=0){m.def.down(m);m.def.move(m,{sy:40});}} else if(t<.27&&t>0&&L.jumpY<=0){m.def.down(m);m.def.up(m,{});}},
 slalom:s=>{const o=s.p.find(o=>!o.done); if(o&&o.z>L.pos.z-1.7)tapXY(o.d<0?80:310,500);},
 laub:s=>{if(s.st==='wahl')every(20,()=>tap(s.h[s.at].g.position.clone().setY(.3)));},
 maulwurf:s=>{every(13,()=>{const h=s.h.find(h=>h.st===1&&h.kind!=='b'); if(h)tap(V(h.x,.3,h.z));});},
 blasen:s=>{every(26,()=>{const by=[0,1,2,3].map(c=>s.b.filter(b=>b.c===c&&b.position.y>.3)).sort((a,b)=>b.length-a.length)[0]; if(!by.length)return; const f=by.slice(0,4); const p=ts(f[0].position); m.down({x:p.x,y:p.y}); for(const q of f.slice(1)){const r=ts(q.position);m.move({x:r.x,y:r.y,dx:0,dy:0});} m.up({tap:false});});},
 eichhorn:s=>{const g=s.o.filter(o=>!o.bad&&o.g.position.y>.8).sort((a,b)=>a.g.position.y-b.g.position.y)[0], b=s.o.find(o=>o.bad&&o.g.position.y<2.2&&o.g.position.y>.7&&Math.abs(o.g.position.x-s.tx)<.75); let t=g?g.g.position.x:0; if(b)t=b.g.position.x>0?b.g.position.x-.95:b.g.position.x+.95; mvx(s.tx,t,.0115);},
 wildschwein:s=>{const c=s.p.filter(c=>c.st===0).sort((a,b)=>a.pos.distanceTo(L.pos)-b.pos.distanceTo(L.pos))[0]; if(!c)return; const p=ts(c.pos); const d=c.pos.distanceTo(L.pos); const need=c.big?.95:Math.max(.15,(d-2.3)/4.2); if(!I.on)hold(p.x,p.y); else {hold(p.x,p.y); if(s.ch>=Math.min(.97,need)&&d<6)rel();}},
 faehrte:s=>{const p=ts(s.h);hold(p.x,p.y);},
 stamm:s=>{const w=s.a*1.0+s.va*.55; if(Math.abs(w)>.05)hold(w>0?90:300,500); else rel();},
 pilz:s=>{ if(s.c&&!s.c.go&&s.c.t>.32) m.def.send(m,[1,1,0,0,1,0][s.c.i]?1:-1);},
 gluehwurm:s=>{if(s.st==='du'&&s.seq.length<13)every(9,()=>tap(s.f[s.seq[s.i]].g.position)); else if(s.st==='du')tap(s.f[(s.seq[s.i]+1)%5].g.position);},
 stock:s=>{const o=s.o.find(o=>!o.ok); if(o)mvx(-s.ta,-o.a,.0125);},
 ente:s=>{if(s.t.length>=4||(!s.k.length&&s.t.length))stick(0-L.pos.x,-3.6-L.pos.z); else {const c=s.k.sort((a,b)=>a.pos.distanceTo(L.pos)-b.pos.distanceTo(L.pos))[0]; if(c)stick(c.pos.x-L.pos.x,c.pos.z-L.pos.z);}},
 welle:s=>{let t=null; const b=s.o.find(o=>o.k!=='m'&&o.x>-.6&&o.x<1.6&&Math.abs(o.v-s.ty)<.16); if(b)t=b.v>.42?b.v-.22:b.v+.22; else {const o=s.o.filter(o=>o.k==='m'&&o.x>-.4).sort((a,b)=>a.x-b.x)[0]; if(o)t=o.v;} if(t!==null)m.def.move(m,{dy:Math.max(-40,Math.min(40,(s.ty-t)/.0036)),dx:0});},
 regenschirm:s=>{for(const o of s.o)if(Math.abs(o.t-1.35)<.03&&!o.z){o.z=1;tapXY(o.l?310:80,600);break;}},
 muschel:s=>{if(!s.job)every(4,()=>{const cl=s.c.filter(c=>!c.o); const w=c=>{let v=0;for(const q of s.c)if(q.o&&!q.b&&Math.abs(q.r-c.r)<2&&Math.abs(q.c-c.c)<2){const n=s.c.filter(z=>z.b&&z!==q&&Math.abs(z.r-q.r)<2&&Math.abs(z.c-q.c)<2).length;const f=s.c.filter(z=>z.b&&z.o&&Math.abs(z.r-q.r)<2&&Math.abs(z.c-q.c)<2).length;v+=(n-f)>0?(n-f):-9;}return v+Math.random()*.2;}; const c=cl.map(c=>[w(c),c]).sort((a,b)=>b[0]-a[0])[0][1]; tap(V(c.x,.1,c.z));});},
 schaf:s=>{const c=s.s.filter(c=>!c.ok).sort((a,b)=>b.pos.distanceTo(V(0,0,-4.6))-a.pos.distanceTo(V(0,0,-4.6)))[0]; if(!c)return; const dx=c.pos.x-0,dz=c.pos.z+4.9,d=Math.hypot(dx,dz); const tx=c.pos.x+dx/d*1.35,tz=c.pos.z+dz/d*1.35; let ex=tx-L.pos.x,ez=tz-L.pos.z; const e=Math.hypot(ex,ez); if(e<.15){I.on=false;m.joy=null;return;} const cd2=Math.hypot(c.pos.x-L.pos.x,c.pos.z-L.pos.z); if(cd2<1.3&&e>.9){ex+=(L.pos.x-c.pos.x)*1.6;ez+=(L.pos.z-c.pos.z)*1.6;} stick(ex,ez);},
 gans:s=>{ if(s.st==='weg')hold(200,500); else rel();},
 huhn:s=>{ if(s.st==='frage')every(10,()=>{const b=[...document.querySelectorAll('.knopfreihe button')].find(b=>b.textContent==s.n); if(b)b.click();});},
 heu:s=>{ let best=null; for(const p of s.p){ if(p.br)continue; const y=p.y; const v=s.vy; const h=s.y+(v>0?v*v/23:0); if(y<h-.15&&y>s.y-3){ if(!best||y>best.y)best=p; } } if(best)mvx(s.tx,best.g.position.x,.012);}
}; window.RUNP=(id,n)=>{ for(let i=0;i<n&&m.state==='play';i++){ PIL[id](m.s); if(m.state!=='play')break; LUCY.step(1/36);} return m.state; }; }
