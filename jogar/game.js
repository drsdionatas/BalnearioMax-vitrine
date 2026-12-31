// Jogo: física, câmera, partículas, som, HUD
import{gl,initGL,M,V,clamp,mix,sst}from'./gl.js';
import{Renderer,SUN}from'./render.js';
import{cabecaM}from'./piloto.js';
import{build,cx,dcx,terr,pool,LEN}from'./world.js';
const $=i=>document.getElementById(i),store={get(k){try{return JSON.parse(localStorage.getItem('mare-'+k))}catch{return null}},set(k,v){try{localStorage.setItem('mare-'+k,JSON.stringify(v))}catch{}}};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,TIME=60,VMAX=33.5,VN=47;
let R,W,st='load',t=0,last=0,quality=store.get('q')||'auto',mute=!!store.get('m');
const inp={steer:0,brake:false,nitro:false,l:0,r:0};
const b={};
function reset(){Object.assign(b,{s:-6,o:-1.5,v:0,h:0,vh:0,y:terr(-1.5,-6),vy:0,air:0,at:0,st:0,pit:0,rol:0,spin:0,nitro:.45,time:TIME,score:0,hits:0,best:0,jump:0,hit:0,nit:0,shake:0,combo:0,stun:0,done:false,win:false,end:0,max:0,near:0});
 W.obs.forEach(q=>q.p=0);W.cans.forEach(q=>q.got=0);trail.length=0;parts.length=0;cam.init=false}
// ---------- partículas ----------
const parts=[],spr={v:new Float32Array(700*12),n:0},trail=[],tr={v:new Float32Array(600*6*4),n:0};
const rnd=(a,c)=>a+(c-a)*Math.random();
const emit=(p,v,life,s0,s1,col,al,kind,drag=1.2,g=0)=>{if(parts.length<430)parts.push({p,v,l:life,L:life,s0,s1,c:col,a:al,k:kind,d:drag,g,r:Math.random()*6.28,u:Math.random(),w:Math.random()})};
const WIND=[11,0,3.5];
function stepParts(dt){for(let i=parts.length;i--;){const q=parts[i];q.l-=dt;if(q.l<=0){parts[i]=parts.at(-1);parts.pop();continue}const k=Math.exp(-q.d*dt);
  for(let j=0;j<3;j++){const w=q.k===0?WIND[j]*.75:q.k===1?WIND[j]*.25:0;q.v[j]=w+(q.v[j]-w)*k;q.p[j]+=q.v[j]*dt}q.v[1]-=q.g*dt}}
function fill(cs){let n=0;const put=(p,s,c,a,rot,k,u,w)=>{if(n<700){spr.v.set([p[0],p[1],p[2],s,c[0],c[1],c[2],a,rot,k,u,w],n*12);n++}};
 for(const f of near4){const q=wp(f[0],f[1],.85);for(let i=0;i<11;i++){const a=(t*1.25+i/11+f[0]*.13)%1,j=Math.sin(i*7.3+f[0]);put([q[0]+a*a*1.5+j*.13*(1-a),q[1]+a*1.65,q[2]+j*.1+a*a*.4],(.34-.2*a)*1.25,[7,2.1-.9*a,.35],(1-a)*.75,i+t,1,i*.37,j)}
  for(let i=0;i<4;i++){const a=(t*.45+i/4)%1;put([q[0]+a*5,q[1]+1.4+a*2.4,q[2]+a*1.6],.35+a*1.5,[.13,.11,.10],(1-a)*Math.min(1,a*5)*.5,i+a,0,i*.3,.4)}}
 for(const q of parts){const a=q.l/q.L;put(q.p,mix(q.s1,q.s0,a),q.c,q.a*Math.min(1,a*1.6)*Math.min(1,(1-a)*9+.15),q.r+q.l*.6,q.k,q.u,q.w)}spr.n=n}
