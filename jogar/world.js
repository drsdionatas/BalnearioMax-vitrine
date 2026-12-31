// Mundo: relevo, texturas procedurais, instâncias, obstáculos
import{gl,M,V,clamp,mix,sst,rng,tex}from'./gl.js';
import*as D from'./models.js';
export const LEN=1900;
export const cx=s=>34*Math.sin(s*.0021)+9*Math.sin(s*.0083+1);
export const dcx=s=>34*.0021*Math.cos(s*.0021)+9*.0083*Math.cos(s*.0083+1);
export const pool=(o,s)=>sst(.62,.8,Math.sin(s*.043+2)*Math.sin(o*.21+s*.013+.6))*sst(-9,-4,o)*(1-sst(12,16,o));
export const terr=(o,s)=>{const b=Math.min(1.1-.05*o,2.6),m=sst(-28,-18,o)*(1-sst(8,20,o)),d=.36*Math.sin(s*.17+o*.11)*Math.sin(s*.061+o*.05)+.13*Math.sin(s*.31-o*.21),q=(o+25)/4;
 return b+d*m*(1-pool(o,s))+(.75+.4*Math.sin(s*.05))*Math.exp(-q*q)*(1+.38*Math.sin(s*.31+o*.55)*Math.sin(s*.117-o*.3))};

// ---- texturas ----
function value(n,cells,r){const g=new Float32Array(cells*cells).map(()=>r()),o=new Float32Array(n*n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*cells,v=y/n*cells,i=u|0,j=v|0,f=u-i,k=v-j,a=f*f*(3-2*f),b=k*k*(3-2*k),I=(i+1)%cells,J=(j+1)%cells;
  o[y*n+x]=mix(mix(g[j*cells+i],g[j*cells+I],a),mix(g[J*cells+i],g[J*cells+I],a),b)}return o}
function fbm(n,c,oct,seed){const r=rng(seed),o=new Float32Array(n*n);let k=.5,t=0;for(let q=0;q<oct&&c<=n/2;q++,c*=2,k*=.55){const v=value(n,c,r);for(let i=0;i<o.length;i++)o[i]+=v[i]*k;t+=k}
 let a=1e9,b=-1e9;for(let i=0;i<o.length;i++){o[i]/=t;a=Math.min(a,o[i]);b=Math.max(b,o[i])}for(let i=0;i<o.length;i++)o[i]=(o[i]-a)/(b-a);return o}
export function textures(){
 const n=256,A=fbm(n,4,6,1),B=fbm(n,12,5,2),C=fbm(n,6,5,3),E=fbm(n,3,6,4),d=new Uint8Array(n*n*4);
 for(let i=0;i<n*n;i++){d[i*4]=A[i]*255;d[i*4+1]=B[i]*255;d[i*4+2]=(1-Math.abs(C[i]*2-1))**2*255;d[i*4+3]=E[i]*255}
 const noise=tex(n,n,{data:d,fmt:'byte',wrap:true,mip:true});
 const m=512,W=fbm(m,3,4,5),W2=fbm(m,5,3,6),G=fbm(m,24,4,7),H=new Float32Array(m*m);
 for(let y=0;y<m;y++)for(let x=0;x<m;x++){const i=y*m+x,p=(x/m*9+W[i]*2.2+Math.sin(y/m*6.2832)*.25)%1,k=p<.68?sst(0,.68,p):1-sst(.68,1,p);H[i]=k*(.45+.55*W2[i])}
 const nd=new Uint8Array(m*m*4),nx=(h,x,y,k)=>{const f=(a,b)=>h[((b+m)%m)*m+(a+m)%m];return[(f(x-1,y)-f(x+1,y))*k,(f(x,y-1)-f(x,y+1))*k]};
 for(let y=0;y<m;y++)for(let x=0;x<m;x++){const a=nx(H,x,y,4.5),b=nx(G,x,y,4),i=(y*m+x)*4;for(let q=0;q<2;q++){nd[i+q]=clamp(a[q]*.5+.5,0,1)*255;nd[i+2+q]=clamp(b[q]*.5+.5,0,1)*255}}
 const nrm=tex(m,m,{data:nd,fmt:'byte',wrap:true,mip:true});
 const ax=gl.getExtension('EXT_texture_filter_anisotropic');if(ax)gl.texParameterf(gl.TEXTURE_2D,ax.TEXTURE_MAX_ANISOTROPY_EXT,4);
 return{noise,nrm}}

