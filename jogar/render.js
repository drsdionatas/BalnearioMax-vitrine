// Pipeline: sombra → reflexo planar → cena HDR → água (refração) → partículas → AO+volumétrica → DoF+motion blur → bloom → cor → FXAA
import{gl,M,V,clamp,prog,link,ready,use,set,tex,target,free,bind,full,HF}from'./gl.js';
import*as S from'./shaders.js';
import{piloto}from'./piloto.js';
import{textures,gridVAO,Geo,steps,cx,dcx,terr,LEN}from'./world.js';
export const SUN=V.norm([-.52,.40,-.75]),SUNC=[5.6,3.75,2.25];
const NEAR=.3,FAR=1500;
export class Renderer{
 constructor(ultra){this.ultra=ultra;this.scale=1;this.lite=false;this.frame=0;this.P={};
  const def=ultra?'#define TAPS 10\n#define AOS 9\n#define VLS 14\n#define GT 12\n#define CTS 9\n#define GIR 5\n':'#define TAPS 5\n#define AOS 6\n#define VLS 8\n#define GT 8\n#define CTS 5\n#define GIR 3\n';
  const C=S.COMMON,m=(n,v,f,d='')=>this.P[n]=prog(n,v,f,def+d);
  m('obj',S.OBJ_V,C+S.OBJ_F);m('objR',S.OBJ_V,C+S.OBJ_F,'#define CHEAP\n');m('sh',S.OBJ_V,S.SH_F);
  m('sand',C+S.SAND_V,C+S.SAND_F);m('sea',C+S.SEA_V,C+S.SEA_F);m('hdri',S.FS_V,S.HDRI_F);m('sky',S.FS_V,C+S.SKY_F);
  m('spr',S.SPR_V,C+S.SPR_F,'#define CHEAP\n');m('wind',C+S.WIND_V,C+S.WIND_F);m('trail',S.TRAIL_V,C+S.TRAIL_F);
  m('aov',S.FS_V,C+S.AOV_F);m('gi',S.FS_V,C+S.GI_F);m('blur4',S.FS_V,S.BLUR4_F);m('dev',C+S.DEV_V,C+S.DEV_F);m('bolt',S.BOLT_V,S.BOLT_F);m('blur',S.FS_V,S.BLUR_F);m('comb',S.FS_V,S.COMB_F);m('gath',S.FS_V,S.GATH_F);m('down',S.FS_V,S.DOWN_F);m('up',S.FS_V,S.UP_F);m('fin',S.FS_V,S.FIN_F);m('fx',S.FS_V,S.FXAA_F);
  Object.values(this.P).forEach(link)}
 async finish(tick){const L=Object.values(this.P);for(let i=0;i<L.length;i++){ready(L[i]);tick((i+1)/L.length);await new Promise(r=>setTimeout(r))}
  this.tx=textures();this.pil=await piloto(Geo);
  // HDRI
  this.hd=target(1024,512,{mip:true,wrap:'s'});bind(this.hd);gl.disable(gl.DEPTH_TEST);use(this.P.hdri,{uNoise:this.tx.noise,uSun:SUN});full();gl.bindTexture(gl.TEXTURE_2D,this.hd.t);gl.generateMipmap(gl.TEXTURE_2D);
  const n=this.ultra?2048:1024;this.sm=target(n,n,{color:null,depth:true,cmp:true});
  const xs=[...steps(-90,-34,()=>8),-33,-32,...steps(-31,24,()=>.8),...steps(26,150,x=>4+(x-26)*.12)],zs=steps(-26,900,z=>z<46?.8:.8+(z-46)*.075);
  this.sand=gridVAO(xs,zs);this.sea=gridVAO([...steps(8,60,()=>1.1),...steps(62,900,x=>2+(x-62)*.14)],steps(-30,1000,z=>z<60?1.3:1.3+(z-60)*.09));
  this.quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  this.sv=gl.createVertexArray();gl.bindVertexArray(this.sv);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);this.sb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.sb);gl.bufferData(gl.ARRAY_BUFFER,48*700,gl.DYNAMIC_DRAW);
  for(let k=0;k<3;k++){gl.enableVertexAttribArray(4+k);gl.vertexAttribPointer(4+k,4,gl.FLOAT,false,48,k*16);gl.vertexAttribDivisor(4+k,1)}
  this.wv=gl.createVertexArray();gl.bindVertexArray(this.wv);gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  this.tv=gl.createVertexArray();gl.bindVertexArray(this.tv);this.tb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.tb);gl.bufferData(gl.ARRAY_BUFFER,16*6*600,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0)}
 resize(w,h){this.dv??=gl.createVertexArray();this.w=w;this.h=h;for(const k of['A','B','R','C1','C2','G','L','I1','I2'])free(this[k]);(this.bl||[]).forEach(free);gl.canvas.width=w;gl.canvas.height=h;
  this.A=target(w,h,{depth:true});this.B=target(w/2,h/2);const k=this.ultra?.5:.36;this.R=target(w*k,h*k,{depth:true});
  this.C1=target(w/2,h/2);this.C2=target(w/2,h/2);this.G=target(w,h);this.I1=target(w/3,h/3);this.I2=target(w/3,h/3);this.L=target(w,h,{color:'byte'});
  this.bl=[];let a=w,b=h;for(let i=0;i<6;i++){a/=2;b/=2;this.bl.push(target(a,b))}this.pv=null}
 // cam:{pos,at,fov,up}  scene:{bike, world, sprites, trail, ...}
 render(cam,sc,t){const P=this.P,{G}=sc.world,w=this.w,h=this.h,asp=w/h;this.frame++;
  const view=M.look(cam.pos,cam.at,cam.up),proj=M.persp(cam.fov,asp,NEAR,FAR),VP=M.mul(proj,view),IV=M.inv(VP),s=sc.s;
  const bp=sc.pos;
  // sombra
  const hd=[dcx(s),0,-1],ct=V.add(cam.pos,V.mul(V.norm([cam.at[0]-cam.pos[0],0,cam.at[2]-cam.pos[2]]),30));ct[1]=1;const half=44,sn=this.sm.w;
  const LV=M.look(SUN,[0,0,0]),c0=M.pt(LV,ct),tx=half*2/sn;const LP=M.ortho(half,half,-420,300),SVP=M.all(LP,M.T(-Math.round(c0[0]/tx)*tx,-Math.round(c0[1]/tx)*tx,-c0[2]),LV);
  const com={uNoise:this.tx.noise,uNrm:this.tx.nrm,uSky:this.hd.t,uSh:this.sm.d,uSVP:SVP,uCam:cam.pos,uSun:SUN,uSunC:SUNC,uT:t,uDust:sc.dust,uBk:bp,uM:M.id(),uLp:sc.lp,uLc:sc.lc,uRes:[w,h],uS0:Math.floor(-cam.pos[2]),uGlow:sc.glow||0,uRig:0,uSt:sc.bike.steer,uBlink:sc.blink,uBreath:Math.sin(t*1.9),uGz:sc.gaze,uFc:this.pil.tex[0],uFn:this.pil.tex[1],uFm:this.pil.tex[2],uAc:this.pil.tex[3],uAn:this.pil.tex[4],uWc:this.pil.tex[5],uWn:this.pil.tex[6]};
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);
  bind(this.sm);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);use(P.sh,{...com,uVP:SVP});
  const cs=-cam.pos[2];this.world(P.sh,G,sc,cs,'s');gl.disable(gl.POLYGON_OFFSET_FILL);
  // reflexo planar
  const Y=sc.plane;if(!this.lite||this.frame%2){const RM=M.id();RM[5]=-1;RM[13]=2*Y;const RV=M.mul(VP,RM),rc=[cam.pos[0],2*Y-cam.pos[1],cam.pos[2]];
   bind(this.R);gl.clearColor(0,0,0,1);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);use(P.objR,{...com,uVP:RV,uCam:rc,uClip:Y-.04,uMask:1});this.world(P.objR,G,sc,cs,'r');use(P.sky,{...com,uIV:M.inv(RV),uCam:rc});full()}
  // cena
  bind(this.A);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
  use(P.obj,{...com,uVP:VP,uClip:-99,uMask:0});this.bike(P.obj,G,sc);set(P.obj,{uMask:1});this.world(P.obj,G,sc,cs,'m');
  use(P.sand,{...com,uVP:VP,uRef:this.R.t});gl.bindVertexArray(this.sand.vao);gl.drawElements(gl.TRIANGLES,this.sand.n,gl.UNSIGNED_INT,0);
  use(P.sky,{...com,uIV:IV});full();
  if(sc.trail.n>5){gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.depthMask(false);use(P.trail,{...com,uVP:VP});gl.bindVertexArray(this.tv);gl.bindBuffer(gl.ARRAY_BUFFER,this.tb);gl.bufferSubData(gl.ARRAY_BUFFER,0,sc.trail.v,0,sc.trail.n*4);gl.drawArrays(gl.TRIANGLES,0,sc.trail.n);gl.disable(gl.BLEND);gl.depthMask(true)}
  // cópia para refração, depois o mar
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.A.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,this.B.f);gl.blitFramebuffer(0,0,w,h,0,0,this.B.w,this.B.h,gl.COLOR_BUFFER_BIT,gl.LINEAR);bind(this.A);
  use(P.sea,{...com,uVP:VP,uRef:this.R.t,uScn:this.B.t});gl.bindVertexArray(this.sea.vao);gl.drawElements(gl.TRIANGLES,this.sea.n,gl.UNSIGNED_INT,0);
  // redemoinhos de areia e raios
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.depthMask(false);gl.bindVertexArray(this.dv);
  for(const q of sc.devils){use(P.dev,{...com,uVP:VP,uP:q});gl.drawArrays(gl.TRIANGLES,0,48*24*6)}
  if(sc.bolt.a>.01){use(P.bolt,{uVP:VP,uP:sc.bolt.p,uSe:sc.bolt.s,uA:sc.bolt.a,uR:[view[0],view[4],view[8]]});gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,52,4)}
  // partículas
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.depthMask(false);
  const R=[view[0],view[4],view[8]],U=[view[1],view[5],view[9]];use(P.spr,{...com,uVP:VP,uR:R,uU:U});gl.bindVertexArray(this.sv);gl.bindBuffer(gl.ARRAY_BUFFER,this.sb);gl.bufferSubData(gl.ARRAY_BUFFER,0,sc.spr.v,0,sc.spr.n*12);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,sc.spr.n);
  use(P.wind,{...com,uVP:VP,uWv:sc.wind,uVel:sc.vel});gl.bindVertexArray(this.wv);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.ultra?900:500);
  gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
  // pós
  const hf=this.C1;bind(hf);use(P.aov,{...com,uD:this.A.d,uIV:IV,uIP:M.inv(proj),uPx:[1/hf.w,1/hf.h],uPj:proj[5]*.5,uPrj:proj,uSv:M.dir(view,SUN)});full();
  bind(this.C2);use(P.blur,{uA:this.C1.t,uDir:[1/hf.w,0]});full();bind(this.C1);use(P.blur,{uA:this.C2.t,uDir:[0,1/hf.h]});full();
  const gi=this.ultra&&!this.lite;if(gi){bind(this.I1);use(P.gi,{...com,uC:this.B.t,uD:this.A.d,uIP:M.inv(proj),uPrj:proj,uPx:[1/w,1/h],uFr:this.frame%8});full();
   for(const[a,b,d]of[[this.I1,this.I2,[1/this.I1.w,0]],[this.I2,this.I1,[0,1/this.I1.h]]]){bind(b);use(P.blur4,{uA:a.t,uDir:d});full()}}
  bind(this.G);use(P.comb,{uC:this.A.t,uA:this.C1.t,uGi:this.I1.t,uGk:gi?1:0,uSunC:SUNC,uFl:sc.flash});full();
  // reaproveita A como saída não é possível (profundidade é lida), então o gather vai para o alvo F
  this.F&&this.F.w===w&&this.F.h===h||(free(this.F),this.F=target(w,h));
  bind(this.F);use(P.gath,{uC:this.G.t,uD:this.A.d,uIV:IV,uPV:this.pv||VP,uPx:[1/w,1/h],uMB:this.pv?sc.mb:0,uFoc:cam.foc,uDof:(this.lite?0:1)*sc.dof*h/900,uNF:FAR,uT:t,uNoise:this.tx.noise,uHz:sc.haze,uAsp:asp});full();this.pv=VP;
  let src=this.F;this.bl.forEach((b,i)=>{bind(b);use(P.down,{uC:src.t,uPx:[1/src.w,1/src.h],uTh:i?0:1.25});full();src=b});
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=this.bl.length-1;i>0;i--){const a=this.bl[i],b=this.bl[i-1];bind(b);use(P.up,{uC:a.t,uPx:[1/a.w,1/a.h]});full()}gl.disable(gl.BLEND);
  bind(this.L);use(P.fin,{uC:this.F.t,uB:this.bl[0].t,uNoise:this.tx.noise,uT:t,uHit:sc.hit,uNit:sc.nit,uAsp:asp,uSs:sc.sun,uFl:sc.flash,uDirt:sc.dirt});full();
  bind(null);use(P.fx,{uC:this.L.t,uPx:[1/w,1/h]});full()}
 bike(p,G,sc,leve){const b=sc.bike;for(const[g,m]of[[G.chassis,b.body],[G.fork,b.fork],[G.wheel,b.wf],[G.wheel,b.wr],[G.wheel,b.ws]]){set(p,{uM:m});g.one()}
  const q=this.pil,l=sc.close&&!leve?q.alto:q.leve;set(p,{uM:b.rider,uRig:1});for(const g of l.corpo)g.one();set(p,{uRig:0});q.extra.one();set(p,{uM:b.head,uRig:2});l.cabeca.one();l.cabelo.one();if(sc.close&&!leve)q.olhos.one();q.oculos.one();set(p,{uM:M.id(),uRig:0})}
 // window.__tri soma triângulos por quadro quando ligado nos testes
 world(p,G,sc,c,pass){const sh=pass==='s',rf=pass==='r';if(sh||rf)this.bike(p,G,sc,1);
  const k0=sc.back||0,near=sh?[c-16-Math.min(k0,40),c+95]:rf?[c-4-k0,c+170]:[c-8-k0,c+330];const[a,b]=near;
  for(const k of['tyres','barrier','drum','ramp','car','umbrella'])G[k].range(a,Math.min(b,c+260));
  if(!rf&&!sh)for(const k of['rubble','weed','shell'])G[k].range(Math.max(a,c-60),c+(this.lite?32:55));G.skull.range(a,Math.min(b,c+200));if(!sh)G.bird.range(c-10,c+300);
  G.palmeira.range(sh?a-10:Math.max(a,c-60),c+(rf?30:sh?40:this.lite?30:60));if(!rf)G.palm.range(c+(sh?40:this.lite?30:60),sh?c+150:b);if(!rf){G.capim.range(Math.max(a,c-40),c+(sh?26:this.lite?38:68));G.rocha.range(Math.max(a,c-60),c+(sh?80:170))}
  for(const k of['container','bus','lamp','arch'])G[k].range(sh?a-10:a,sh?c+150:b);
  if(!rf){G.fence.range(a,Math.min(b,c+200));G.stand.range(a-6,Math.min(b,c+230))}
  const pr=sh?46:rf?34:this.lite?70:95;const nr=rf?0:sh?16:this.lite?16:30,a1=Math.max(a,c-70)+(sh?6:3);if(nr)G.gente.forEach(g=>g.range(a1,c+nr));G.pp.forEach(g=>g.range(nr?c+nr:a1,c+pr));
  if(sh)G.twcL.forEach(g=>g.range(c-60,c+330));else{const pt=rf?-1e4:this.lite?70:k0?60:150,p0=c-25-k0*2.4,pb=rf?-1e4:c-(k0?120:25);if(!rf)for(const g of[...G.tw,...G.twc])g.range(Math.max(p0,pb),c+pt);for(const g of[...G.twL,...G.twcL]){if(!rf&&p0<pb)g.range(p0,pb);g.range(rf?p0:c+pt,c+(rf?300:700))}G.ship.range(c-40-k0,c+600)}
  const ids=(g,m)=>{set(p,{uM:m});g.one()};
  for(const q of sc.world.cans)if(!q.got&&q.s>c-5&&q.s<c+(sh?70:180))ids(G.can,M.all(M.T(cx(q.s)+q.o,terr(q.o,q.s)+.85+.12*Math.sin(sc.t*3+q.s),-q.s),M.RY(sc.t*2+q.s),M.S(1.35,1.35,1.35)));
  if(!sh){const ws=LEN+150,W=M.T(cx(ws)-6,34,-ws);ids(G.wheelbase,M.mul(M.T(cx(ws)-6,1,-ws),M.S(1,.93,1)));ids(G.bigwheel,M.mul(W,M.RZ(sc.t*.045)));const hs=LEN+560;ids(G.hill,M.T(cx(hs)+60,-4,-hs));ids(G.hill,M.all(M.T(150,-4,760),M.S(1.1,.9,1)))}
  set(p,{uM:M.id()})}
}
