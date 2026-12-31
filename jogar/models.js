// Modelos 3D procedurais. Vértice: pos3 normal3 cor3 mat4(rugosidade, metal/amplitude, emissão, tipo)
// tipos: 0 pintura/metal com ferrugem · 1 fachada · 2 pano · 3 gente · 4 borracha · 5 folha · 6 luz
import{M,V,rng}from'./gl.js';
export class Mesh{
 constructor(){this.v=[];this.i=[];this.m=M.id();this.st=[];this.c=[.5,.5,.5];this.k=[.8,0,0,0]}
 mat(c,ro=.8,me=0,em=0,ty=0){this.c=c;this.k=[ro,me,em,ty];return this}
 at(...m){this.st.push(this.m);this.m=M.all(this.m,...m);return this}
 end(){this.m=this.st.pop();return this}
 vert(p,n){p=M.pt(this.m,p);n=V.norm(M.dir(this.m,n));this.v.push(...p,...n,...this.c,...this.k);return this.v.length/13-1}
 quad(a,b,c,d){const n=V.cross(V.sub(b,a),V.sub(d,a)),q=[a,b,c,d].map(p=>this.vert(p,n));this.i.push(q[0],q[1],q[2],q[0],q[2],q[3]);return this}
 tri(a,b,c){const n=V.cross(V.sub(b,a),V.sub(c,a)),q=[a,b,c].map(p=>this.vert(p,n));this.i.push(...q);return this}
 grid(nu,nv,f){const s=this.v.length/13;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const[p,n]=f(i/nu,j/nv);this.vert(p,n)}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=s+j*(nu+1)+i;this.i.push(a,a+1,a+nu+2,a,a+nu+2,a+nu+1)}return this}
 box(w,h,d){w/=2;h/=2;d/=2;const p=(x,y,z)=>[x*w,y*h,z*d];
  return this.quad(p(-1,-1,1),p(1,-1,1),p(1,1,1),p(-1,1,1)).quad(p(1,-1,-1),p(-1,-1,-1),p(-1,1,-1),p(1,1,-1)).quad(p(1,-1,1),p(1,-1,-1),p(1,1,-1),p(1,1,1)).quad(p(-1,-1,-1),p(-1,-1,1),p(-1,1,1),p(-1,1,-1)).quad(p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1)).quad(p(-1,-1,-1),p(1,-1,-1),p(1,-1,1),p(-1,-1,1))}
 rbox(w,h,d,r=.02){const H=[w/2,h/2,d/2];r=Math.min(r,...H);for(let ax=0;ax<3;ax++)for(const s of[-1,1]){const u=(ax+1)%3,q=(ax+2)%3;
   this.grid(5,5,(a,b)=>{const P=[0,0,0];const co=(t,L)=>[-L,-L+r*.3,-L+r,L-r,L-r*.3,L][Math.round(t*5)];P[ax]=s*H[ax];P[u]=co(a,H[u]);P[q]=co(b,H[q]);
    const I=P.map((x,i)=>Math.min(H[i]-r,Math.max(-H[i]+r,x))),n=V.norm(V.sub(P,I));return[V.add(I,V.mul(n,r)),n]})}return this}
 cyl(r0,r1,h,n=12,cap=1){const k=(r0-r1)/h;this.grid(n,1,(u,v)=>{const a=u*6.2832,c=Math.cos(a),s=Math.sin(a),r=r0+(r1-r0)*v;return[[c*r,v*h,s*r],[c,k,s]]});
  if(cap)for(const[y,r,d]of[[0,r0,-1],[h,r1,1]]){if(r<.001)continue;const c=this.vert([0,y,0],[0,d,0]);let q;for(let i=0;i<=n;i++){const a=i/n*6.2832,w=this.vert([Math.cos(a)*r,y,Math.sin(a)*r],[0,d,0]);if(i)this.i.push(c,q,w);q=w}}return this}
 bar(a,b,r,r2=r,n=8){const d=V.sub(b,a),L=Math.hypot(...d),y=V.norm(d),t=Math.abs(y[1])>.95?[1,0,0]:[0,1,0],x=V.norm(V.cross(t,y)),z=V.cross(x,y);
  return this.at(new Float32Array([...x,0,...y,0,...z,0,...a,1])).cyl(r,r2,L,n).end()}
 tube(ps,r,n=8,sub=5){const P=[];for(let i=0;i<ps.length-1;i++)for(let k=0;k<sub;k++){const t=k/sub,g=j=>ps[Math.max(0,Math.min(ps.length-1,j))],a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);
   P.push([0,1,2].map(q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t*t*t)))}P.push(ps.at(-1));
  const R=typeof r==='function'?r:()=>r,m=P.length-1;let up=[.13,.9,.31];
  const fr=P.map((p,i)=>{const t=V.norm(V.sub(P[Math.min(m,i+1)],P[Math.max(0,i-1)]));const x=V.norm(V.cross(up,t)),y=V.cross(t,x);up=y;return[x,y]});
  return this.grid(n,m,(u,v)=>{const i=Math.round(v*m),a=u*6.2832,q=V.add(V.mul(fr[i][0],Math.cos(a)),V.mul(fr[i][1],Math.sin(a)));return[V.add(P[i],V.mul(q,R(v))),q]})}
 sph(a,b,c,nu=14,nv=9,e=1){const pw=x=>Math.sign(x)*Math.pow(Math.abs(x),e);return this.grid(nu,nv,(u,v)=>{const t=u*6.2832,p=v*3.14159,x=pw(Math.cos(t))*pw(Math.sin(p)),y=pw(Math.cos(p)),z=pw(Math.sin(t))*pw(Math.sin(p));
   const q=2/e-1,pn=k=>Math.sign(k)*Math.pow(Math.abs(k)+1e-6,q);return[[x*a,y*b,z*c],[pn(x)/a,pn(y)/b,pn(z)/c]]})}
 torus(R,r,n=28,k=10,sq=1){return this.grid(n,k,(u,v)=>{const a=u*6.2832,b=v*6.2832,c=Math.cos(b),s=Math.sin(b),w=R+r*c;return[[s*r*sq,Math.cos(a)*w,Math.sin(a)*w],[s,Math.cos(a)*c,Math.sin(a)*c]]})}
 lathe(pr,n=20){return this.grid(n,pr.length-1,(u,v)=>{const i=Math.round(v*(pr.length-1)),a=u*6.2832,c=Math.cos(a),s=Math.sin(a),p=pr[i],q=pr[Math.min(pr.length-1,i+1)],o=pr[Math.max(0,i-1)];return[[c*p[0],p[1],s*p[0]],[c*(q[1]-o[1]),-(q[0]-o[0]),s*(q[1]-o[1])]]})}
 cloth(w,h,amp,nu=6,nv=8){const k=this.k;const c=this.c;return this.grid(nu,nv,(u,v)=>{this.k=[.95,amp*v*v,0,2];return[[(u-.5)*w,0,v*h],[0,1,0]]}).mat(c,...k)}
}
const RUST=[.30,.12,.05],DARK=[.035,.032,.03],STEEL=[.42,.38,.34],LEA=[.05,.032,.024],CLO=[.32,.055,.03],BRASS=[.62,.38,.13];