// ---- malhas na GPU ----
export class Geo{
 constructor(mesh){this.n=mesh.i.length;this.vao=gl.createVertexArray();gl.bindVertexArray(this.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.v),gl.STATIC_DRAW);
  [[3,0],[3,12],[3,24],[4,36]].forEach(([c,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,c,gl.FLOAT,false,52,o)});
  const big=mesh.v.length/13>65535;this.big=big;this.t=big?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,big?new Uint32Array(mesh.i):new Uint16Array(mesh.i),gl.STATIC_DRAW);
  this.L=[]}
 add(s,o,{rot=0,sc=[1,1,1],col=[1,1,1],seed=Math.random(),lean=0,y=null,dy=0}={}){if(typeof sc==='number')sc=[sc,sc,sc];
  this.L.push({s,d:[cx(s)+o,(y??terr(o,s))+dy,-s,-Math.atan(dcx(s))+rot,...sc,seed,...col,lean]});return this}
 seal(){this.L.sort((a,b)=>a.s-b.s);this.S=this.L.map(l=>l.s);this.ib=gl.createBuffer();gl.bindVertexArray(this.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.ib);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(this.L.flatMap(l=>l.d)),gl.STATIC_DRAW);
  for(const i of[4,5,6]){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1)}return this}
 find(x){let a=0,b=this.S.length;while(a<b){const m=a+b>>1;this.S[m]<x?a=m+1:b=m}return a}
 range(s0,s1){const a=this.find(s0),n=this.find(s1)-a;if(n<=0)return;gl.bindVertexArray(this.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.ib);
  for(let k=0;k<3;k++)gl.vertexAttribPointer(4+k,4,gl.FLOAT,false,48,a*48+k*16);gl.drawElementsInstanced(gl.TRIANGLES,this.n,this.t,0,n)}
 one(){gl.bindVertexArray(this.vao);gl.vertexAttrib4f(4,0,0,0,0);gl.vertexAttrib4f(5,1,1,1,.37);gl.vertexAttrib4f(6,1,1,1,0);gl.drawElements(gl.TRIANGLES,this.n,this.t,0)}
}
export function gridVAO(xs,ys){const v=[],ix=[];for(const y of ys)for(const x of xs)v.push(x,y);const w=xs.length;for(let j=0;j<ys.length-1;j++)for(let i=0;i<w-1;i++){const a=j*w+i;ix.push(a,a+1,a+w,a+1,a+w+1,a+w)}
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(ix),gl.STATIC_DRAW);return{vao,n:ix.length}}
export const steps=(a,b,f)=>{const o=[a];let x=a;while(x<b){x+=f(x);o.push(Math.min(x,b))}return o};