const wp=(s,o,dy=0)=>[cx(s)+o,terr(o,s)+dy,-s];
let near4=[];
// ---------- física ----------
const rampAt=(o,s)=>{for(const q of W.ramps)if(s>q.s-4.5&&s<q.s+4.5&&Math.abs(o-q.o)<2.9)return(s-q.s+4.5)/9*1.05;return 0};
const ground=(o,s)=>terr(o,s)+rampAt(o,s);
function physics(dt){
 const run=st==='play',c=clamp(inp.r-inp.l+inp.steer,-1,1);let nit=run&&inp.nitro&&b.nitro>0&&b.stun<=0;
 b.st+=((run?c:0)-b.st)*Math.min(1,dt*7);
 const g=ground(b.o,b.s),onG=b.y<=g+.02;
 const water=sst(12.5,17,b.o),berm=sst(-15.5,-18.5,b.o),dune=1-sst(-18.6,-15.8,b.o);
 let vm=(nit?VN:VMAX)*(1-.42*water)*(1-.4*dune);if(!run)vm=b.done?9:0;if(run&&inp.brake)vm=9;if(b.stun>0){b.stun-=dt;vm*=.5}
 b.v+=(vm-b.v)*(1-Math.exp(-dt*(vm>b.v?(nit?1.15:.62):inp.brake?2.4:1.3)));if(run&&b.v<2&&!inp.brake)b.v+=9*dt;
 b.nitro=clamp(b.nitro+(nit?-dt*.30:run?dt*.012:0),0,1);b.nit+=((nit?1:0)-b.nit)*Math.min(1,dt*5);
 const tg=b.st*.40*(onG?1:.6)*clamp(b.v/12,0,1);b.h+=(tg-b.h)*Math.min(1,dt*(onG?5.5:1.8));
 b.vh=b.v*Math.sin(b.h);b.o+=b.vh*dt;b.s+=b.v*Math.cos(b.h)*dt;
 if(b.o>17.2){b.o=17.2}if(b.o<-17.8){b.o=-17.8;if(b.v>14&&run){b.shake=Math.max(b.shake,.25);b.v*=1-dt*.8;if(Math.random()<.5)spark(3)}}
 const g2=ground(b.o,b.s);const sl=(g2-g)/Math.max(dt,1e-4);
 if(onG&&!(sl<b.vy-9.8*dt*3.2&&b.v>12)){b.y=g2;b.vy=clamp(sl,-9,9);if(b.at>.28&&run){}b.at=0}
 else{b.vy-=13.5*dt;b.y+=b.vy*dt;b.at+=dt;if(b.y<=g2){const im=-b.vy+sl;b.y=g2;b.vy=0;
   if(b.at>.42&&run){const p=Math.round(b.at*300/10)*10;b.jump=Math.max(b.jump,b.at);b.score+=p;pop('Voo '+b.at.toFixed(1).replace('.',',')+' s',p);snd.thud(1)}
   if(im>3){snd.clank(clamp(im/9,.2,1));dirt=Math.min(1,dirt+.35);for(let i=0;i<8;i++)spark(1);b.shake=Math.max(b.shake,clamp(im*.06,0,.6));for(let i=0;i<16;i++)dust(rnd(-1,1.6),rnd(-1,1),rnd(1,3),1.4)}b.at=0}}
 b.air=b.y>g2+.12?1:0;
 // inclinação da carroceria
 const e=.75,p1=terr(b.o,b.s+e)+rampAt(b.o,b.s+e),p0=terr(b.o,b.s-e)+rampAt(b.o,b.s-e),rr=terr(b.o+1.3,b.s),rl=terr(b.o-.3,b.s);
 const tp=b.air?clamp(b.vy*.028,-.22,.26):Math.atan((p1-p0)/(2*e)),trr=b.air?b.st*-.08:Math.atan((rr-rl)/1.6);
 b.pit+=(tp+(nit?.05:0)-b.pit)*Math.min(1,dt*(b.air?3:14));b.rol+=(trr+b.st*.075*clamp(b.v/20,0,1)-b.rol)*Math.min(1,dt*10);
 b.spin-=b.v*dt/.4;b.max=Math.max(b.max,b.v);
 // poeira, água e chamas
 const n=b.v*dt*(b.air?0:1);dq+=n;const wet=Math.max(water,pool(b.o,b.s));
 while(dq>.62){dq-=.62;for(const[x,z]of[[0,.75],[1.35,.2]]){if(wet>.4)emit(at(x,.1,z),[rnd(-2.5,2.5)+(x?2:-1),rnd(2,4.5),-b.v*.55+rnd(-1,1)],rnd(.35,.6),.12,.55,[.75,.72,.66],.38,0,1,9);else dust(x,z,rnd(.5,1.6),1)}}
 if(b.nit>.25)for(const x of[-.29,.29])for(let i=0;i<2;i++)emit(at(x,.7,1.2),[rnd(-.4,.4),rnd(0,.6),-b.v*.92+3],rnd(.05,.10),.12,.03,[4.6,2.0,.55],.55*b.nit,1,.2);
 trailT-=b.v*dt;if(trailT<0&&b.v>1){trailT=.9;trail.push(b.air||rampAt(b.o,b.s)?null:[b.s,b.o,b.h]);if(trail.length>58)trail.shift()}
 if(!run)return;
 // colisões e quase-batidas
 for(const q of W.obs){if(q.p)continue;const ds=q.s-b.s;if(ds>4||ds<-3)continue;const d=Math.min(Math.abs(q.o-b.o),Math.abs(q.o-b.o-1.15)),R=q.r+.42;
  if(Math.abs(ds)<1.5+q.r*.35&&d<R&&b.y<q.y+(q.k==='container'?2.1:.95)){q.p=1;const dir=Math.sign(b.o+.5-q.o)||1;b.v*=.34;b.stun=.45;b.hit=1;b.shake=1;dirt=1;b.hits++;for(let i=0;i<9;i++)emit(at(rnd(-.5,1.3),.7,-1),[rnd(-6,6),rnd(2,8),-b.v*.4+rnd(-4,4)],rnd(.8,1.5),.09,.07,[.08,.05,.035],1,0,.3,13);b.combo=0;b.o=clamp(b.o+dir*1.1,-17,16);b.h=dir*.3;spark(26);for(let i=0;i<18;i++)dust(rnd(-1,1.5),-1,rnd(1,4),1.6);snd.crash();pop('Batida',0);buzz(90)}
  else if(ds<-1.6){q.p=1;if(d<R+1.5&&b.v>20){b.combo++;const p=50*Math.min(b.combo,5);b.near++;b.score+=p;pop(b.combo>1?'Raspou ×'+b.combo:'Raspou',p);snd.whoosh()}}}
 for(const q of W.cans)if(!q.got&&Math.abs(q.s-b.s)<2&&Math.abs(q.o-b.o-.45)<2.1&&b.y<terr(q.o,q.s)+1.6){q.got=1;b.nitro=clamp(b.nitro+.34,0,1);b.score+=100;pop('Combustível',100);snd.pick();buzz(20);for(let i=0;i<14;i++)emit(at(.4,1,-.6),[rnd(-3,3),rnd(1,5),-b.v+rnd(-3,3)],.6,.05,.01,[9,4,.9],1,2,1,5)}
 b.score+=b.v*dt*2*(1+b.nit);b.time-=dt;
 if(b.s>=LEN)finish(true);else if(b.time<=0){b.time=0;finish(false)}}