export function wheel(){const m=new Mesh();m.mat([.022,.02,.019],.92,0,0,4).torus(.31,.092,36,10,1.05);
 for(let i=0;i<26;i++){const a=i/26*6.2832;for(const s of[-1,1])m.at(M.RX(a),M.T(s*.043,.395,0),M.RY(s*.5)).box(.075,.034,.045).end()}
 m.mat(STEEL,.35,1).torus(.215,.016,28,6,3).at(M.RZ(1.5708),M.T(0,-.09,0)).cyl(.055,.055,.18,14).end().mat(RUST,.6,.8).at(M.RZ(1.5708),M.T(0,.045,0)).cyl(.12,.12,.012,18).end();
 for(let i=0;i<14;i++){const a=i/14*6.2832,s=i%2?1:-1;m.mat(STEEL,.4,1).bar([s*.06,Math.cos(a)*.05,Math.sin(a)*.05],[0,Math.cos(a+.5*s)*.21,Math.sin(a+.5*s)*.21],.006,.006,5)}return m}
export function fork(){const m=new Mesh(); // origem: eixo de direção; roda em (0,-.55,-.42)
 for(const s of[-1,1]){m.mat(STEEL,.22,1).bar([s*.1,.12,.1],[s*.1,-.3,-.23],.026).mat(DARK,.5,.6).bar([s*.1,-.22,-.17],[s*.1,-.56,-.43],.036);
  m.mat(DARK,.8,0,0,4).tube([[s*.05,.17,.08],[s*.2,.27,.08],[s*.36,.29,.17],[s*.44,.27,.26]],.017,8,4).bar([s*.36,.29,.17],[s*.47,.265,.29],.024);
  m.mat(STEEL,.3,1).bar([s*.36,.28,.13],[s*.5,.24,.18],.006)}
 m.mat(RUST,.5,.7).rbox(.27,.05,.09,.015).mat(DARK,.6,.5).tube([[-.055,.172,.08],[0,.178,.07],[.055,.172,.08]],.018,10,4);m.at(M.T(0,.20,.02),M.RX(.9)).mat(BRASS,.35,.9).cyl(.045,.05,.05,20,0).mat([.55,.5,.42],.25,.0).at(M.T(0,.045,0)).cyl(.043,.043,.004,20).end().mat([.5,.05,.02],.4).at(M.T(.008,.051,-.008),M.RY(.7)).box(.004,.002,.05).end().end();m.at(M.T(0,-.06,-.12),M.RX(-1.5708)).mat(BRASS,.35,.9).lathe([[.02,-.02],[.09,0],[.125,.06],[.135,.14],[.13,.16]],20).mat([1,.8,.5],.2,0,4.2,6).at(M.T(0,.145,0)).cyl(.115,.115,.004,18).end().end();
 m.at(M.T(0,-.54,-.42)).mat([.25,.08,.03],.55,.6).grid(8,12,(u,v)=>{const a=-1.1+v*2.3,x=(u-.5)*.25,r=.445-.35*x*x*4;return[[x,Math.cos(a)*r,Math.sin(a)*r],[x*3,Math.cos(a),Math.sin(a)]]}).end();
 for(let i=0;i<5;i++)m.mat(STEEL,.4,1).at(M.T(-.08+i*.04,.0,-.2),M.RX(-1.1)).cyl(.012,.001,.2,6,0).end();return m}