// ---- povoamento ----
export function build(povo){
 const r=rng(2031),G={},pick=a=>a[r()*a.length|0],R=(a,b)=>a+(b-a)*r();
 for(const k of['palm','car','bus','container','tyres','barrier','fence','drum','arch','lamp','umbrella','stand','ramp','ship','rubble','weed','shell','bird','skull','palmeira','capim','rocha'])G[k]=new Geo(D[k]());
 G.tw=[0,1,2,3,4,5].map(i=>new Geo(D.tower(i)));G.twc=[0,1,2,3,4,5].map(i=>new Geo(D.tower(i)));G.twL=[0,1,2,3,4,5].map(i=>new Geo(D.tower(i,.42)));G.twcL=[0,1,2,3,4,5].map(i=>new Geo(D.tower(i,.42)));G.pp=[0,1,2].map(i=>new Geo(D.person(i)));G.gente=povo;
 const conc=()=>{const k=R(.62,1.05);return pick([[.62,.53,.43],[.55,.47,.40],[.68,.60,.50],[.50,.38,.28],[.45,.44,.42]]).map(c=>c*k)};
 const T=(row,k,s,o,q)=>(row?G.twc:G.tw)[k].add(s,o,{y:1.5,sc:[q,R(.82,1.18)*(k===2?1.05:1),q],col:conc(),seed:r(),rot:R(-.05,.05),lean:k===3?R(-.05,.09):0});
 // torres gêmeas perto da largada (Barra Sul)
 for(const s of[70,112])G.tw[2].add(s,-66,{y:1.5,sc:[1.12,1.22,1.12],col:[.72,.68,.62],seed:r()});
 // primeira fila: "twc" projeta sombra; "tw" fica nos vãos de luz
 for(let s=-300,i=0;s<LEN+650;i++){if(s>48&&s<136){s+=30;continue}T(i%3===0,pick([0,0,1,1,3,4,0,3,2]),s,R(-68,-60),R(.9,1.12));s+=R(25,40)}
 for(let s=-300;s<LEN+650;s+=R(24,36))T(0,pick([5,0,5,1,5,3]),s,R(-112,-94),R(.95,1.25));
 for(let s=-300;s<LEN+650;s+=R(26,42))T(0,5,s,R(-170,-140),R(1,1.5));
 for(let s=-300;s<LEN+650;s+=R(30,60))T(0,5,s,R(-250,-205),R(1.1,1.7));
 for(let s=-60;s<LEN+300;s+=24)G.lamp.add(s,-34,{col:[1,1,1],seed:r()});
 for(let s=-60;s<LEN+300;s+=R(9,17))G.palm.add(s,R(-31.5,-29),{sc:R(.8,1.2),rot:R(-.5,.5),seed:r(),lean:R(.0,.10)});
 for(let s=-50;s<LEN+200;s+=R(22,48)){const k=r();k<.55?G.car.add(s,R(-49,-37),{rot:R(-3,3),col:pick([[.35,.16,.08],[.12,.16,.16],[.42,.36,.27],[.4,.1,.05]]),seed:r()}):k<.72?G.bus.add(s,R(-46,-40),{rot:R(-.6,.6),col:pick([[.5,.35,.12],[.14,.26,.28]]),seed:r()}):G.container.add(s,-39+R(-3,3),{rot:R(-.4,.4),col:pick([[.42,.12,.05],[.10,.22,.24],[.45,.33,.12]]),seed:r()})}
 // cercas, arquibancadas e torcida
 for(let s=-40;s<LEN+60;s+=6)G.fence.add(s,-19.6,{seed:r(),col:[1,1,1],rot:R(-.03,.03)});
 const PC=[[.42,.10,.05],[.50,.33,.15],[.16,.13,.11],[.10,.21,.22],[.58,.50,.38],[.30,.20,.12],[.62,.42,.10]];
 const P=(s,o,y=null)=>{const i=r()<.45?0:r()<.7?1:2;G.pp[i].add(s,o,{y,rot:(o<0?-1.57:1.57)+R(-.5,.5)+.35*(o<0?1:-1),sc:R(.92,1.08),col:pick(PC),seed:r()})};
 for(let s=-20;s<LEN+40;s+=1){const st=(s%190>=60&&s%190<116);if(!st&&r()<.62)P(s+r(),R(-23.6,-20.7));if(!st&&r()<.35)P(s+r(),R(-26.5,-24))}
 for(let s=60;s<LEN;s+=190)for(let k=0;k<5;k++){G.stand.add(s+6+k*11.6,-21.5,{y:1.9,seed:r()});for(let i=0;i<5;i++)for(let j=0;j<8;j++)if(r()<.62)P(s+1+k*11.6+j*1.35+R(-.3,.3),-21.5-i*1.1,2.45+i*.62)}
 for(let s=40;s<LEN+20;s+=R(38,75)){const n=R(5,16)|0;for(let i=0;i<n;i++)P(s+R(-6,6),R(16.6,19.5));for(let i=0;i<4;i++)G.umbrella.add(s+R(-8,8),R(17.5,20),{col:pick(PC).map(c=>c*1.3),seed:r(),lean:R(-.1,.15),rot:R(0,6)})}
 const fires=[];for(let s=30;s<LEN+80;s+=46){const o=(s/46|0)%2?-18.2:15.6;G.drum.add(s,o,{seed:r()});fires.push([s,o])}
 for(const s of[14,...[240,470,700,930,1160,1390,1620],LEN])G.arch.add(s,-1.5,{y:.6,seed:r()});
 // percurso: rampas, obstáculos e combustível
 const ramps=[[300,-5],[560,6],[820,-7],[1080,3],[1330,-6],[1570,6],[1760,-2]].map(([s,o])=>({s,o}));for(const q of ramps)G.ramp.add(q.s,q.o,{seed:.2});
 const obs=[],cans=[];let last=0;
 for(let s=130;s<LEN-50;s+=mix(31,21,s/LEN)*R(.85,1.2)){if(ramps.some(q=>s>q.s-24&&s<q.s+46))continue;
  let o;do o=R(-14.5,12.5);while(Math.abs(o-last)<5);last=o;const k=r();
  const push=(k,rad,opt={})=>{const y=terr(o,s);if(pool(o,s)>.3&&k==='barrier')k='tyres';G[k].add(s,o,{seed:r(),...opt});obs.push({s,o,r:rad,k,y})};
  if(k<.36)push('car',1.75,{rot:R(-1.2,1.2),dy:-.12,col:pick([[.38,.17,.08],[.12,.17,.17],[.45,.38,.28],[.44,.11,.05]])});
  else if(k<.62)push('tyres',1.35,{rot:R(0,6)});
  else if(k<.86)push('barrier',1.5,{rot:1.57+R(-.4,.4),col:[.5,.42,.34]});
  else push('container',2.3,{rot:1.57+R(-.35,.35),dy:-.35,col:pick([[.42,.12,.05],[.10,.22,.24]])});
 }
 for(let s=95;s<LEN-80;s+=R(62,88)){let o,t=0;do o=R(-12,11);while(t++<30&&(obs.some(q=>Math.abs(q.s-s)<12&&Math.abs(q.o-o)<4)));cans.push({s,o,got:0})}
 for(let s=-30;s<LEN+80;s+=R(3,7))G.rubble.add(s,r()<.7?R(-31,-27):R(-18.9,-17.2),{sc:R(.6,1.3),rot:R(0,6),seed:r()});
 for(let s=-30;s<LEN+80;s+=R(1.2,3.2))G.weed.add(s,r()<.75?R(-29,-17.5):R(-16,9),{sc:R(.7,1.5),rot:R(0,6),seed:r()});
 for(let s=-30;s<LEN+80;s+=R(3,6))G.shell.add(s,R(10,16.5),{rot:R(0,6),seed:r()});
 for(let s=20;s<LEN;s+=R(30,60))G.skull.add(s,r()<.5?-18.7:R(16,17.4),{rot:R(-.3,.3)+1.57*0,seed:r(),lean:R(-.12,.12)});
 for(let s=60;s<LEN+300;s+=R(50,110)){const n=R(4,10)|0,o=R(-10,60),y=R(16,38);for(let i=0;i<n;i++)G.bird.add(s+R(-14,14),o+R(-14,14),{y:y+R(-4,4),rot:R(-.6,.6)+1.2,seed:r(),sc:R(.8,1.2)})}
 G.ship.add(640,86,{y:-1.6,rot:.9,lean:.14,sc:1.15});G.ship.add(1480,120,{y:-2,rot:2.4,lean:-.12,sc:1.3});
 for(let s=-60;s<LEN+120;s+=R(.35,.95)){const o=r()<.80?-25+R(-4.5,3.2)*(.6+.6*r()):r()<.6?R(-31.8,-29):R(-18.9,-16.8);G.capim.add(s,o,{sc:R(.65,1.5),rot:R(0,6),seed:r(),col:[R(.8,1.2),R(.8,1.15),R(.7,1.1)],lean:R(-.1,.25)})}
 for(let s=-50;s<LEN+140;s+=R(5,16)){const k=r();G.rocha.add(s,k<.5?R(-29,-24):k<.8?R(18.5,34):R(-19.2,-18),{sc:[R(.35,1.5),R(.35,1.3),R(.35,1.5)].map(q=>q*(k>.8?.4:k>.5?1.5:1)),rot:R(0,6),seed:r(),dy:-.12,col:[R(.8,1.1),R(.8,1.05),R(.75,1)]})}
 G.palmeira.L=G.palm.L;G.twL.forEach((g,i)=>g.L=G.tw[i].L);G.twcL.forEach((g,i)=>g.L=G.twc[i].L);G.gente.forEach((g,i)=>g.L=G.pp[i].L);
 const all=[...G.twL,...G.twcL,...G.gente,G.palmeira,G.capim,G.rocha,G.palm,G.car,G.bus,G.container,G.tyres,G.barrier,G.fence,G.drum,G.arch,G.lamp,G.umbrella,G.stand,G.ramp,G.ship,G.rubble,G.weed,G.shell,G.bird,G.skull,...G.tw,...G.twc,...G.pp];all.forEach(g=>g.seal());
 for(const k of['wheel','fork','chassis','can','bigwheel','wheelbase','hill'])G[k]=new Geo(D[k]());
 return{G,obs,cans,ramps,fires,count:all.reduce((a,g)=>a+g.L.length,0),towers:[...G.tw,...G.twc].reduce((a,g)=>a+g.L.length,0),people:G.pp.reduce((a,g)=>a+g.L.length,0)}}
