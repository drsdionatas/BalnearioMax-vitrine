// Direção do trailer: câmera em volta da moto (az 0 = atrás, PI = frente), tempo variável
(()=>{const g=__g,F=1/24,PO=innerHeight>innerWidth,L=(a,b,k)=>a+(b-a)*k,E=k=>k*k*(3-2*k);let c,p,T=0;
const kf=(K,k)=>{let i=0;while(i<K.length-2&&k>K[i+1][0])i++;const A=K[i],B=K[i+1],u=E(Math.min(1,Math.max(0,(k-A[0])/(B[0]-A[0]))));return A.slice(1).map((v,j)=>L(v,B[j+1],u))};
const piloto=()=>{const b=g.b,al=c.alvo??0;g.inp.steer=Math.max(-1,Math.min(1,(al-b.o)*.5-b.h*1.6));g.inp.nitro=!!c.nitro};
const passo=dt=>{const b=g.b;if(!c.parado){piloto();b.nitro=1;b.time=50;b.stun=0}const ar=b.air;p=g.update(dt);if(c.pulo&&b.s>c.pulo-1.2&&!c.foi&&b.s<c.pulo+4){c.foi=1;b.vy=c.vy||9.5;b.y+=.12}return p};
window.D={ini(x){c=x;c.foi=0;window.__tras=1;for(const q of g.W.obs)q.p=1;
 if(c.parado){g.show('menu');Object.assign(g.b,{s:c.s,o:c.o,v:0,h:0,y:0,vy:0,pit:0,rol:0,st:0,nit:0});p=g.update(.001);const y=g.solo(c.o,c.s);g.b.y=y;for(let i=0;i<6;i++){p=g.update(F);g.draw(p,F)}return}
 g.start();for(let i=0;i<85;i++)g.update(.04);const v=c.v||33;Object.assign(g.b,{s:c.s-v*1.2,o:c.o,v,h:0,vy:0,y:3,nitro:1,nit:c.nitro?1:0,time:50,hit:0,shake:0});for(let i=0;i<72;i++){passo(1/60);g.b.v=v}for(let i=0;i<4;i++){passo(.004);g.draw(p,.004)}},
q(i,n){const k=n>1?i/(n-1):0,sl=c.lento?kf(c.lento,k)[0]:1,dt=F*sl;if(c.raio!=null&&i===c.raio)g.fx(1);
 const m=Math.max(1,Math.ceil(dt/.012));for(let j=0;j<m;j++)passo(dt/m);if(c.v&&!c.livre)g.b.v=c.v;
 const b=g.b,[az,r0,y,ax,ay,azz,f0,ro]=kf(c.cam,k),r=r0*(PO?(c.po??1.18):1),B=p.body,P=[B[12],B[13],B[14]],yaw=c.fixo?c.Y:(c.Y=-Math.atan2(B[8],B[10])*-1),s=Math.sin(yaw),q=Math.cos(yaw),W=(x,y,z)=>[q*x+s*z,y,-s*x+q*z];
 if(c.fixo&&!c.ori)c.ori=P.slice();const O=c.fixo?c.ori:P,cm=g.cam,a=W(ax,ay,azz),e=W(ax*.5+Math.sin(az)*r,y,azz*.35+Math.cos(az)*r);cm.pos=[O[0]+e[0],O[1]+e[1],O[2]+e[2]];
 const chao=g.solo(cm.pos[0]-g.cx(-cm.pos[2]),-cm.pos[2])+.28;cm.pos[1]=Math.max(cm.pos[1],chao);const O2=c.segue?P:O;cm.at=[O2[0]+a[0],O2[1]+a[1],O2[2]+a[2]];cm.up=[Math.sin(ro||0),Math.cos(ro||0),0];cm.fov=f0*(PO?(c.pf??1.22):1);cm.foc=Math.max(1,Math.hypot(...cm.pos.map((v,i)=>v-cm.at[i])));if(c.foco)cm.foc=c.foco;cm.dof=c.dof??3.5;
 {const d=cm.pos.map((v,i)=>v-P[i]),l=Math.hypot(d[0],d[2])||1,z=c.luz??1;g.lp.set([P[0]+d[0]/l*3.6+d[2]/l*1.8,P[1]+3.4,P[2]+d[2]/l*3.6-d[0]/l*1.8,13],12);g.lc.set([15*z,12.2*z,9*z],9)}const tr=b.shake*.12;cm.pos=cm.pos.map((v,j)=>v+tr*Math.sin(i*(2.1+j)));g.draw(p,dt)}}})()