export function chassis(){const m=new Mesh(); // chão y=0, frente -z, moto em x=0, sidecar à direita
 const tb=(p,r=.021)=>m.tube(p,r,8,4);
 m.mat([.16,.05,.025],.5,.7);for(const s of[-1,1]){tb([[s*.05,.88,-.42],[s*.12,.7,-.36],[s*.16,.34,-.28],[s*.16,.27,.1],[s*.15,.33,.42],[s*.13,.42,.66]]);tb([[s*.05,.92,-.4],[s*.12,.78,0],[s*.14,.72,.36],[s*.15,.62,.72]]);m.bar([s*.14,.7,.42],[s*.15,.4,.66],.02).bar([s*.14,.4,.66],[s*.13,.74,.8],.018)}
 // motor V-twin
 m.mat([.12,.105,.095],.45,.9).at(M.T(0,.38,.02)).rbox(.3,.22,.46,.06).end().at(M.T(0,.36,.05),M.RZ(1.5708),M.T(0,-.21,0)).cyl(.13,.13,.42,20).end();
 for(const a of[-.42,.42]){m.at(M.T(0,.46,.0),M.RX(a));for(let i=0;i<9;i++)m.mat(i%2?[.07,.06,.055]:STEEL,.4,1).at(M.T(0,.03+i*.026,0)).cyl(i%2?.075:.108,i%2?.075:.108,.018,16).end();m.mat(STEEL,.3,1).at(M.T(0,.3,0)).rbox(.17,.075,.19,.03).end().end()}
 // compressor com boca de ar
 m.mat(STEEL,.25,1).at(M.T(-.2,.66,-.02)).rbox(.16,.17,.3,.04).at(M.T(-.06,.02,-.17),M.RX(-1.5708)).lathe([[.06,0],[.075,.06],[.11,.13],[.12,.15]],18).mat(DARK,.9).at(M.T(0,.12,0)).cyl(.1,.1,.01,16).end().end().end();
 // tanque, banco
 m.mat([.33,.06,.025],.32,.55).at(M.T(0,.86,-.13),M.RX(.1)).sph(.17,.145,.32,20,12,.8).mat(BRASS,.3,1).at(M.T(0,.135,-.08)).cyl(.045,.04,.03,14).end().mat([.55,.5,.42],.6,.3).at(M.T(0,.01,0)).sph(.173,.045,.3,20,8,.8).end().end();
 m.mat(LEA,.6).at(M.T(0,.79,.36),M.RX(-.06)).sph(.17,.075,.27,16,8,.7).end().at(M.T(0,.86,.62),M.RX(-.5)).sph(.13,.05,.17,14,8,.7).end();
 // escapamentos
 for(const s of[-1,1])for(let i=0;i<2;i++){const o=i*.085;m.mat([.36,.24,.16],.32,1).tube([[s*.1,.62+o*.3,-.15+i*.3],[s*.25,.56+o,-.1+i*.26],[s*.27,.4+o,.18],[s*.27,.42+o,.6],[s*.29,.56+o*1.5,.98+o]],.034,10,5).mat(DARK,.9).bar([s*.29,.555+o*1.5,.96+o],[s*.292,.565+o*1.5,.985+o],.027)}
 // paralama traseiro, lanterna, bagagem
 m.at(M.T(0,.4,.78)).mat([.25,.08,.03],.55,.6).grid(8,12,(u,v)=>{const a=-.5+v*2.2,x=(u-.5)*.27,r=.47-.35*x*x*4;return[[x,Math.cos(a)*r,Math.sin(a)*r],[x*3,Math.cos(a),Math.sin(a)]]}).end();
 m.mat(DARK,.5,.6).at(M.T(0,.66,1.2)).rbox(.13,.09,.06,.02).end().mat([1,.05,.02],.3,0,7,6).at(M.T(0,.66,1.235)).sph(.05,.034,.015,12,6).end();
 m.mat([.20,.15,.08],.95,0,0,3);m.k[3]=4;m.at(M.T(0,.98,.92),M.RZ(1.5708),M.T(0,-.22,0)).cyl(.095,.095,.44,14).end().mat(LEA,.8,0,0,4);for(const x of[-.12,.12])m.at(M.T(x,.98,.92)).torus(.097,.009,16,5,2).end();
 for(const s of[-1,1]){m.mat(LEA,.75,0,0,4).at(M.T(s*.23,.72,.85)).rbox(.13,.26,.34,.045).end().mat(BRASS,.35,1).at(M.T(s*.3,.71,.85)).rbox(.012,.05,.04,.004).end()}
 // sidecar: casco, bancos, tambor, estepe
 const sx=.98;m.mat([.16,.05,.025],.5,.7);m.bar([.14,.36,-.2],[.72,.36,-.24],.026).bar([.14,.36,.42],[.72,.36,.42],.026).bar([.14,.66,.3],[.72,.46,.2],.02);tb([[.68,.33,-.7],[.68,.32,.7],[.9,.32,.84],[1.26,.32,.7],[1.26,.33,-.55],[.95,.34,-.86],[.68,.33,-.7]],.024);
 const hull=(u,v,k)=>{const z=-1.02+v*1.85,t=Math.sin(Math.min(1,v*1.7)*1.5708)*(v>.82?1-(v-.82)*1.1:1),a=Math.PI*(1+u),w=(.29*Math.pow(t,.75)+.01)*k,h=(.36*Math.pow(t,.6)+.01)*k;return[sx+Math.cos(a)*w,.74+Math.sin(a)*h+(1-t)*.0,z]};
 const nh=(k,s)=>(u,v)=>{const p=hull(u,v,k),a=hull(Math.min(1,u+.02),v,k),b=hull(Math.max(0,u-.02),v,k),c=hull(u,Math.min(1,v+.02),k),d=hull(u,Math.max(0,v-.02),k);return[p,V.mul(V.norm(V.cross(V.sub(c,d),V.sub(a,b))),s)]};
 m.mat([.27,.30,.27],.42,.65).grid(18,20,nh(1,1)).mat(DARK,.9).grid(12,14,nh(.93,-1));
 m.mat([.27,.30,.27],.42,.65).grid(10,8,(u,v)=>{const vv=v*.42,p=hull(0,vv,1),q=hull(1,vv,1),x=p[0]+(q[0]-p[0])*u;return[[x,.74+Math.sin(u*3.1416)*.13*Math.sin(Math.min(1,vv*2.4)*1.57),p[2]],[(u-.5)*1.4,1,-.25]]});
 m.mat(BRASS,.3,1).tube([.44,.55,.7,.85,1].map(v=>hull(0,v,1.01)),.014,6,4).tube([.44,.55,.7,.85,1].map(v=>hull(1,v,1.01)),.014,6,4);
 m.mat([.5,.44,.34],.5,.4).at(M.T(sx,.8,-.62)).sph(.05,.05,.24,10,6).end();
 m.mat([.42,.09,.03],.55,.5).at(M.T(sx-.08,.52,.42)).cyl(.17,.17,.5,20);for(const y of[.12,.36])m.at(M.T(0,y,0),M.RZ(1.5708)).torus(.172,.009,20,5).end();m.end();
 m.mat([.2,.17,.1],.9,0,0,4).at(M.T(sx+.12,.95,.12)).rbox(.24,.2,.3,.06).end().at(M.T(sx-.12,.92,.08)).rbox(.2,.18,.26,.06).end();
 m.mat([.022,.02,.019],.92,0,0,4).at(M.T(sx,.72,.93),M.RY(1.5708)).torus(.24,.085,26,9).mat(STEEL,.4,1).torus(.15,.014,20,6,4).end();
 for(let i=0;i<7;i++)m.mat(STEEL,.35,1).at(M.T(1.24,.62+.02*(i%2),-.5+i*.16),M.RZ(-1.35)).cyl(.016,.001,.17,6,0).end();
 m.at(M.T(1.42,.4,.12)).mat([.25,.08,.03],.55,.6).grid(6,12,(u,v)=>{const a=-1.3+v*2.6,x=(u-.5)*.22,r=.45-.35*x*x*4;return[[x,Math.cos(a)*r,Math.sin(a)*r],[x*3,Math.cos(a),Math.sin(a)]]}).end();
 // mastro com bandeira
 m.mat(STEEL,.4,1).bar([1.2,.5,.7],[1.24,2.35,.82],.014,.008,6).mat([.55,.05,.02],.95,0,0,2).at(M.T(1.24,2.1,.84),M.RZ(1.5708)).cloth(.44,.8,.2,6,10).end();
 m.mat([.10,.09,.08],.6,.9);m.bar([-.32,.3,.12],[.1,.3,.12],.018).mat([.5,.27,.1],.4,1).at(M.T(-.02,.33,.55)).torus(.09,.012,18,5,3).end();return m}
export function person(v){const r=rng(v*77+5),m=new Mesh(),T=[[1,1,1],[.7,.62,.5],[.9,.85,.8]][v%3],SK=[.36,.20,.13],k=(c,ro=.9)=>m.mat(c,ro,0,0,3);
 for(const s of[-1,1]){k([.16,.12,.09]);m.tube([[s*.09,.9,0],[s*.12,.48,-.03],[s*.13,.05,.02]],q=>.085-.035*q,6,1);k(v%2?SK:T);
  const up=v===1&&s<0;m.tube(up?[[s*.2,1.4,0],[s*.36,1.2,-.05],[s*.24,1.05,-.2]]:[[s*.2,1.4,0],[s*.36,1.58,-.03],[s*.33,1.95,-.05]],q=>.06-.022*q,6,2);k(SK);m.at(M.T(...(up?[s*.24,1.05,-.2]:[s*.33,1.99,-.05]))).sph(.045,.055,.04,6,5).end()}
 k(T);m.tube([[0,.82,0],[0,1.05,0],[0,1.3,0],[0,1.46,0]],q=>.15+.05*Math.sin(q*3.1),9,2);k(v===1?SK:[.60,.55,.47]);m.at(M.T(0,1.64,-.01)).sph(.095,.12,.105,9,7).end();
 k([.13,.09,.06]);if(v===0)m.at(M.T(0,1.66,.02)).sph(.115,.12,.12,9,6).end();else if(v===1)m.at(M.T(0,1.7,0)).cyl(.24,.09,.09,10).end();else for(let i=0;i<4;i++)m.at(M.T(0,1.73,-.06+i*.045),M.RX(-.4+i*.35)).cyl(.02,.004,.16,5,0).end();
 k([.05,.045,.04],.3);m.at(M.T(0,1.66,-.09)).rbox(.17,.055,.04,.02).end();
 if(v===2){m.mat([.2,.12,.07],.8,0,0,3).bar([.33,1.8,-.05],[.33,3.1,-.05],.018,.014,5);m.mat([1,1,1],.95,0,0,2);m.at(M.T(.33,2.75,-.05),M.RY(1.57),M.RZ(1.57)).cloth(.65,1.05,.22,4,7).end()}
 if(v===1)m.mat([.34,.24,.15],.95,0,0,2).at(M.T(0,1.42,.12),M.RX(1.15)).cloth(.42,.95,.08,3,5).end();return m}