let dq=0,trailT=0;const buzz=n=>{try{navigator.vibrate?.(n)}catch{}};
const at=(x,y,z)=>M.pt(bodyM,[x,y,z]);let bodyM=M.id();
const dust=(x,z,up,k)=>emit(at(x,.12,z),[rnd(-1.4,1.4),up,-b.v*.35+rnd(-1.5,1.5)],rnd(.7,1.5)*k,.28,rnd(1.3,2.4)*k,[.50,.37,.25],.34,0,1.5,-.2);
const spark=n=>{for(let i=0;i<n;i++)emit(at(rnd(-.5,1.4),rnd(.3,.9),-1),[rnd(-7,7),rnd(1,8),-b.v*.7+rnd(-6,3)],rnd(.25,.7),.05,.015,[14,6,1.4],1,2,.6,14)};
// ---------- câmera ----------
const cam={pos:[0,3,0],at:[0,1,0],up:[0,1,0],fov:1,foc:6,yaw:0,y:0};
function camera(dt){const port=innerHeight>innerWidth,bp=[cx(b.s)+b.o,b.y,-b.s],yaw=Math.atan(dcx(b.s))+b.h*.62;
 if(st==='menu'||st==='load'){const a=2.62+.62*Math.sin(t*.16),r=port?5.6:4.5;const at0=[bp[0]+(port?.45:.1),bp[1]+(port?-.75:.95),bp[2]];cam.pos=[bp[0]+.4+Math.sin(a)*r,bp[1]+.95+.35*Math.sin(t*.21),bp[2]+Math.cos(a)*r];cam.pos[1]=Math.max(cam.pos[1],terr(cam.pos[0]-cx(b.s),-cam.pos[2])+.5);cam.at=at0;cam.fov=port?.95:.74;cam.foc=r;cam.dof=6;cam.up=[0,1,0];cam.init=false;return}
 if(st==='go'&&goT>1.15){const k=(3.2-goT)/2.05,h=M.pt(bodyM,[0,1.63,.02]),a=2.55+k*.35,r=(port?1.5:1.12)-k*.22;cam.pos=[h[0]+Math.sin(a)*r,h[1]+.02+k*.03,h[2]+Math.cos(a)*r];cam.at=[h[0]+(port?0:-.0),h[1]-(port?.03:.02),h[2]];cam.up=[0,1,0];cam.fov=.62;cam.foc=r;cam.dof=5;cam.init=false;return}
 if(st==='end'){const a=b.end*.35+.5,r=port?7:5.6,k=Math.min(1,b.end*.8);const p=[bp[0]+.4+Math.sin(a)*r,bp[1]+1.2,bp[2]+Math.cos(a)*r];cam.pos=V.mix(cam.pos,p,Math.min(1,dt*2.2));cam.at=V.mix(cam.at,[bp[0]+.4,bp[1]+1.2,bp[2]],Math.min(1,dt*5));cam.fov+=((port?1.05:.85)-cam.fov)*dt*2;cam.foc=r;cam.dof=6*k;cam.up=[0,1,0];return}
 if(!cam.init){cam.yaw=yaw;cam.y=b.y;cam.init=true;cam.fov=port?1.2:.95}
 cam.yaw+=(yaw-cam.yaw)*Math.min(1,dt*6);cam.y+=(b.y-cam.y)*Math.min(1,dt*(b.air?6:9));
 const d=(port?6.6:4.9)+b.nit*.5+(b.v/VMAX)*.35,f=[Math.sin(cam.yaw),0,-Math.cos(cam.yaw)];
 cam.pos=[bp[0]+.42-f[0]*d,cam.y+(port?2.35:1.72),bp[2]-f[2]*d];const co=cam.pos[0]-cx(-cam.pos[2]);cam.pos[1]=Math.max(cam.pos[1],terr(co,-cam.pos[2])+.55);
 const sh=(calm?0:1)*(b.shake*.16+b.nit*.022+b.v*.00022);cam.pos=cam.pos.map((v,i)=>v+sh*Math.sin(t*(41+i*13)+i*2));
 cam.at=[bp[0]+.42+f[0]*7,cam.y+(port?1.5:1.25)+b.vy*.02,bp[2]+f[2]*7];const ro=(calm?0:1)*(-b.st*.045);cam.up=[Math.sin(ro)*Math.cos(cam.yaw),Math.cos(ro),Math.sin(ro)*Math.sin(cam.yaw)];
 cam.fov+=((port?1.22:.98)+b.nit*.2+b.v/VMAX*.08-cam.fov)*Math.min(1,dt*4);cam.foc=d;cam.dof=2.2}
