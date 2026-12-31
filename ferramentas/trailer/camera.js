(()=>{const g=__g,F=1/24;let c,p;const V=(a,b)=>a.map((v,i)=>v+b[i]);
const piloto=()=>{const b=g.b,W=g.W,near=W.obs.filter(q=>q.s>b.s+1&&q.s<b.s+44);let best=1e9,want=0;for(let o=-13;o<=11;o+=.5){let k=Math.abs(o-(c.alvo||0))*.25+Math.abs(o-b.o)*.12;for(const q of near){const d=Math.min(Math.abs(q.o-o),Math.abs(q.o-o-1.15));if(d<q.r+1)k+=50*(1.3-(q.s-b.s)/50)}if(k<best){best=k;want=o}}g.inp.steer=Math.max(-1,Math.min(1,(want-b.o)*.4-b.h*1.3));g.inp.nitro=!!c.nitro};
window.D={ini(x){c=x;g.inp.nitro=false;g.inp.steer=0;
 if(c.cena==='menu'){g.b.v=0;for(let i=0;i<10;i++)p=g.update(F);return}
 g.start();for(let i=0;i<85;i++)g.update(.04);Object.assign(g.b,{s:c.s-40,o:c.o||0,v:33,h:0,vy:0,y:3,nitro:1,time:55});for(let i=0;i<40;i++){piloto();p=g.update(1/40)}for(let i=0;i<6;i++){piloto();p=g.update(F);g.draw(p,F)}if(c.raio)g.fx()},
q(i,n){const k=i/n;if(c.cena!=='menu'){piloto();g.b.nitro=1;g.b.time=50}
 for(let j=0;j<2;j++)p=g.update(F/2);if(c.raio&&i===c.raio)g.fx();const m=g.cam,B=p.body,P=[B[12],B[13],B[14]],D=(x,y,z)=>[0,1,2].map(q=>B[q]*x+B[4+q]*y+B[8+q]*z+B[12+q]);
 if(c.cam){const a=c.cam[0],b=c.cam[1],e=k*k*(3-2*k),L=a.map((v,q)=>v+(b[q]-v)*e);m.pos=D(L[0],L[1],L[2]);m.at=D(L[3],L[4],L[5]);m.up=[0,1,0];m.fov=L[6];m.foc=Math.hypot(L[0]-L[3],L[1]-L[4],L[2]-L[5]);m.dof=c.dof||4}
 g.draw(p,F)}}})()