// ---------- cidade ----------
export function tower(kind,det=1){DET=det;const sg=n=>Math.max(8,Math.round(n*det)),m=new Mesh(),C=[1,1,1],F=3.1,fc=()=>m.mat(C,.85,0,0,1),slab=(c=[.80,.76,.70])=>m.mat(c,.85,0,0,1);
 const box=(x,y,z,w,h,d)=>m.at(M.T(x,y+h/2,z)).box(w,h,d).end();
 if(kind===0){const n=38;fc();bloco(m,0,0,17,15,3.4,0,n*F,{n:28});for(let i=1;i<=n;i++){const e=1.4+.8*Math.sin(i*.16);slab();bloco(m,1.2,0,19.4+e,16.4,2.7,i*F-.28,i*F,{n:22,jan:0});m.mat([.13,.17,.18],.10,0,0,0);if(i%9!==4)bloco(m,1.2,0,19.2+e,16.2,2.7,i*F,i*F+1.02,{n:22,jan:0,a0:.77,a1:1,tampa:0});if(i%11!==7)bloco(m,1.2,0,19.2+e,16.2,2.7,i*F,i*F+1.02,{n:22,jan:0,a0:0,a1:.23,tampa:0})}slab();box(8.4,0,.2,1.5,n*F+4,.5);bloco(m,-2,0,9.5,9.5,4,n*F,n*F+6,{n:20,jan:0});bloco(m,-2,0,5,5,2,n*F+6,n*F+10,{n:18,jan:0});m.mat(STEEL,.5,.8).bar([-2,n*F+10,0],[-2.6,n*F+22,.4],.16,.05,5)}
 if(kind===1){const n=44,R=9;fc();bloco(m,0,0,2*R-3.2,2*R-3.2,2,0,n*F,{n:26});for(let i=1;i<=n;i++){const k=1+.10*Math.sin(i*.22),b=i*F;slab();m.lathe([[R-2,b-.3],[R*k,b-.3],[R*k,b],[R-2,b]],sg(22));if(det===1&&i%5!==2)m.mat([.09,.13,.14],.12,0,0,0).lathe([[R*k-.1,b],[R*k-.1,b+1]],22)}slab();m.lathe([[7,n*F],[6,n*F+5],[3,n*F+9],[.1,n*F+10]],18);m.mat(STEEL,.5,.8).bar([0,n*F+9,0],[0,n*F+30,0],.25,.05,6)}
 if(kind===2){const n=58;fc();bloco(m,0,0,13.4,13.4,3.4,0,n*F,{n:26});for(let i=1;i<=n;i++){const q=i/n,w=4+2.6*Math.sin(q*3.1),b=i*F;slab([.82,.80,.77]);m.at(M.T(5.6+w*.25,b-.15,0),M.S(1,1,1)).lathe([[.1,-.15],[w+1.2,-.15],[w+1.2,.15],[.1,.15]],sg(16)).end();if(det===1)m.mat([.08,.13,.15],.1,0,0,0).at(M.T(5.6+w*.25,b+.15,0)).lathe([[w+1.05,0],[w+1.05,1]],16).end()}
  slab([.85,.83,.8]);for(let i=0;i<14;i++){const h=16*Math.sin((i+1)/15*2.2);box(-6+i*.95,n*F,-6.2,.3,h,.5);box(-6+i*.95,n*F,6.2,.3,h*.9,.5)}m.tube([[-6.5,n*F,0],[-5,n*F+14,0],[1,n*F+19,0],[7,n*F+11,0],[7,n*F,0]],.45,6,5)}
 if(kind===3){const n=30,r=rng(9);fc();bloco(m,0,0,18,15,5,0,n*F*.72,{n:24});fc();box(-4,n*F*.72,2,10,n*F*.18,11);for(let i=1;i<=n;i++){const b=i*F;slab([.62,.56,.49]);if(i<n*.72){if(r()>.16)box(9.6,b-.28,-3.5+r(),2.8,.28,6)}else{const s=1-(i-n*.72)/n*1.5;m.at(M.T(-1+r()*2,b,r()*2-1),M.RZ((r()-.5)*.09),M.RX((r()-.5)*.07)).box(17*s,.3,14*s).end();for(let k=0;k<6;k++)if(r()>.2)box(-7*s+(k%3)*7*s,b-F,(k<3?-5:5)*s,.6,F,.6)}}
  m.mat(RUST,.8,.4);for(let k=0;k<26;k++){const x=-8+r()*14,z=-6+r()*12;m.bar([x,n*F*.86,z],[x+r()*2-1,n*F*.9+r()*13,z+r()*2-1],.06,.04,4)}}
 if(kind===4){const n=12;fc();bloco(m,0,0,20,14,4.5,0,n*F,{n:24});for(let i=1;i<=n;i++){slab([.7,.62,.54]);bloco(m,1,0,21.6,15,3.2,i*F-.25,i*F,{n:20,jan:0});if(i%3)bloco(m,1,0,21.4,14.8,3.2,i*F,i*F+.95,{n:20,jan:0,a0:.78,a1:1,tampa:0})}slab();box(3,n*F,1,6,3.5,6);m.mat([.12,.17,.2],.5,.3);for(let k=0;k<3;k++)m.at(M.T(-6+k*3.2,n*F,-3)).cyl(1.1,1.2,2.2,12).end()}
 if(kind===5){const n=40;fc();bloco(m,0,0,16,16,4,0,n*F,{n:24});slab();for(let i=1;i<=n;i++)bloco(m,0,0,17.2,17.2,3.4,i*F-.22,i*F,{n:14,jan:0,tampa:0});for(const a of[0,1.57,3.14,4.71])m.at(M.RY(a)).at(M.T(8.5,n*F/2,0)).box(.9,n*F+3,1.1).end().end();bloco(m,1,0,10,10,3,n*F,n*F+7,{n:18,jan:0});m.mat([.12,.17,.2],.5,.3).at(M.T(-5,n*F,4)).cyl(1.6,1.7,3,14).end()}
 return m}