function pose(){const y=-(Math.atan(dcx(b.s))+b.h*1.05),idle=b.v<1?Math.sin(t*46)*.0025:Math.sin(b.s*2.3)*.006;
 bodyM=M.all(M.T(cx(b.s)+b.o,b.y+idle,-b.s),M.RY(y),M.RX(b.pit),M.RZ(b.rol));const steer=-b.st*.36-b.h*.15;
 const F=M.all(bodyM,M.T(0,.95,-.46),M.RY(steer));
 const rider=M.all(bodyM,M.T(0,.0,0),M.T(0,.8,.3),M.RZ(-b.st*.13),M.RX(-b.nit*.13+(b.v<3?0:Math.sin(b.s*1.1)*.012)),M.T(0,-.8,-.3)),lk=st==='menu'?.22+.16*Math.sin(t*.37):st==='go'?.10*Math.sin(t*.9):-b.st*.42,hd=cabecaM(rider,lk,.05+(b.v>5?.10+Math.sin(b.s*.9)*.012:.015*Math.sin(t*.7)),-b.st*.10+.012*Math.sin(t*.53)),pv=[0,.95,-.46];
 return{body:bodyM,rider,head:hd,steer:M.all(M.inv(rider),bodyM,M.T(...pv),M.RY(steer),M.T(...pv.map(x=>-x))),fork:F,
  wf:M.all(F,M.T(0,-.54,-.42),M.RX(b.spin)),wr:M.all(bodyM,M.T(0,.4,.78),M.RX(b.spin)),ws:M.all(bodyM,M.T(1.42,.4,.12),M.RX(b.spin))}}
function doTrail(){let n=0;const v=tr.v;for(const[off,w]of[[0,.11],[1.42,.1]])for(let i=1;i<trail.length;i++){const a=trail[i-1],c=trail[i];if(!a||!c)continue;const f=i/trail.length*Math.min(1,(trail.length-i)/1.5+.35);
   const e=(q,s)=>{const o=q[1]+off+s*w;return[cx(q[0])+o,terr(o,q[0])+.022,-q[0]-off*Math.sin(q[2])]},A=e(a,-1),B=e(a,1),C=e(c,-1),D=e(c,1);
   for(const[p,s]of[[A,-1],[B,1],[C,-1],[B,1],[D,1],[C,-1]]){v.set([...p,s*Math.max(f,.01)],n*4);n++}}tr.n=n}