const seno=(n,w,d,p)=>{const P=[];let u=0;for(let i=0;i<=n;i++){const a=i/n*6.28318,c=Math.cos(a),s=Math.sin(a),k=x=>Math.sign(x)*Math.pow(Math.abs(x),2/p),q=[k(c)*w/2,k(s)*d/2];if(i)u+=Math.hypot(q[0]-P[i-1][0],q[1]-P[i-1][1]);const g=[Math.sign(c)*Math.pow(Math.abs(c),2-2/p)/w,Math.sign(s)*Math.pow(Math.abs(s),2-2/p)/d],l=Math.hypot(...g)||1;P.push([...q,u,g[0]/l,g[1]/l])}return P};
// bloco de planta arredondada; a parede leva o comprimento do contorno para as janelas não deformarem
let DET=1; // nível de detalhe das torres: 1 perto, menor ao longe
function bloco(m,x,z,w,d,p,y0,y1,{n=24,jan=1,a0=0,a1=1,tampa=1}={}){if(DET<1){if(a1-a0<1)return m;n=Math.max(8,Math.round(n*DET));if(y1-y0<1)tampa=0}const P=seno(n,w,d,p),k=m.k.slice(),i0=Math.round(a0*n),i1=Math.round(a1*n);
 m.grid(i1-i0,1,(u,v)=>{const q=P[i0+Math.round(u*(i1-i0))];if(jan)m.k=[q[2],1,0,1];return[[x+q[0],v<.5?y0:y1,z+q[1]],[q[3],0,q[4]]]});m.k=k;
 if(tampa)for(const[y,s]of[[y0,-1],[y1,1]]){const c=m.vert([x,y,z],[0,s,0]);let o;P.forEach((q,i)=>{const e=m.vert([x+q[0],y,z+q[1]],[0,s,0]);if(i)m.i.push(c,o,e);o=e})}return m}
export function palmeira(){const m=new Mesh(),r=rng(4),T=[1.7,8,.1];m.mat([.24,.17,.115],.95,0,0,4).tube([[0,-.3,0],[.12,.5,0],[.3,2.5,0],[.85,5.2,.1],[1.7,8,.1]],v=>(.30-.17*Math.min(1,v*5)*.6-.05*v)*(1+.075*Math.abs(((v*46)%1)-.5)),14,22);
 const fr=(a,L,up,dr,c,dead)=>{m.at(M.T(...T),M.RY(a));const cu=t=>[.22*Math.sin(a*3+t*2)*t,up*Math.sin(t*1.7)-dr*t*t*1.55,-t*L*(1-.22*t*dr*.5)];m.mat(V.mul(c,.8),.8,0,0,5).tube([0,.33,.66,1].map(cu),v=>.034*(1-.85*v),5,4);const n=dead?14:27;
  for(let i=2;i<n;i++){const t=i/n,p=cu(t),q=cu(Math.min(1,t+.02)),f=V.norm(V.sub(q,p)),l=(.78*Math.sin(Math.pow(t,.7)*2.75+.25)+.12)*(.85+r()*.3);for(const s of[-1,1]){if(dead&&r()<.3)continue;const g=.45+r()*.5+(dead?1.1:0),A=V.norm([s,.32-g*.35,f[2]*.75]),e1=V.add(V.add(p,V.mul(A,l*.5)),[0,.02,0]),e2=V.add(V.add(p,V.mul(A,l)),[0,-l*g*.62,0]),w=.037*(1-.4*t),cc=V.mul(c,.7+r()*.6);m.c=cc;const W=[0,w*.6,w],k0=m.k.slice();
    const a0=m.vert(V.sub(p,W),[0,1,.2]),b0=m.vert(V.add(p,W),[0,1,.2]);m.k=[.72,.16*t+.05,0,5];const a1=m.vert(V.sub(e1,W),[s*.4,1,.2]),b1=m.vert(V.add(e1,W),[s*.4,1,.2]);m.k=[.72,.38*t+.12,0,5];const z=m.vert(e2,[s*.8,.7,.1]);m.k=k0;m.i.push(a0,b0,a1,b0,b1,a1,a1,b1,z)}}m.end()};
 for(let i=0;i<15;i++)fr(i*2.399+r()*.3,2.9+r()*.9,1.5-i*.085+r()*.3,.55+i*.10,[[.12,.135,.045],[.16,.15,.055],[.23,.17,.07]][i%3],0);for(let i=0;i<11;i++)fr(i*.571+r()*.3,2.1+r()*.7,.15,1.75+r()*.5,[.24,.155,.08],1);
 for(let i=0;i<7;i++)m.mat([.20,.13,.06],.8,0,0,4).at(M.T(T[0]+Math.sin(i)*.24,T[1]-.28,T[2]+Math.cos(i)*.24)).sph(.12,.15,.12,8,6).end();return m}
export function capim(){const m=new Mesh(),r=rng(77);for(let i=0;i<46;i++){const a=r()*6.283,R=Math.sqrt(r())*.34,L=.38+r()*.62,le=.25+r()*.6,c=V.mul([[.25,.21,.085],[.33,.255,.12],[.16,.165,.06]][i%3],.7+r()*.5),x=Math.cos(a)*R,z=Math.sin(a)*R,b=a+r()-.5,w=.0075+.005*r(),P=[[-Math.sin(b)*w,0,Math.cos(b)*w]];let o=[];
  for(let j=0;j<4;j++){const t=j/3,p=[x+Math.cos(b)*L*le*t*t,L*t*(1-.35*le*t)-.03,z+Math.sin(b)*L*le*t*t],q=V.mul(P[0],1-.9*t);m.mat(V.mul(c,.55+.6*t),.8,.20*t*t,0,5);const e=[m.vert(V.sub(p,q),[Math.cos(b),.8,Math.sin(b)]),m.vert(V.add(p,q),[Math.cos(b),.8,Math.sin(b)])];if(j)m.i.push(o[0],o[1],e[0],o[1],e[1],e[0]);o=e}}return m}
export function rocha(){const m=new Mesh(),r=rng(19),F=[...Array(16)].map(()=>[V.norm([r()-.5,r()-.4,r()-.5]),.62+r()*.3]),W=[...Array(9)].map((_,i)=>[r()*7+2+i*1.6,r()*7+2+i*1.6,r()*7+2+i*1.6,r()*6]);
 const f=d=>{let k=1;for(const[n,h]of F){const e=V.dot(d,n);if(e>0)k=Math.min(k,h/e)}W.forEach(([a,b,c,o],i)=>k*=1+.045/(1+i*.35)*Math.sin(d[0]*a+d[1]*b+o)*Math.sin(d[2]*c-d[1]*a+o*2));return V.mul(d,k)};
 const D=(u,v)=>{const a=u*6.28318,t=v*3.14159;return[Math.sin(t)*Math.cos(a),Math.cos(t),Math.sin(t)*Math.sin(a)]};m.mat([.36,.29,.225],.9,2,0,1).grid(28,17,(u,v)=>{const p=f(D(u,v)),a=f(D(u+.012,v)),b=f(D(u-.012,v)),c=f(D(u,Math.min(.999,v+.018))),d=f(D(u,Math.max(.001,v-.018)));let n=V.cross(V.sub(a,b),V.sub(d,c));if(V.dot(n,p)<0)n=V.mul(n,-1);return[[p[0]*1.1,p[1]*.72,p[2]*.95],n]});return m}