// ---------- som ----------
const snd={ctx:null,start(){if(this.ctx){this.ctx.resume?.();return}try{const A=this.ctx=new(window.AudioContext||webkitAudioContext)(),m=this.m=A.createGain();m.gain.value=mute?0:.55;const cp=A.createDynamicsCompressor();m.connect(cp).connect(A.destination);
  const nb=this.nb=A.createBuffer(1,A.sampleRate*2,A.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const N=(type,f,q)=>{const s=A.createBufferSource();s.buffer=nb;s.loop=true;const k=A.createBiquadFilter();k.type=type;k.frequency.value=f;k.Q.value=q;const g=A.createGain();g.gain.value=0;s.connect(k).connect(g).connect(m);s.start(0,Math.random()*2);return{k,g}};
  this.wind=N('bandpass',420,.7);this.sand=N('highpass',2600,.4);this.sea=N('lowpass',480,.3);this.crowd=N('bandpass',950,1.1);this.spl=N('bandpass',1500,.5);this.skid=N('bandpass',2100,.8);this.fire=N('bandpass',1100,.9);this.jet=N('lowpass',900,.6);
  const sh=A.createWaveShaper(),cv=new Float32Array(257);for(let i=0;i<257;i++)cv[i]=Math.tanh((i/128-1)*3);sh.curve=cv;const lp=this.lp=A.createBiquadFilter();lp.type='lowpass';lp.frequency.value=700;const g=this.eg=A.createGain();g.gain.value=0;
  this.os=[['sawtooth',1,.5],['square',.5,.45],['sawtooth',1.505,.2]].map(([w,r,v])=>{const o=A.createOscillator();o.type=w;const q=A.createGain();q.gain.value=v;o.connect(q).connect(sh);o.start();return{o,r}});
  const tr=A.createGain();tr.gain.value=.7;const lf=this.lf=A.createOscillator(),lg=A.createGain();lg.gain.value=.3;lf.connect(lg).connect(tr.gain);lf.start();sh.connect(lp).connect(tr).connect(g).connect(m)}catch{this.ctx=null}},
 set(p,v,k=.08){p.setTargetAtTime(v,this.ctx.currentTime,k)},
 tick(){if(!this.ctx)return;const p=st==='pause',v=b.v,gear=v<9?0:v<18?1:v<27?2:3,_g=gear!==this.pg&&st==='play'?(this.shift(gear>(this.pg??0)),this.pg=gear):(this.pg=gear),rpm=v<1?.12:clamp((v-gear*9)/(gear===3?20:9)*.62+.3,0,1.1)+(b.air?.18:0),f=34+rpm*78;for(const{o,r}of this.os)this.set(o.frequency,f*r,.05);this.set(this.lf.frequency,f/2,.05);
  this.set(this.lp.frequency,420+rpm*1500+b.nit*1800);this.set(this.eg.gain,p?0:st==='play'||st==='go'?.20+.06*b.nit:.09);
  this.set(this.wind.g.gain,p?0:.13+.05*Math.sin(t*.6)+v*.004);this.set(this.wind.k.frequency,380+130*Math.sin(t*.43)+v*13);this.set(this.sand.g.gain,p?0:.018+v*.0007);this.set(this.sea.g.gain,p?0:.05+.08*sst(-5,16,b.o)*(.6+.4*Math.sin(t*.55)));
  this.music();const wt=Math.max(sst(12.5,17,b.o),pool(b.o,b.s))*(b.air?0:1);this.set(this.spl.g.gain,p?0:wt*v*.011,.05);this.set(this.skid.g.gain,p||b.air?0:Math.abs(b.st)*v*.0036*(1-wt)+(inp.brake?v*.005:0),.06);
  const nf=near4[0]?Math.abs(near4[0][0]-b.s):99;this.set(this.fire.g.gain,p?0:.16*Math.exp(-nf*.12)*(.6+.8*Math.random()),.02);this.set(this.jet.g.gain,p?0:b.nit*.20,.05);
  const cr=(b.s%190>40&&b.s%190<125)?1:.4;this.set(this.crowd.g.gain,p?0:(.05*cr+(st==='end'&&b.win?.16:0)+(b.air?.07:0))*(.8+.2*Math.sin(t*5)))},
 hitn(f,q,dur,g,type='lowpass',f2=f){if(!this.ctx||mute)return;const A=this.ctx,s=A.createBufferSource(),k=A.createBiquadFilter(),a=A.createGain(),n=A.currentTime;s.buffer=this.nb;k.type=type;k.frequency.setValueAtTime(f,n);k.frequency.exponentialRampToValueAtTime(f2,n+dur);k.Q.value=q;a.gain.setValueAtTime(g,n);a.gain.exponentialRampToValueAtTime(.001,n+dur);s.connect(k).connect(a).connect(this.m);s.start(n,Math.random());s.stop(n+dur)},
 tone(f,dur,g,type='triangle',f2=f){if(!this.ctx)return;const A=this.ctx,o=A.createOscillator(),a=A.createGain(),n=A.currentTime;o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(f2,n+dur);a.gain.setValueAtTime(g,n);a.gain.exponentialRampToValueAtTime(.001,n+dur);o.connect(a).connect(this.m);o.start(n);o.stop(n+dur)},
 thunder(delay,g){if(!this.ctx||mute)return;setTimeout(()=>{this.hitn(420,.5,2.6,.75*g,'lowpass',55);this.hitn(2400,.7,.22,.22*g,'bandpass',500);setTimeout(()=>this.hitn(170,.6,2.2,.5*g,'lowpass',45),380)},delay*1000)},
 clank(g){for(const f of[1240,1870,2610])this.tone(f*rnd(.95,1.05),.13,.05*g,'triangle',f*.8);this.hitn(900,2,.14,.35*g,'bandpass',400)},
 drum(f,g,d=.32){this.tone(f,d,g,'sine',f*.42);this.hitn(f*7,.8,.05,g*.35,'lowpass',f*2)},
 // trilha: tambores de guerra que aceleram com a corrida
 music(){const A=this.ctx;if(!A||st==='pause'||mute)return;const bpm=st==='play'?116+22*clamp(b.s/LEN,0,1)+b.nit*8:84,sp=60/bpm/4,on=st==='play'||st==='go';this.nx??=0;if(performance.now()/1000<this.nx)return;const now=performance.now()/1000;this.nx=Math.max(now,this.nx+sp>now-.1?this.nx+sp:now);const i=this.bi=((this.bi??-1)+1)%32,k=i%16;
  const hot=st==='play'&&(b.time<20||b.nit>.3);if(!on){if(k===0||k===3)this.drum(62,.34,.6);return}
  if([0,3,6,8,11,14].includes(k))this.drum(k%8===0?58:72,k%8===0?.62:.38);if(hot&&k%2===1)this.drum(118,.16,.16);if(k===4||k===12)this.hitn(1500,.8,.09,.30,'bandpass',700);if(i>=28)this.drum(96+(i-28)*13,.30,.2);
  if(k%4===2)this.hitn(5200,1.5,.045,.07,'highpass',6000);if(i===0||i===16)for(const f of[i?41.2:36.7,i?61.7:55])this.tone(f,sp*14,.17,'sawtooth',f)},
 shift(up){this.hitn(up?520:300,1.5,.09,.30,'bandpass',180);if(up&&Math.random()<.7)for(let i=0;i<3;i++)setTimeout(()=>this.hitn(rnd(300,700),1.3,.05,.45,'bandpass',150),60+i*rnd(50,80))},
 crash(){this.hitn(1800,.6,.7,1,'lowpass',160);this.tone(90,.4,.8,'square',35);this.tone(640,.35,.12,'square',310)},thud(){this.hitn(260,1,.25,.8);this.tone(70,.22,.7,'sine',35)},whoosh(){this.hitn(700,1.2,.35,.5,'bandpass',2200)},pick(){this.tone(520,.12,.25);setTimeout(()=>this.tone(780,.2,.25),80)},beep(f){this.tone(f,.28,.35,'square')},horn(){for(const f of[110,138,165])this.tone(f,1.3,.3,'sawtooth',f*.97)}};
// ---------- HUD ----------
let popT=0;function pop(a,p){const e=$('pop');e.textContent=a+(p?'  +'+p:'');e.className='';void e.offsetWidth;e.className=p?'on':'on bad';popT=1.3}
function hud(dt){const T=Math.max(0,b.time);$('time').textContent=T.toFixed(1).replace('.',',');$('time').classList.toggle('low',T<10&&st==='play');$('kmh').textContent=Math.round(b.v*3.6);$('pts').textContent=Math.round(b.score).toLocaleString('pt-BR');
 const k=clamp(b.s/LEN,0,1);$('bar').style.transform=`scaleX(${k})`;$('left').textContent=b.s<LEN?Math.max(0,Math.round(LEN-b.s))+' m até a roda-gigante':'Chegou';$('nfill').style.transform=`scaleY(${b.nitro})`;$('nitro').classList.toggle('empty',b.nitro<.03)}
function show(s){st=s;document.body.dataset.s=s}
function finish(w){b.done=true;b.win=w;b.end=0;if(w){b.score+=Math.round(b.time*200)}show('end');snd.horn();inp.nitro=inp.brake=false;
 const sc=Math.round(b.score),old=store.get('best')||0,rec=sc>old;if(rec)store.set('best',sc);
 $('rt').textContent=w?'Você venceu a tempestade':'A tempestade te alcançou';$('rs').textContent=w?`Chegou com ${b.time.toFixed(1).replace('.',',')} s de sobra.`:`Faltaram ${Math.max(1,Math.round(LEN-b.s))} m para a roda-gigante.`;
 $('rl').innerHTML=[['Pontos',sc.toLocaleString('pt-BR')],['Recorde',(rec?sc:old).toLocaleString('pt-BR')],['Velocidade máxima',Math.round(b.max*3.6)+' km/h'],['Maior voo',b.jump.toFixed(1).replace('.',',')+' s'],['Raspadas',b.near],['Batidas',b.hits]].map(([a,c])=>`<div><dt>${a}</dt><dd>${c}</dd></div>`).join('')}
let goT=0;function start(){snd.start();reset();show('go');goT=3.2;$('cd').textContent='3'}
// ---------- laço ----------
const lp=new Float32Array(16),lc=new Float32Array(12);
function update(dt){t+=dt;
 if(st==='go'){const o=Math.ceil(goT);goT-=dt;const n=Math.ceil(goT);if(n!==o||goT<=0){if(goT<=.05){show('play');b.v=5;snd.beep(880);pop('Acelera!',0);$('pop').className='on'}else{$('cd').textContent=n;snd.beep(440)}}}
 const sub=Math.max(1,Math.ceil(dt/.0125));for(let i=0;i<sub;i++){if(st==='play'||st==='go'||st==='end')physics(dt/sub)}
 if(st==='end')b.end+=dt;b.hit=Math.max(0,b.hit-dt*1.8);b.shake=Math.max(0,b.shake-dt*2.2);
 const pose_=pose();near4=W.fires.filter(f=>f[0]>b.s-9&&f[0]<b.s+130).slice(0,3);
 near4.forEach((f,i)=>{const p=wp(f[0],f[1],1.7),k=1+.22*Math.sin(t*13+f[0])+.13*Math.sin(t*29);lp.set([...p,13],i*4);lc.set([20*k,7.5*k,1.8*k],i*3)});for(let i=near4.length;i<3;i++)lp.set([0,-99,0,1],i*4);
 if(b.nit>.1){lp.set([...at(0,.9,1.6),7],12);lc.set([5*b.nit,2.4*b.nit,.8*b.nit],9)}else{lp.set([...at(0,1.2,-4.2),10],12);lc.set([9,6.6,3.8],9)}
 weather(dt);stepParts(dt);doTrail();camera(dt);fill();hud(dt);snd.tick();return pose_}
// ---------- clima: raios, redemoinhos, calor, sol na lente ----------
const bolt={a:0,p:[0,0,0],s:1,t:5,n:0},haze=new Float32Array(20);let flash=0,dirt=0;
function weather(dt){bolt.t-=dt;if(bolt.t<=0){const far=Math.random();bolt.t=rnd(3.5,8);bolt.s=Math.random()*9;bolt.n=3;const back=st!=='play'&&st!=='go';bolt.p=[cx(b.s)+(back?rnd(-260,60):rnd(130,430)),0,-b.s+(back?rnd(300,520):-rnd(260,620))];bolt.a=1;flash=calm?.12:.55*(1-far*.5);snd.thunder(.5+far*1.6,1-far*.5)}
 if(bolt.a>0){bolt.a=Math.max(0,bolt.a-dt*3.4);if(!calm&&bolt.n>0&&bolt.a<.45&&Math.random()<.25){bolt.a=.85;flash=Math.max(flash,.35);bolt.n--}}flash=Math.max(0,flash-dt*2.6);
 dirt=Math.max(0,dirt-dt*.10);
 if(st==='play'){ember-=dt;if(ember<0){ember=.05;emit([cx(b.s+30)+rnd(-24,20),terr(0,b.s)+rnd(.3,7),-b.s-rnd(6,38)],[rnd(6,13),rnd(-.4,1.3),rnd(1,5)],rnd(.8,1.8),.035,.012,Math.random()<.5?[7,2.2,.4]:[.10,.07,.05],Math.random()<.5?.9:.8,Math.random()<.5?2:0,.1)}}}
let ember=0;
const devils=()=>[[430,58,30],[900,-24,15],[1290,70,36],[1700,46,26]].filter(q=>q[0]>b.s-20&&q[0]<b.s+420).map(([s,o,H])=>{const k=o+Math.sin(t*.35+s)*7,z=s+Math.sin(t*.22+s)*14;return[cx(z)+k,Math.max(0,terr(k,z)),-z,H]});
function screenFx(){const VP=M.mul(M.persp(cam.fov,innerWidth/innerHeight,.3,1500),M.look(cam.pos,cam.at,cam.up));const pj=p=>{const w=VP[3]*p[0]+VP[7]*p[1]+VP[11]*p[2]+VP[15];return[(VP[0]*p[0]+VP[4]*p[1]+VP[8]*p[2]+VP[12])/w*.5+.5,(VP[1]*p[0]+VP[5]*p[1]+VP[9]*p[2]+VP[13])/w*.5+.5,w]};
 haze.fill(0);near4.forEach((f,i)=>{const q=pj(wp(f[0],f[1],2.3));if(q[2]>1)haze.set([q[0],q[1],Math.min(.5,1.5/q[2]),q[2]-.5],i*4)});const e=pj(at(0,.9,1.5));if(e[2]>.5&&b.v>3)haze.set([e[0],e[1],Math.min(.4,(.7+b.nit*.9)/e[2]),e[2]-1.2],12);
 const s=pj(V.add(cam.pos,V.mul(SUN,900)));const on=s[2]>0&&Math.abs(s[0]-.5)<.62&&Math.abs(s[1]-.5)<.62;
 // sol encoberto por prédio? teste de raio contra as caixas das torres
 let oc=0;if(on)for(const g of W.G.tw.concat(W.G.twc)){const i0=g.find(b.s-10),i1=g.find(b.s+320);for(let i=i0;i<i1&&!oc;i++){const d=g.L[i].d,k=(d[0]-cam.pos[0])/SUN[0];if(k>0){const z=cam.pos[2]+SUN[2]*k,y=cam.pos[1]+SUN[1]*k;if(Math.abs(z-d[2])<11*d[4]&&y<115*d[5])oc=1}}if(oc)break}
 sunV+=((on&&!oc?1:0)-sunV)*.12;return[s[0],s[1],sunV]}
let sunV=0;
let plane=1;const blinkV=()=>{const q=t%3.7;return q<.16?Math.sin(q/.16*Math.PI):.40};
function draw(bike,dt){const sunS=screenFx();const y=terr(b.o,b.s);plane+=(y-plane)*Math.min(1,dt*8);const m=Math.min(1,(1/60)/Math.max(dt,.004));
 R.render(cam,{world:W,bike,s:b.s,pos:[cx(b.s)+b.o,b.y,-b.s],t,lp,lc,spr,trail:tr,plane,sun:sunS,flash,dirt,haze,bolt,devils:devils(),storm:0,dust:(st==='end'&&!b.win?Math.min(3.2,b.end*.9):0)+1.05+.22*Math.sin(t*.37)+.18*Math.sin(t*.9+b.s*.01)+clamp(b.s/LEN,0,1)*.3,wind:WIND,vel:[b.vh,0,-b.v],close:window.__perto||st==='menu'||st==='go'||(st==='end'&&!calm)||st==='end',blink:blinkV(),gaze:[.10*Math.sin(Math.floor(t*.8)*2.4),.05*Math.sin(Math.floor(t*.6)*3.1)-.02,-1],back:window.__tras||st==='menu'||st==='end'?150:0,hit:b.hit,nit:b.nit,mb:calm?0:.85*m,dof:cam.dof},t)}
// qualidade adaptativa
let acc=0,cnt=0,cap=1,cool=0;
const maxPx=()=>quality==='leve'?6e5:quality==='ultra'?2.6e6:1.5e6;
function fit(){const d=Math.min(devicePixelRatio||1,3),w=innerWidth*d,h=innerHeight*d,k=Math.min(1,Math.sqrt(maxPx()*R.scale/(w*h)));const a=Math.max(2,Math.round(w*k/2)*2),c=Math.max(2,Math.round(h*k/2)*2);if(a!==R.w||c!==R.h)R.resize(a,c)}
function adapt(ms){if(quality==='ultra'||ms>250)return;acc+=ms;cnt++;if(cnt<40)return;const m=acc/cnt;acc=cnt=0;if(cool>0){cool--;return}
 if(m>25){cap=R.scale*.97;if(R.scale<=.5)R.lite=true;R.scale=Math.max(.34,R.scale*(m>40?.62:.8));fit();cool=1}else if(m<17.6&&R.scale<cap*.9){R.scale=Math.min(cap*.9,R.scale*1.12);fit();cool=3}}
function loop(n){if(window.__hold)return;requestAnimationFrame(loop);const ms=n-last;last=n;if(st==='pause'||document.hidden)return;const dt=clamp(ms/1000,.001,.05);draw(update(dt),dt);adapt(ms)}
// ---------- controles ----------
function controls(){const pad=$('pad');let id=null,x0=0;
 const mv=e=>{inp.steer=clamp((e.clientX-x0)/58,-1,1);$('knob').style.transform=`translate(${inp.steer*44}px,0)`};
 pad.addEventListener('pointerdown',e=>{id=e.pointerId;x0=e.clientX;const r=pad.getBoundingClientRect();$('stick').style.left=clamp(e.clientX-r.left,72,r.width-72)+'px';$('stick').style.top=clamp(e.clientY-r.top,40,r.height-40)+'px';$('stick').classList.add('on');try{pad.setPointerCapture(id)}catch{}mv(e);e.preventDefault()});
 pad.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e)});const up=e=>{if(e.pointerId===id){id=null;inp.steer=0;$('knob').style.transform='';$('stick').classList.remove('on')}};pad.addEventListener('pointerup',up);pad.addEventListener('pointercancel',up);
 for(const[i,k]of[['nitro','nitro'],['brake','brake']]){const e=$(i);e.addEventListener('pointerdown',v=>{inp[k]=true;e.classList.add('on');try{e.setPointerCapture(v.pointerId)}catch{}v.preventDefault()});for(const n of['pointerup','pointercancel','lostpointercapture'])e.addEventListener(n,()=>{inp[k]=false;e.classList.remove('on')})}
 const K={ArrowLeft:'l',a:'l',A:'l',ArrowRight:'r',d:'r',D:'r',ArrowDown:'brake',s:'brake',S:'brake',' ':'nitro',ArrowUp:'nitro',w:'nitro',Shift:'nitro'};
 addEventListener('keydown',e=>{if(e.target.tagName==='BUTTON'&&(e.key===' '||e.key==='Enter')&&st!=='play')return;const k=K[e.key];if(k&&(st==='play'||st==='go')){inp[k]=k.length>1?true:1;e.preventDefault()}if(e.key==='Escape'||e.key==='p')pause();if(e.key==='Enter'&&(st==='menu'||st==='end'))start()});
 addEventListener('keyup',e=>{const k=K[e.key];if(k)inp[k]=k.length>1?false:0});
 addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(e.target.closest('#hud'))e.preventDefault()},{passive:false});
 $('play').onclick=()=>{fs();start()};$('again').onclick=start;$('menuB').onclick=()=>{reset();show('menu')};$('resume').onclick=pause;$('quit').onclick=()=>{reset();show('menu')};$('pauseB').onclick=pause;
 $('snd').onclick=()=>{mute=!mute;store.set('m',mute);lab();snd.start();if(snd.m)snd.m.gain.value=mute?0:.55};
 document.querySelectorAll('[data-q]').forEach(e=>e.onclick=()=>{quality=e.dataset.q;store.set('q',quality);R.scale=1;R.lite=quality==='leve';cap=1;fit();lab()});
 addEventListener('resize',fit);document.addEventListener('visibilitychange',()=>{if(document.hidden){if(st==='play')pause();snd.ctx?.suspend?.()}else snd.ctx?.resume?.()});lab()}