export function palm(){const m=new Mesh(),r=rng(4);m.mat([.27,.17,.10],.95,0,0,4).tube([[0,0,0],[.25,2.5,0],[.8,5.2,.1],[1.7,8,.1]],v=>.21-.08*v+.012*Math.sin(v*90),8,8);
 for(let i=0;i<13;i++){const a=i/13*6.2832+r()*.3,L=2.4+r()*1.1,dr=.5+r()*1.6;m.at(M.T(1.7,8,.1),M.RY(a));m.mat([.30,.19,.085],.9,0,0,5);const cu=t=>[0,.75*Math.sin(t*2.2)-dr*t*t*1.7,-t*L];
  for(const s of[-1,1])m.grid(1,9,(u,v)=>{const p=cu(v),w=(.52*Math.sin(v*2.9+.15)*(.72+.28*(Math.round(v*9)%2)));m.k=[.9,.3*v*v,0,5];return[[s*u*w,p[1]-u*w*.55,p[2]+u*.18],[s*.4,1,0]]});m.end()}return m}
export function car(){const m=new Mesh(),B=[1,1,1];m.mat(B,.55,.5);
 const pr=[[-2.1,.35,.55],[-2.05,.8,.72],[-1.1,.95,.8],[-.55,1.42,.66],[.75,1.45,.66],[1.45,.98,.78],[2.05,.9,.74],[2.12,.38,.6]];
 m.grid(10,pr.length-1,(u,v)=>{const i=Math.round(v*(pr.length-1)),[z,h,w]=pr[i],a=u*2-1,x=Math.sign(a)*Math.pow(Math.abs(a),.55)*w*1.12,y=h-Math.pow(Math.abs(a),6)*(h-.3);return[[x,y,z],[a*Math.abs(a)*2.2,1-Math.abs(a)*.9,(i<3?-.5:i>5?.5:0)]]});
 m.mat([.01,.01,.012],.5,0);for(const s of[-1,1])m.at(M.T(s*.755,1.13,.1),M.RZ(s*.22)).rbox(.04,.34,1.25,.02).end();m.at(M.T(0,1.16,-.86),M.RX(-.72)).rbox(1.2,.04,.62,.02).end();
 for(const x of[-.78,.78])for(const z of[-1.3,1.32])m.mat([.02,.018,.017],.95,0,0,4).at(M.T(x,.27,z),M.RZ(x*z>0?.2:-.05)).torus(.24,.09,14,7).end();
 m.mat(STEEL,.5,.8).at(M.T(0,.42,-2.16)).rbox(1.7,.14,.12,.04).end();for(let i=0;i<5;i++)m.at(M.T(-.7+i*.35,.5,-2.2),M.RX(-1.4)).cyl(.045,.002,.5,6,0).end();
 m.mat(RUST,.8,.3).at(M.T(.1,1.55,.2),M.RY(.3)).rbox(1.1,.08,1.5,.03).end();return m}
export function bus(){const m=new Mesh();m.mat([1,1,1],.6,.4).at(M.T(0,1.7,0)).rbox(2.5,2.6,10,.25).end().mat([.01,.01,.012],.6);for(const s of[-1,1])for(let i=0;i<6;i++)m.at(M.T(s*1.25,2.15,-3.9+i*1.55)).rbox(.05,.85,1.2,.02).end();m.at(M.T(0,2.05,-5)).rbox(2,1.1,.05,.02).end();
 for(const x of[-1.1,1.1])for(const z of[-3.2,3])m.mat([.02,.018,.017],.95,0,0,4).at(M.T(x,.45,z)).torus(.34,.14,16,7).end();m.mat(RUST,.8,.4);for(let i=0;i<7;i++)m.bar([-1.3,3,-4.5+i*1.5],[-1.5,3.7,-4.6+i*1.5],.05,.02,5).bar([1.3,3,-4.5+i*1.5],[1.5,3.7,-4.6+i*1.5],.05,.02,5);return m}
export function container(){const m=new Mesh();m.mat([1,1,1],.6,.35);const n=40;for(const s of[-1,1])m.grid(n,1,(u,v)=>{const k=Math.round(u*n)%4,o=k<2?0:.07;return[[s*(1.2-o),v*2.5+.05,-3+u*6],[s,0,(k===1?.8:k===3?-.8:0)]]});m.at(M.T(0,2.55,0)).box(2.44,.1,6).end().at(M.T(0,1.3,3)).box(2.4,2.5,.06).end().at(M.T(0,1.3,-3)).box(2.4,2.5,.06).end();for(const x of[-1.2,1.2])for(const z of[-3,3])m.at(M.T(x,1.3,z)).box(.12,2.6,.12).end();return m}
export function tyres(){const m=new Mesh();[[0,0,3],[.95,.1,2],[-.85,.35,2],[.2,.95,1]].forEach(([x,z,n],j)=>{for(let i=0;i<n;i++)m.mat([.022,.02,.019],.93,0,0,4).at(M.T(x+.05*Math.sin(i*4+j),.17+i*.31,z),M.RZ(1.5708+.05*Math.sin(i*7+j))).torus(.33,.15,16,8).end()});return m}
export function barrier(){const m=new Mesh();m.mat([1,1,1],.9).grid(6,1,(u,v)=>{const p=[[-.38,0],[-.36,.2],[-.16,.42],[-.12,.95],[.12,.95],[.16,.42],[.38,0]][Math.round(u*6)];return[[p[0],p[1],(v-.5)*3],[p[0]*2,.4,0]]});m.quad([-.12,.95,1.5],[.12,.95,1.5],[.38,0,1.5],[-.38,0,1.5]).quad([.12,.95,-1.5],[-.12,.95,-1.5],[-.38,0,-1.5],[.38,0,-1.5]);m.mat(RUST,.7,.6);for(let i=0;i<4;i++)m.bar([0,.9,-1.1+i*.7],[.1*(i%2?1:-1),1.55,-1.15+i*.75],.025,.004,5);return m}
export function fence(){const m=new Mesh(),r=rng(3);for(let i=0;i<7;i++){const c=[[.35,.13,.05],[.22,.20,.17],[.40,.24,.12],[.16,.21,.21]][i%4];m.mat(c,.65,.4).at(M.T((r()-.5)*.12,.5+r()*.12,-2.6+i*.86),M.RX((r()-.5)*.16)).box(.05,1.05+r()*.35,.84).end()}m.mat(STEEL,.6,.7).bar([.05,.85,-3],[.05,.9,3],.03,.03,5);for(const z of[-3,0])m.bar([.08,0,z],[.08,1.6,z],.045,.03,6);return m}
export function drum(){const m=new Mesh();m.mat([.35,.13,.05],.6,.5).cyl(.3,.3,.88,18,0);for(const y of[.02,.3,.58,.87])m.at(M.T(0,y,0),M.RZ(1.5708)).torus(.3,.018,18,5).end();m.mat([1,.32,.06],1,0,5,6).at(M.T(0,.74,0)).cyl(.27,.27,.01,14).end();return m}
export function arch(){const m=new Mesh();for(const s of[-1,1]){for(const a of[0,1.3])for(const z of[-.6,.6])m.mat([.28,.13,.07],.6,.6).bar([s*(19+a),-1,z],[s*(19+a),10,z],.07,.07,6);for(let i=0;i<6;i++)for(const z of[-.6,.6])m.bar([s*19,i*1.7,z],[s*20.3,i*1.7+1.7,z],.035,.035,5).bar([s*19,i*1.7,z],[s*20.3,i*1.7,z],.035,.035,5)}
 for(const y of[9,10.2])m.bar([-20.3,y,0],[20.3,y,0],.08,.08,6);for(let i=0;i<24;i++)m.bar([-20+i*1.7,9,0],[-19.2+i*1.7,10.2,0],.035,.035,4);
 for(let i=0;i<30;i++){const x=-18.5+i*1.276,y=9-1.1*Math.sin(((i%10)/10)*3.14);m.mat([1,.62,.25],.3,0,8,6).at(M.T(x,y,.05)).sph(.11,.14,.11,8,6).end()}
 const C=[[.5,.05,.02],[.65,.45,.15],[.08,.25,.27],[.6,.55,.45]];for(let i=0;i<9;i++)m.mat(C[i%4],.95,0,0,2).at(M.T(-16+i*4,9,.05),M.RX(1.25)).cloth(1.5+(i%3)*.5,2+(i*7%5)*.45,.32,5,7).end();return m}
export function lamp(){const m=new Mesh();m.mat([.22,.15,.10],.6,.6).tube([[0,0,0],[.1,4,0],[.3,7.2,0],[1.6,8,0]],.075,7,4).mat([1,.6,.25],.3,0,7,6).at(M.T(1.6,7.88,0)).sph(.22,.1,.14,10,6).end().mat([.06,.05,.045],.8).tube([[.3,7.2,0],[.2,5.9,7],[.2,5.9,17],[.3,7.2,24]],.018,4,5);return m}
export function umbrella(){const m=new Mesh();m.mat([.4,.3,.2],.8).bar([0,0,0],[.35,2.3,0],.03,.025,6);m.at(M.T(.33,2.05,0),M.RZ(-.2));for(let i=0;i<8;i++){if(i===5)continue;m.mat(i%2?[.75,.65,.5]:[1,1,1],.95,0,0,2).grid(2,3,(u,v)=>{const a=(i+u)/8*6.2832,r=v*1.35;m.k=[.95,.06*v,0,2];return[[Math.cos(a)*r,.35-.38*v*v,Math.sin(a)*r],[Math.cos(a)*.4,1,Math.sin(a)*.4]]})}m.end();return m}
export function stand(){const m=new Mesh();for(let i=0;i<5;i++){m.mat([.30,.20,.12],.9,0).at(M.T(-i*1.1,.5+i*.62,0)).box(1.05,.09,11).end();for(let z=-5;z<=5;z+=2.5)m.mat([.30,.12,.06],.6,.6).bar([-i*1.1,-1.5,z],[-i*1.1,.5+i*.62,z],.045,.045,5)}for(let z=-5;z<5;z+=2.5)m.bar([-4.4,-.5,z],[-4.4,3,z+2.5],.03,.03,4).bar([0,-1,z],[-4.4,3,z],.03,.03,4);
 for(let i=0;i<4;i++)m.mat([[.5,.06,.03],[.62,.42,.15],[.1,.24,.25],[.55,.48,.38]][i],.95,0,0,2).at(M.T(-4.6,5.6,-4+i*2.7),M.RX(1.4)).cloth(2.2,2.2,.18,5,6).end();m.mat(STEEL,.6,.6).bar([-4.6,2,-5.4],[-4.6,5.8,-5.4],.05).bar([-4.6,2,5.4],[-4.6,5.8,5.4],.05).bar([-4.6,5.6,-5.4],[-4.6,5.6,5.4],.035);return m}
export function ramp(){const m=new Mesh();for(let i=0;i<9;i++)m.mat(i%2?[.36,.22,.12]:[.28,.17,.10],.85).at(M.T(0,1.02*(i+.5)/9,4.5-(i+.5)),M.RX(Math.atan(1.02/9))).box(5,.08,.94).end();m.mat([.6,.09,.03],.6,.3).at(M.T(0,1.04,-4.5)).box(5.1,.14,.1).end();for(const x of[-2.4,0,2.4])m.mat([.3,.14,.07],.6,.6).bar([x,-1,-4.4],[x,1,-4.4],.07).bar([x,-1,-2],[x,.7,-2],.06).bar([x,-1,-4.4],[x,.3,-1],.04);
 for(const s of[-1,1])for(let i=0;i<4;i++)m.mat([1,.55,.15],.3,0,7,6).at(M.T(s*2.55,.3+i*.26,3-i*2.3)).sph(.09,.09,.09,8,6).end();return m}
export function can(){const m=new Mesh();m.mat([.75,.10,.02],.4,.3).rbox(.5,.66,.26,.05).mat([.8,.6,.2],.4,.6).at(M.T(.14,.38,0),M.RZ(-.5)).cyl(.05,.05,.12,10).end().tube([[-.18,.34,0],[-.12,.44,0],[.02,.44,0],[.06,.34,0]],.025,6,3).mat([1,.7,.15],.3,0,3.5,6).at(M.T(0,0,.135)).box(.3,.09,.01).end().at(M.T(0,0,-.135)).box(.3,.09,.01).end();return m}
export function bigwheel(){const m=new Mesh(),R=30,n=28;for(const z of[-1.6,1.6]){m.mat([.62,.55,.47],.5,.5);const P=[];for(let i=0;i<=n;i++){const a=i/n*6.2832;P.push([Math.cos(a)*R,Math.sin(a)*R,z])}m.tube(P,.28,6,2);m.tube(P.map(p=>[p[0]*.9,p[1]*.9,z]),.16,5,2)}
 for(let i=0;i<n;i++){const a=i/n*6.2832,c=Math.cos(a),s=Math.sin(a),b=(i+.5)/n*6.2832;m.mat([.55,.48,.4],.5,.5);for(const z of[-1.6,1.6])m.bar([c*2,s*2,z*.8],[c*R,s*R,z],.10,.08,4).bar([c*R*.9,s*R*.9,z],[Math.cos(b)*R,Math.sin(b)*R,z],.07,.07,4);m.bar([c*R,s*R,-1.6],[c*R,s*R,1.6],.12);
  if(i%7!==4){m.mat(i%3?[.55,.10,.05]:[.10,.25,.27],.5,.4).at(M.T(c*(R+1.6),s*(R+1.6),0)).sph(1.35,1.5,1.5,12,8,.6).end()}m.mat([1,.55,.18],.3,0,i%5===2?0:11,6);for(const z of[-1.9,1.9])m.at(M.T(c*R,s*R,z)).sph(.34,.34,.2,6,5).end().at(M.T(c*R*.6,s*R*.6,z*.9)).sph(.22,.22,.15,6,5).end()}
 m.mat([.5,.44,.38],.5,.5).at(M.RX(1.5708),M.T(0,-2.4,0)).cyl(2.2,2.2,4.8,20).end();return m}