function lab(){$('snd').textContent=mute?'Som: desligado':'Som: ligado';document.querySelectorAll('[data-q]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.q===quality))}
function fs(){try{const p=document.documentElement.requestFullscreen?.();p?.catch?.(()=>{})}catch{}}
function pause(){if(st==='play'){show('pause');snd.tick()}else if(st==='pause'){last=performance.now();show('play')}}
async function boot(){const fail=m=>{$('msg').textContent=m;document.body.dataset.s='erro'};
 try{const cv=$('c');if(!initGL(cv))return fail('Este navegador não tem WebGL2. Abra no Chrome ou no Safari atualizado.');
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();st='erro';fail('O celular liberou a memória de vídeo. Recarregue a página e escolha a qualidade Leve.')});
  R=new Renderer(quality!=='leve');await new Promise(r=>setTimeout(r,30));await R.finish(k=>$('lb').style.transform=`scaleX(${k*.85})`);W=build(R.pil.povo);$('lb').style.transform='scaleX(1)';
  R.lite=quality==='leve';if(quality==='auto'&&matchMedia('(pointer:coarse)').matches)R.scale=.75;reset();fit();controls();show('menu');last=performance.now();window.__g={b,W,R,inp,update,draw,start,cam,get st(){return st},show,cx,lp,lc,solo:(o,s)=>terr(o,s)+rampAt(o,s),fx(){bolt.t=0}};requestAnimationFrame(loop)
 }catch(e){console.error(e);fail('Não consegui iniciar o jogo neste aparelho. Detalhe: '+String(e.message||e).slice(0,160))}}
boot();