export function wheelbase(){const m=new Mesh();for(const z of[-3.4,3.4])for(const s of[-1,1])m.mat([.6,.53,.45],.5,.4).bar([0,36,z*.8],[s*15,-3,z*1.4],.75,1,10);m.mat([.4,.34,.29],.9).at(M.T(0,1,0)).box(36,3,12).end();return m}
export function ship(){const m=new Mesh();const h=(u,v)=>{const z=-13+v*26,t=Math.pow(Math.sin(Math.min(1,(v+.03)*1.8)*1.5708),.8)*(v>.8?1-(v-.8)*.9:1),a=Math.PI*(1+u);return[Math.cos(a)*3.8*t,3.2+Math.sin(a)*4.2+Math.pow(Math.abs(v-.5)*2,2.5)*2.4*Math.abs(Math.cos(a)),z]};
 m.mat([.17,.095,.055],.9).grid(16,22,(u,v)=>{const p=h(u,v),a=h(u+.02,v),c=h(u,Math.min(1,v+.02)),d=h(u,Math.max(0,v-.02));return[p,V.cross(V.sub(c,d),V.sub(a,p))]});m.at(M.T(0,3.1,1)).box(6.4,.2,20).end().at(M.T(0,5.2,10)).box(5.6,3.6,5).end();m.mat([.5,.33,.13],.6,.3).at(M.T(0,5.6,12.6)).box(4.6,1,.1).end();
 for(const[z,H]of[[-6,17],[1,21],[8,14]]){m.mat([.15,.09,.055],.9).bar([0,3,z],[.7,H,z+.6],.28,.12,7);for(const k of[.55,.8]){const y=3+(H-3)*k;m.bar([-4.4*k,y,z],[4.6*k,y+.4,z],.12,.08,5);m.mat([.34,.26,.18],.95,0,0,2).at(M.T(.2,y,z+.2),M.RX(1.45)).cloth(6*k,4.4,.45,6,6).end().mat([.15,.09,.055],.9)}}m.bar([0,5,-12.5],[0,8,-19],.2,.07,6);return m}
export function rubble(){const m=new Mesh(),r=rng(21);for(let i=0;i<9;i++){const q=.08+r()*.26;m.mat([.36,.31,.26],.95,0).at(M.T(r()*2.4-1.2,q*.3,r()*2.4-1.2),M.RY(r()*6),M.RX(r()*2)).rbox(q*1.6,q,q*1.2,q*.3).end()}for(let i=0;i<4;i++)m.mat([.22,.14,.08],.9).at(M.T(r()*2-1,.06,r()*2-1),M.RY(r()*6),M.RZ(r()*.3)).box(1.2+r(),.04,.14).end();for(let i=0;i<3;i++)m.mat(RUST,.8,.4).bar([r()-.5,0,r()-.5],[r()*2-1,.5+r()*.6,r()*2-1],.014,.014,5);return m}
export function weed(){const m=new Mesh(),r=rng(31);for(let i=0;i<16;i++){const a=r()*6.28,L=.35+r()*.5,x=r()*.5-.25,z=r()*.5-.25;m.mat(i%3?[.27,.20,.08]:[.20,.19,.07],.9,.16,0,5);m.tri([x-.02,0,z],[x+.02,0,z],[x+Math.cos(a)*L*.6,L,z+Math.sin(a)*L*.6])}return m}
export function shell(){const m=new Mesh(),r=rng(41);for(let i=0;i<10;i++)m.mat([[.75,.62,.48],[.5,.32,.22],[.16,.2,.1]][i%3],.5,0,0,4).at(M.T(r()*3-1.5,.02,r()*3-1.5),M.RY(r()*6)).sph(.05+r()*.06,.025,.04+r()*.05,7,5).end();return m}
export function bird(){const m=new Mesh();m.mat([.05,.04,.035],.9,0,0,4).sph(.09,.08,.34,8,6);for(const s of[-1,1]){m.k=[.9,0,0,8];m.quad([s*.05,0,-.14],[s*.6,.02,-.12],[s*.6,.02,.12],[s*.05,0,.16]).quad([s*.6,.02,-.12],[s*1.25,0,.02],[s*1.2,0,.12],[s*.6,.02,.12])}return m}
export function skull(){const m=new Mesh();m.mat([.62,.36,.12],.55,.6).bar([0,-.5,0],[0,3.6,0],.06,.05,7);for(let i=0;i<5;i++)m.mat([[.4,.11,.05],[.5,.35,.14],[.11,.2,.21]][i%3],.6,.4).at(M.T(0,1.6+i*.42,.06),M.RZ((i%2?1:-1)*.12)).box(1.5-i*.12,.32,.04).end();m.mat(STEEL,.45,.9).at(M.T(0,3.7,0)).torus(.3,.03,20,6).end();for(let i=0;i<8;i++){const a=i*.785;m.bar([0,3.7+Math.cos(a)*.3,Math.sin(a)*.3],[0,3.7+Math.cos(a)*.62,Math.sin(a)*.62],.025,.003,5)}return m}
export function hill(){const m=new Mesh(),r=rng(8),a=[...Array(12)].map(()=>[r()*9,r()*9,r()*6]);const H=(x,z)=>{let h=Math.exp(-(x*x*1.1+z*z*1.6)*2.2)*120;a.forEach(([p,q,o],i)=>h*=1+.055*Math.sin(x*p*3+z*q*3+o));return h-4};
 m.mat([.17,.125,.065],.97,0,0,4).grid(44,36,(u,v)=>{const x=u*2-1,z=v*2-1,e=.02;return[[x*230,H(x,z),z*170],[-(H(x+e,z)-H(x-e,z))/(e*460),1,-(H(x,z+e)-H(x,z-e))/(e*340)]]});return m}
