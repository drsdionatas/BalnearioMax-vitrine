// Todos os shaders. terr() e cx() têm cópia idêntica em world.js (física)
export const COMMON=`
#define PI 3.14159265
uniform sampler2D uNoise,uNrm,uSky;uniform sampler2DShadow uSh;
uniform mat4 uSVP;uniform vec3 uCam,uSun,uSunC;uniform float uT,uDust;
float cx(float s){return 34.*sin(s*.0021)+9.*sin(s*.0083+1.);}
float pool(float o,float s){float k=sin(s*.043+2.)*sin(o*.21+s*.013+.6);return smoothstep(.62,.8,k)*smoothstep(-9.,-4.,o)*(1.-smoothstep(12.,16.,o));}
float terr(float o,float s){
 float b=min(1.1-.05*o,2.6),m=smoothstep(-28.,-18.,o)*(1.-smoothstep(8.,20.,o));
 float d=.36*sin(s*.17+o*.11)*sin(s*.061+o*.05)+.13*sin(s*.31-o*.21);
 float q=(o+25.)/4.;
 return b+d*m*(1.-pool(o,s))+(.75+.4*sin(s*.05))*exp(-q*q)*(1.+.38*sin(s*.31+o*.55)*sin(s*.117-o*.3));}
vec2 suv(vec3 d){return vec2(atan(d.x,-d.z)/(2.*PI)+.5,acos(clamp(d.y,-1.,1.))/PI);}
vec3 sky(vec3 d,float l){return textureLod(uSky,suv(d),l).rgb;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 fogC(vec3 v){vec3 f=normalize(vec3(v.x,max(v.y,.03),v.z));float m=max(dot(v,uSun),0.);
 return min(sky(f,3.5),vec3(1.05,.84,.62))+uSunC*(.012*pow(m,6.)+.04*pow(m,40.));}
float fogA(vec3 w){vec3 r=w-uCam;float d=length(r),k=r.y/48.;
 float h=exp(-max(uCam.y,0.)/48.)*(abs(k)<.01?1.:(1.-exp(-k))/k);return 1.-exp(-d*.00125*uDust*h);}
vec3 fog(vec3 c,vec3 w){vec3 r=w-uCam;return mix(c,fogC(normalize(r)),clamp(fogA(w),0.,1.));}
#ifndef VTX
float shadow(vec3 w,vec3 n){
 vec4 p=uSVP*vec4(w+n*.06,1.);vec3 q=p.xyz*.5+.5;
 vec2 e=abs(q.xy-.5);float ed=smoothstep(.44,.5,max(e.x,e.y));if(ed>=1.||q.z>1.)return 1.;
#ifdef CHEAP
 float s=texture(uSh,vec3(q.xy,q.z-.0006));
#else
 float s=0.,a=ign(gl_FragCoord.xy)*6.283;
 for(int i=0;i<TAPS;i++){float r=sqrt((float(i)+.5)/float(TAPS))*.0016;float t=a+float(i)*2.39996;s+=texture(uSh,vec3(q.xy+r*vec2(cos(t),sin(t)),q.z-.0006));}
 s/=float(TAPS);
#endif
 return mix(s,1.,ed);}
#endif
float ggx(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(v+l);float a=r*r;a*=a;float nh=max(dot(n,h),0.),d=nh*nh*(a-1.)+1.;
 float nl=max(dot(n,l),0.),nv=max(dot(n,v),1e-3),k=(r+1.)*(r+1.)*.125;
 return a/(PI*d*d+1e-6)*nl/((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);}
`;
export const OBJ_V=`
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aC;layout(location=3) in vec4 aM;
layout(location=4) in vec4 i0;layout(location=5) in vec4 i1;layout(location=6) in vec4 i2;
uniform mat4 uVP,uM,uSt;uniform float uT,uRig,uBlink,uBreath;uniform vec3 uBk;
out vec3 vW,vN,vC,vL,vLN;out vec4 vM;out float vS;
void main(){vec3 p=aP,nn=aN;float ty=aM.w,se=i1.w;
 if(uRig>.5&&uRig<1.5){float w=aM.z;p=mix(p,(uSt*vec4(p,1.)).xyz,w);float ch=exp(-dot((p-vec3(0.,1.27,.2))*vec3(4.5,5.,6.),(p-vec3(0.,1.27,.2))*vec3(4.5,5.,6.)));p+=vec3(p.x*.03,.004,-.006)*uBreath*ch;}
 if(uRig>1.5&&uRig<2.5&&aM.z>0.&&ty<11.5){float sx=sign(p.x);vec3 c=vec3(sx*.032,.0165,-.0634),q=p-c;float a=-uBlink*aM.z*.78,k=cos(a),s=sin(a);q.yz=vec2(k*q.y+s*q.z,-s*q.y+k*q.z);p=c+q*(1.+.02*uBlink*aM.z);}
 if(ty>12.5&&ty<13.5){float a=aM.z*aM.z*.0045;p+=vec3(sin(uT*11.+p.x*140.),sin(uT*13.+p.z*120.)*.6,cos(uT*9.+p.x*90.))*a*step(.055,p.y+.4*max(p.z,0.));}
 if(abs(ty-2.)<.5){float a=aM.y,t=uT*(9.+se*3.)+se*40.;p.x+=a*(sin(t+aP.z*4.+aP.y*3.)*.6+sin(t*1.7+aP.z*7.)*.25);p.y+=a*sin(t*1.3+aP.z*5.+aP.x*3.)*.35;}
 if(abs(ty-3.)<.5){float ex=.35+.65*exp(-abs(i0.z-uBk.z)*.03);float t=uT*(6.+se*5.)+se*50.;
  float k=max(p.y-1.25,0.);p.x+=sin(t)*k*.45*ex;p.z+=cos(t*.8)*k*.25*ex;p.y+=max(sin(t*.9),0.)*.3*ex*step(.35,se);p.x+=.05*p.y*p.y*.4;}
 if(abs(ty-8.)<.5){float fl=sin(uT*(7.+se*3.)+se*50.)*step(.25,sin(uT*.7+se*30.)+.6);p.y+=abs(p.x)*fl*.75;}
 if(abs(ty-5.)<.5){float a=aM.y;p.x+=a*(sin(uT*5.+se*20.+aP.y)*.5+.4);p.y+=a*sin(uT*8.+se*9.+aP.x*2.)*.25;}
 p*=i1.xyz;float c=cos(i0.w),s=sin(i0.w);p.x+=p.y*i2.w;
 vec3 q=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+i0.xyz;vec3 n=nn/i1.xyz;n=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);
 vec4 w=uM*vec4(q,1.);vW=w.xyz;vN=mat3(uM)*n;vC=aC*mix(i2.rgb,vec3(1.),step(.5,aM.y)*step(2.5,ty)*step(ty,3.5));vM=aM;vS=se;vL=aP;vLN=aN;gl_Position=uVP*w;}`;
export const SH_F=`in vec3 vW;void main(){}`;
export const OBJ_F=`
in vec3 vW,vN,vC,vL,vLN;in vec4 vM;in float vS;out vec4 o;
uniform float uClip,uMask,uGlow,uRig;uniform mat4 uM;uniform sampler2D uFc,uFn,uFm,uWc,uWn;uniform vec3 uGz;uniform vec4 uLp[4];uniform vec3 uLc[4];
void main(){
 if(vW.y<uClip)discard;
 vec3 N=normalize(vN),V=normalize(uCam-vW),L=vLN;float ty=vM.w;
 {vec3 fn=cross(dFdx(vW),dFdy(vW));if(dot(fn,V)<0.)fn=-fn;if(dot(N,fn)<0.)N=-N;}
 vec3 al=vC;float ro=vM.x,me=vM.y,em=vM.z;vec3 E=vec3(0);float tr=0.,aov=1.;vec3 wrp=vec3(0);float hairK=0.,coat=0.;
 vec3 a=abs(L);vec2 uv=a.x>a.y&&a.x>a.z?vL.zy:(a.y>a.z?vL.xz:vL.xy);
 float dist=length(uCam-vW);
 if(abs(ty-1.)<.5){ // concreto gasto, tijolo aparente, janelas com cômodos em perspectiva
  float cur=step(.5,vM.y)*step(vM.y,1.5),pedra=step(1.5,vM.y);if(cur>.5)uv=vec2(vM.x,vL.y);me=0.;ro=.88;
  vec2 wv=uv/8.+vec2(vS*3.7,vS*1.9);vec3 wc=texture(uWc,wv).rgb;wc*=wc;vec3 wn=texture(uWn,wv).rgb;float big=texture(uNoise,uv*.0055+vS*5.).r;
  vec3 up=abs(N.y)<.9?vec3(0,1,0):vec3(0,0,1),T1=normalize(cross(up,N)),B1=cross(N,T1);
  if(pedra>.5){vec4 n=texture(uNoise,uv*.45+vS),n2=texture(uNoise,uv*1.9+vS*2.);al*=.45+.65*n.r+.45*n2.g;al*=1.-.55*smoothstep(.6,.95,n2.b)*n.g;al=mix(al,vec3(.10,.10,.065),smoothstep(.55,.75,n.g)*.45);N=normalize(N+T1*(n2.r-.5)*.5+B1*(n2.g-.5)*.5);}
  else{al*=wc*1.45*(.62+.72*big);al=mix(al,al*vec3(.42,.36,.31),smoothstep(.52,.75,texture(uNoise,uv*vec2(.06,.009)+vS*3.).g)*.75);N=normalize(N+T1*(wn.x-.5)*1.1-B1*(wn.y-.5)*1.1);}
  if(pedra<.5&&a.y<.5){float cw=cur>.5?3.3:2.6;vec2 g=vec2(uv.x/cw+.5,uv.y/3.1),id=floor(g),f=fract(g),w=max(fwidth(g),.001);float h=hash(id+floor(vS*91.)),h2=hash(id*1.7+3.+floor(vS*37.));
   vec2 e=smoothstep(vec2(.07,.10)-w,vec2(.07,.10)+w,f)*(1.-smoothstep(vec2(.93,.88)-w,vec2(.93,.88)+w,f));float win=mix(e.x*e.y,.62,smoothstep(.45,1.3,max(w.x,w.y)));
   float cx2=abs(fract(f.x*2.)-.5),fr=1.-smoothstep(.030,.045,abs(f.x-.5));fr=max(fr,1.-smoothstep(.0,.02,abs(f.y-.72)-.012));fr*=1.-smoothstep(.25,.6,w.x);
   vec3 vd=-V,gn=normalize(vN);vec3 Tg=normalize(cross(vec3(0,1,0),gn));float sg=sign(dot(Tg,dFdx(vW))*dFdx(uv.x)+dot(Tg,dFdy(vW))*dFdy(uv.x)+1e-9);vec3 rd=vec3(dot(vd,Tg)*sg,vd.y,max(dot(vd,-gn),.05));
   vec3 p=vec3(f.x*cw,f.y*3.1,0.),sz=vec3(cw,3.1,4.6);vec3 tt=(mix(vec3(0),sz,step(vec3(0),rd))-p)/(rd+vec3(1e-5));float t=min(tt.x,min(tt.y,tt.z));vec3 q=p+rd*t;
   vec3 rc=mix(vec3(.34,.29,.23),vec3(.20,.24,.24),h2);if(t==tt.y)rc=rd.y>0.?vec3(.42,.38,.33):vec3(.17,.11,.07);else if(t==tt.z)rc*=.55+.9*texture(uNoise,q.xy*.09+h).r*step(q.y,1.9)+.35*step(1.9,q.y);
   rc*=exp(-q.z*.55)*.55;float qb=step(.66,h);float cur2=step(.42,h2)*(1.-step(.80,h2)),cp=step(abs(f.x-.5),.5*fract(h2*7.3))*cur2;rc=mix(rc,vec3(.42,.36,.29)*(.55+.45*sin(uv.x*26.))*.6,(cur2-cp)*(1.-qb));
   float lit=step(.955,h);vec3 room=rc*(sky(N,6.5)*1.1+uSunC*.10);E+=win*(1.-fr)*lit*rc*vec3(9.,4.6,1.7)*(.8+.2*sin(uT*7.*h+id.x*7.));
   vec3 GN=normalize(gn+(vec3(hash(id+3.),hash(id+7.),hash(id+9.))-.5)*.05);float caco=qb*smoothstep(.46,.50,texture(uNoise,f*.9+h*5.).g);float vid=win*(1.-fr)*(1.-caco);
   E+=room*win*(1.-fr)*(1.-lit);al=mix(al,vec3(0.012),win*(1.-fr));al=mix(al,vec3(.10,.10,.095),win*fr);ro=mix(ro,mix(.9,.045,vid),win*(1.-fr));ro=mix(ro,.5,win*fr);N=normalize(mix(N,GN,win));aov=mix(1.,mix(.35,1.,vid),win*(1.-fr));
   al*=1.-.45*(1.-win)*smoothstep(.0,.09,f.y)*(1.-smoothstep(.05,.16,f.y));
  }
 }else if(abs(ty-6.)<.5){E=al*em*(.85+.15*sin(uT*17.+vS*60.+vL.x*9.));
 }else if(ty>10.5&&ty<11.5){ // rosto: mapas esculpidos (cor, normal, oclusão/rugosidade/barro)
  em=0.;me=0.;float lo=atan(vL.x,.010-vL.z),ym=vL.y*1000.-16.5;vec2 fu=vec2(lo/2.84+.5,(86.-ym)/212.);vec2 b=smoothstep(vec2(0.),vec2(.05),fu)*(1.-smoothstep(vec2(.95),vec2(1.),fu));float k=b.x*b.y;
  vec3 ra=normalize(vec3(vL.x,0.,vL.z-.010));vec3 ln=normalize(vLN);vec3 fc=texture(uFc,fu).rgb;fc*=fc;vec3 fm=texture(uFm,fu).rgb;vec3 fn=normalize(texture(uFn,fu).rgb*2.-1.);
  float kn=k*smoothstep(.05,.35,dot(ra,ln))*smoothstep(.35,.75,dot(fn,ln));al=mix(al,fc,k);ro=mix(.6,fm.g,k);aov=mix(1.,fm.r,k);N=normalize(mix(N,normalize(mat3(uM)*fn),kn));
  float th=smoothstep(.066,.076,abs(vL.x));wrp=vec3(.26,.10,.055)*(1.-.6*fm.b*k)+th*vec3(.16,.04,.015);tr=.04+.22*th;
#ifndef CHEAP
  if(dist<2.2){vec2 q=fu*vec2(230.,212.)*.9;float h=texture(uNoise,q*.11).g*.6+texture(uNoise,q*.37).r*.4;vec3 dx=dFdx(vW),dy=dFdy(vW);float hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(dy,N),r2=cross(N,dx);float d=dot(dx,r1);N=normalize(abs(d)*N-sign(d)*(hx*r1+hy*r2)*.00022);al*=.93+.14*h;}
#endif
 }else if(ty>11.5&&ty<12.5){ // olho: íris, esclera e córnea
  vec3 d=normalize(vLN),g=normalize(uGz),uu=normalize(cross(vec3(0,1,0),g)),vv=cross(g,uu);vec2 e=vec2(dot(d,uu),dot(d,vv));float r=length(e)/.475,f=dot(d,g);vec3 Vl=normalize(transpose(mat3(uM))*V);e+=-vec2(dot(Vl,uu),dot(Vl,vv))*.055*smoothstep(1.,.3,r);float r2=length(e)/.475,an=atan(e.y,e.x);
  float fb=texture(uNoise,vec2(an*1.27,r2*.12)).g*.6+texture(uNoise,vec2(an*3.18,r2*.3)).r*.5;vec3 ir=mix(vec3(.035,.050,.045),vec3(.115,.075,.032),smoothstep(.75,.38,r2+.2*(fb-.5)))*(.45+1.25*fb);ir*=1.-.75*smoothstep(.78,1.,r2);ir=mix(vec3(.003),ir,smoothstep(.33,.38,r2));
  float ve=smoothstep(.62,.80,texture(uNoise,d.xy*vec2(1.1,2.6)+vC.x).b)*smoothstep(.45,.95,abs(d.x));vec3 sc=vec3(.50,.43,.38)*(1.-.35*smoothstep(.4,1.,abs(d.x)));sc=mix(sc,vec3(.36,.07,.05),ve*.55+.18*smoothstep(.55,.95,abs(d.x)));
  float k=smoothstep(1.05,.93,r)*step(0.,f);al=mix(sc,ir,k);ro=.06;me=0.;em=0.;coat=1.;aov=.35+.65*smoothstep(.36,.05,d.y+.02)*smoothstep(-.45,-.18,d.y);al*=mix(.45,1.,aov);wrp=vec3(.25,.12,.10);
 }else if(ty>12.5&&ty<13.5){ // cabelo
  hairK=1.;me=0.;em=0.;ro=.5;al*=.75+.5*texture(uNoise,vL.xy*90.).g;aov=.30+.70*vM.z;tr=.25;
 }else if(ty>13.5&&ty<14.5){me=0.;coat=1.;
 }else if(ty>14.5){E=vec3(0);
 }else if(uRig>.5&&(ty>9.5||(ty>3.5&&ty<4.5))){ // tecido e couro do piloto
  em=0.;me=0.;vec4 n=texture(uNoise,uv*3.1),n2=texture(uNoise,uv*11.);float h;
  if(ty>9.5){vec2 q=uv*900.;float w=sin(q.x*1.7)*sin(q.y*1.7)*.5+.5;float fw=1.-smoothstep(.25,.8,length(fwidth(uv))*900.);h=mix(.5,w,fw)*.55+n2.g*.8+n.r;al*=(.72+.55*n.r)*mix(1.,.72+.5*w,fw);al=mix(al,al*vec3(.45,.4,.36),smoothstep(.55,.85,n.g)*.6);tr=.12;}
  else{float cr=smoothstep(.72,.98,n2.b)*.45;h=n2.g*.5-cr*.75+n.r*.6;al*=.65+.7*n.g;al=mix(al,al*2.6+vec3(.05,.032,.02),smoothstep(.50,.72,n.r*.6+n2.g*.45)*.55);al*=1.-.4*cr;ro=clamp(ro+.22*(n.r-.5)+.2*cr,.32,.95);}
#ifndef CHEAP
  if(dist<9.){vec3 dx=dFdx(vW),dy=dFdy(vW);float hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(dy,N),r2=cross(N,dx);float d=dot(dx,r1);N=normalize(abs(d)*N-sign(d)*(hx*r1+hy*r2)*(ty>9.5?.0006:.0008));}
#endif
  float du=smoothstep(.25,.95,N.y+.35*(n.r-.5))*.24+.10*n.g;al=mix(al,vec3(.36,.25,.165),du);ro=mix(ro,.95,du);
 }else if(ty>6.5&&ty<7.5){ // pele com barro branco rachado
  vec4 n=texture(uNoise,uv*5.),n2=texture(uNoise,uv*13.);float cr=smoothstep(.84,.97,n2.b)*.42+smoothstep(.45,.75,n.r*.6+n.g*.4)*.62;float pa=clamp(me*1.12-cr*(1.15-me*.35),0.,1.);me=0.;
  al*=.82+.36*n2.r;al=mix(al,vec3(.50,.455,.39)*(.72+.45*n2.r),pa);ro=mix(ro,.9,pa);tr=.10;
#ifndef CHEAP
  if(dist<7.){float h=n2.g*.6+pa*.5;vec3 dx=dFdx(vW),dy=dFdy(vW);float hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(dy,N),r2=cross(N,dx);float d=dot(dx,r1);N=normalize(abs(d)*N-sign(d)*(hx*r1+hy*r2)*.0011);}
#endif
 }else{
  float sc=abs(ty-4.)<.5?2.2:.55;vec4 n=texture(uNoise,uv*sc+vS*7.),n2=texture(uNoise,uv*sc*.27+vS*3.);
  if(ty<.5){float ru=smoothstep(.5,.66,n2.r*.62+n.g*.4+(1.-ro)*-.08+.04*(1.-me));
   al*=.70+.55*n.r;vec4 n3=texture(uNoise,uv*sc*4.3);al=mix(al,mix(vec3(.20,.085,.038),vec3(.075,.036,.022),n.b*.6+n3.g*.5)*(.65+.7*n3.r),ru*.9);ro=mix(ro,.88,ru);me*=1.-ru;E=vC*em;}
  else{al*=.7+.6*n.g;me=0.;if(ty>3.5&&uMask<.5)al=mix(al,vec3(.20,.13,.08),smoothstep(.55,.8,n2.b)*.35);}
#ifndef CHEAP
  if(dist<26.){float h=n.g*.5+n.r*.5;vec3 dx=dFdx(vW),dy=dFdy(vW);float hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(dy,N),r2=cross(N,dx);float d=dot(dx,r1);
   N=normalize(abs(d)*N-sign(d)*(hx*r1+hy*r2)*(ty>3.5&&uMask<.5?.007:.035)*(1.-dist/26.));}
#endif
  if(abs(ty-2.)<.5||abs(ty-5.)<.5||abs(ty-3.)<.5)tr=abs(ty-3.)<.5?.12:abs(ty-5.)<.5?.26:.5;
 }
 if(em<.5&&uMask>.5&&!(abs(ty-1.)<.5&&vL.y>5.&&N.y<.6)){float sa=smoothstep(.45,.95,N.y)*.75;sa*=abs(ty-5.)<.5?.2:1.;sa=max(sa,.55*exp(-max(vL.y,0.)*1.3)*step(ty,1.5));al=mix(al,vec3(.40,.275,.17),sa*(1.-tr));ro=mix(ro,.95,sa);me*=1.-sa;}
 float sh=shadow(vW,N),nl=max(dot(N,uSun),0.);vec3 F0=mix(vec3(.04),al,me),df=al*(1.-me);
 if(uRig>.5&&em>0.&&abs(ty-6.)>.5)em=0.;
 float nv=max(dot(N,V),0.);vec3 F=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.);
 vec3 amb=sky(N,6.5)*(.75+.25*N.y)+vec3(.30,.16,.07)*max(-N.y*.6+.4,0.);
 vec3 nlw=nl+wrp*max(vec3(0),vec3(1.)-abs(vec3(dot(N,uSun)))/(wrp+.55))*.5;vec3 c=df*amb*.85*aov+uSunC*sh*(1.-hairK)*mix(1.,aov,.55)*(df*nlw/PI*2.2+F0*0.+mix(vec3(.04),al,me)*min(ggx(N,V,uSun,max(ro,.12)),14.)*PI);
 c+=uSunC*sh*al*tr*max(dot(-N,uSun),0.)*.7;
 c+=sky(reflect(-V,N),ro*7.)*F*mix(1.,.6,ro)*aov*(1.-hairK)*(wrp.x>0.?.75:1.);
 if(coat>.5){float g2=min(ggx(N,V,uSun,.10),60.);c+=uSunC*sh*.05*g2+sky(reflect(-V,N),.6)*(.03+.5*pow(1.-nv,5.))*aov;}
 if(hairK>.5){vec3 Tn=normalize(vN),Hn=normalize(V+uSun),Sn=normalize(mat3(uM)*normalize(vL-vec3(0.,.02,.01)));float th=dot(Tn,Hn),sp=sqrt(max(1.-th*th,0.)),dl=sqrt(max(1.-pow(dot(Tn,uSun),2.),0.))*smoothstep(-.35,.7,dot(Sn,uSun));c+=uSunC*sh*aov*(al*dl*.75+vec3(.05,.037,.026)*pow(sp,60.)*dl+al*1.4*pow(max(1.-pow(th+.08,2.),0.),12.)*dl*.5+al*pow(max(dot(-V,uSun),0.),3.)*.45);}
 c+=uSunC*sh*pow(1.-nv,4.)*max(dot(-V,uSun),0.)*.16*(1.-me*.5);
#ifndef CHEAP
 for(int i=0;i<4;i++){vec3 l=uLp[i].xyz-vW;float d2=dot(l,l);l/=sqrt(d2);float at=max(1.-d2/(uLp[i].w*uLp[i].w),0.);at*=at/(1.+d2*.25);
  if(at>.001)c+=uLc[i]*at*(df*max(dot(N,l),0.)+F0*min(ggx(N,V,l,max(ro,.2)),4.));}
#endif
 c+=E*(1.+uGlow);
 c=fog(c,vW);o=vec4(min(c,vec3(40.)),uMask);}`;
export const SAND_V=`
layout(location=0) in vec2 aG;uniform mat4 uVP;uniform float uS0;out vec3 vW;out vec2 vO;
void main(){float s=uS0+aG.y;vO=vec2(aG.x,s);vW=vec3(cx(s)+aG.x,terr(aG.x,s),-s);gl_Position=uVP*vec4(vW,1.);}`;
export const SAND_F=`
in vec3 vW;in vec2 vO;out vec4 o;uniform sampler2D uRef,uAc,uAn;uniform vec2 uRes;uniform vec4 uLp[4];uniform vec3 uLc[4];
void main(){
 float s=vO.y,x=vO.x,dist=length(uCam-vW);vec3 V=normalize(uCam-vW);
 float e=.35;vec3 N=normalize(vec3(terr(x-e,s)-terr(x+e,s),2.*e,terr(x,s+e)-terr(x,s-e)));
 float po=pool(x,s),sw=sin(uT*.55+sin(s*.05)*1.5)*1.3+sin(s*.09)*1.1;
 vec4 n0=texture(uNoise,vW.xz*.013),n1=texture(uNoise,vW.xz*.11),n2=texture(uNoise,vW.xz*.9);
 float wet=max(smoothstep(7.,14.5,x+sw*.4+n0.r*5.-2.5),smoothstep(.0,.6,po));
 float mir=max(smoothstep(13.,17.5,x+sw+n0.r*3.-1.5),smoothstep(.45,.75,po+n1.r*.25-.12));
 float road=1.-smoothstep(-33.5,-32.5,x);
 // areia fotográfica em duas escalas giradas, para não repetir
 vec2 q1=vW.xz*.2,q2=mat2(.8,.6,-.6,.8)*vW.xz*.083+.37;float bl=smoothstep(.35,.65,texture(uNoise,vW.xz*.021).g);
 vec3 a1=texture(uAc,q1).rgb,a2=texture(uAc,q2).rgb,m1=texture(uAn,q1).rgb,m2=texture(uAn,q2).rgb;a1*=a1;a2*=a2;
 float hz=mix(m1.z,m2.z,bl*.6);mir=clamp(mir+(.5-hz)*1.6*smoothstep(.02,.3,mir)*(1.-smoothstep(.9,1.,mir)),0.,1.);wet=clamp(wet+(.5-hz)*1.1*smoothstep(.05,.4,wet)*(1.-smoothstep(.85,1.,wet)),0.,1.);
 vec2 nm=(m1.xy-.5)*mix(2.3,1.1,bl)+mat2(.8,-.6,.6,.8)*(m2.xy-.5)*mix(1.0,2.2,bl);nm*=1.-.55*smoothstep(20.,120.,dist);
 vec2 gr=(texture(uAn,vW.xz*.93).xy-.5)*(1.-smoothstep(3.,14.,dist));
 float lane=smoothstep(-19.,-14.,x)*(1.-smoothstep(9.,14.,x));
 vec2 ru=vec2(x*.34,s*.006);float rt=texture(uNoise,ru).g,rt2=texture(uNoise,ru+vec2(.004,0.)).g;float mk=smoothstep(.55,.70,rt)*lane*(1.-wet);
 float tre=(1.-smoothstep(8.,28.,dist))*mk*smoothstep(.66,.74,rt)*sin(s*38.+abs(fract(x*3.)-.5)*9.);
 N=normalize(N+vec3(nm.x*(1.-.5*mk)+(rt-rt2)*7.*lane,0.,nm.y*(1.-.5*mk)+tre*.07)*(1.-mir)*(1.-wet*.45)*(1.-road)+vec3(gr.x,0.,gr.y)*1.1*(1.-mir));
 vec3 al=mix(a1,a2,bl*.55);al=mix(al,al*vec3(.80,.74,.70),smoothstep(.45,.75,n0.r));al*=mix(1.,.86+.28*n1.g,.8);al*=1.-mk*.20;al*=.80+.42*smoothstep(.25,.75,hz);
 float ro=.92;
 if(road>0.){vec3 as=vec3(.085,.075,.07)*(.7+.6*n2.r);float ln=step(abs(x+41.),.12)*step(.4,fract(s*.11));as=mix(as,vec3(.6,.55,.42),ln*.7);
  float cv=smoothstep(.38,.62,n1.r*.6+n0.g*.5);al=mix(al,mix(as,al,cv),road);ro=mix(ro,mix(.7,.92,cv),road);}
 al*=mix(vec3(1.),vec3(.36,.34,.33),wet);ro=mix(ro,.36,wet*.9);ro=mix(ro,.05,mir);
 // areia correndo rente ao chão com o vento
 vec2 wd=vec2(vW.x*.035-vW.z*.018-uT*1.35,(vW.z*.9+vW.x*.55)*.16+sin(vW.x*.08+uT*.5)*.12);
 float st=texture(uNoise,wd).r*texture(uNoise,wd*vec2(1.9,.8)+vec2(-uT*.7,.3)).g;st=smoothstep(.22,.46,st)*(1.-smoothstep(.5,.9,wet));
 float sh=shadow(vW,vec3(0,1,0)),nl=max(dot(N,uSun),0.);
 vec3 amb=sky(N,6.5);vec3 c=al*amb*.8+al*uSunC*sh*nl/PI*2.2;
 {float g=ggx(N,V,uSun,max(ro,.11));c+=uSunC*sh*.035*g/(1.+g*.35)*PI;}
 float gl3=step(.985,hash(floor(vW.xz*90.)))*(1.-smoothstep(3.,14.,dist));c+=uSunC*sh*gl3*.5*pow(max(dot(reflect(-V,N),uSun),0.),6.);
 for(int i=0;i<4;i++){vec3 l=uLp[i].xyz-vW;float d2=dot(l,l);l/=sqrt(d2);float at=max(1.-d2/(uLp[i].w*uLp[i].w),0.);at*=at/(1.+d2*.25);c+=uLc[i]*at*al*(max(dot(N,l),0.)+.1);}
 // reflexo planar na areia molhada e nas poças
 float fr=.03+.97*pow(1.-max(dot(vec3(0,1,0),V),0.),5.);
 if(wet>.02){vec2 rp=(texture(uNrm,vW.xz*.23+uT*.05).xy-.5);vec2 u=gl_FragCoord.xy/uRes+rp*vec2(.05,.09)*mix(1.,.35,mir)*min(1.,9./dist);
  vec3 rf=min(textureLod(uRef,u,0.).rgb,vec3(3.2,2.4,1.6));c=mix(c*mix(1.,.75,mir),rf,clamp(fr*1.25+.10,0.,1.)*max(mir,wet*.35));}
 // espuma da última onda
 float ed=x+sw-15.5+n0.r*4.;float fo=exp(-ed*ed*1.6)*smoothstep(.35,.7,n1.g+n2.r*.3);c=mix(c,(amb+uSunC*sh*.5)*.75,fo*.8);
 vec3 dc=vec3(.50,.36,.235)*(amb*.9+uSunC*sh*.34);c=mix(c,dc,st*.55*(1.-road*.3));
 c=fog(c,vW);o=vec4(min(c,vec3(30.)),1.);}`;
export const SEA_V=`
layout(location=0) in vec2 aG;uniform mat4 uVP;uniform float uS0;out vec3 vW;out vec2 vO;out float vH;
void main(){float s=uS0+aG.y,x=aG.x;float a=smoothstep(12.,60.,x);
 float ph=x*.17+uT*1.15+sin(s*.021)*1.6+sin(s*.007+2.)*2.;float w=sin(ph);w=w*.5+.5;w=pow(w,3.);
 float k=exp(-pow((x-34.)/15.,2.));float h=w*(.32+.95*k)*a+.12*sin(x*.4-s*.23+uT*1.9)*a+.08*sin(s*.5+uT*2.3)*a;
 h+=.10*sin(uT*.55+sin(s*.05)*1.5)*(1.-a);
 vH=w*k;vO=vec2(x,s);vW=vec3(cx(s)+x,h,-s);gl_Position=uVP*vec4(vW,1.);}`;
export const SEA_F=`
in vec3 vW;in vec2 vO;in float vH;out vec4 o;uniform sampler2D uRef,uScn;uniform vec2 uRes;
void main(){float dist=length(uCam-vW);vec3 V=normalize(uCam-vW);
 float dp=vW.y-terr(vO.x,vO.y);if(dp<0.)discard;
 vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));if(N.y<0.)N=-N;
 vec2 a=texture(uNrm,vW.xz*.055+vec2(-uT*.045,uT*.02)).zw+texture(uNrm,vW.zx*.13+vec2(uT*.06,-uT*.04)).zw-1.;
 vec2 b=texture(uNrm,vW.xz*.31+vec2(-uT*.17,.0)).zw-.5;float fd=1./(1.+dist*.012);
 N=normalize(N+vec3(a.x*.9+b.x*.5,0.,a.y*.9+b.y*.5)*fd);
 vec2 u=gl_FragCoord.xy/uRes;
 vec3 rfr=textureLod(uScn,u+N.xz*.045*clamp(dp,0.,1.)*min(1.,8./dist+.1),0.).rgb; // refração
 vec3 T=exp(-dp*vec3(1.5,1.05,1.15));float sh=shadow(vW,vec3(0,1,0));
 vec3 am=sky(vec3(0,1,0),6.5);vec3 sc=vec3(.055,.095,.085)*(am*1.6+uSunC*sh*.35);
 sc+=vec3(.10,.17,.13)*uSunC*vH*sh*pow(max(dot(-V,uSun),0.),2.)*1.1; // luz atravessando a crista
 vec3 c=mix(sc,rfr,T);
 float fr=.02+.98*pow(1.-max(dot(N,V),0.),5.);vec3 R=reflect(-V,N);R.y=abs(R.y);
 vec3 rp=textureLod(uRef,clamp(u+N.xz*vec2(.05,.10),.002,.998),0.).rgb;vec3 rf=mix(rp,sky(R,1.5),smoothstep(60.,160.,vO.x));
 c=mix(c,rf,clamp(fr,0.,1.)*smoothstep(0.,.12,dp));
 c+=uSunC*sh*min(ggx(N,V,uSun,.14),22.)*.10;
 float n=texture(uNoise,vW.xz*.12+vec2(-uT*.05,0.)).g,n2=texture(uNoise,vW.xz*.45+vec2(-uT*.09,uT*.03)).r;
 float f=smoothstep(.55,.95,vH+n*.35)*smoothstep(.3,.62,n2)+(1.-smoothstep(0.,.35,dp))*smoothstep(.35,.6,n*.6+n2*.5)+smoothstep(.62,.78,n*n2*2.1)*.25*(1.-smoothstep(30.,80.,vO.x));
 c=mix(c,(am*.9+uSunC*sh*.45)*vec3(.95,.86,.74),clamp(f,0.,1.)*.85);
 c=fog(c,vW);o=vec4(min(c,vec3(30.)),1.);}`;
export const FS_V=`out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,1.,1.);}`;
// HDRI do céu, gerado uma vez em equiretangular HDR com mipmaps (também ilumina a cena)
export const HDRI_F=`in vec2 v;out vec4 o;uniform sampler2D uNoise;uniform vec3 uSun;
float fb(vec2 p){float a=0.,k=.5;for(int i=0;i<6;i++){a+=k*textureLod(uNoise,p,0.).r;p=p*2.03+.17;k*=.5;}return a;}
void main(){float ph=(v.x-.5)*6.2831853,th=v.y*3.14159265;vec3 d=vec3(sin(ph)*sin(th),cos(th),-cos(ph)*sin(th));
 float y=max(d.y,0.),m=max(dot(d,uSun),0.);
 vec3 c=mix(vec3(.72,.49,.32),vec3(.40,.345,.30),smoothstep(0.,.25,y));c=mix(c,vec3(.115,.165,.205),smoothstep(.10,.62,y));
 c+=vec3(1.,.72,.44)*(.34*pow(m,5.)+1.0*pow(m,26.)+4.*pow(m,240.));
 // nuvens de tempestade: densidade deformada, sombreada na direção do sol
 vec2 p=d.xz/(y+.20);vec2 wq=vec2(fb(p*.05+.1),fb(p*.05+.63))-.5;vec2 pc=p*.050+wq*.16;float dn=fb(pc),d2=fb(pc*2.7+.4);dn+=.22*(d2-.5);vec2 sd=normalize(uSun.xz)*.012;float ds=fb(pc+sd)+.22*(fb((pc+sd)*2.7+.4)-.5);
 float k=smoothstep(.39,.58,dn)*smoothstep(.0,.14,y);float li=clamp(.42+(dn-ds)*9.,0.,1.);float tk=smoothstep(.50,.78,dn);
 vec3 cc=mix(vec3(.105,.105,.112),vec3(.46,.40,.355),li*(1.-.55*tk));cc+=vec3(1.15,.74,.42)*(pow(m,3.)*(1.-tk)*.75+pow(m,18.)*1.6*(1.-tk*.8));cc=mix(cc,vec3(.55,.40,.29),(1.-smoothstep(.04,.30,y))*.55);
 c=mix(c,cc,k*.93);float c2=.5;
 // muralha da tempestade vindo de trás (sul)
 float bk=smoothstep(.05,.8,d.z);float wl=fb(vec2(d.x*.5,y*.9)+.4);float hgt=.20+.32*bk+.35*(wl-.5);
 float w=(1.-smoothstep(hgt-.05,hgt+.03,y))*smoothstep(-.35,.25,d.z);c=mix(c,mix(vec3(.105,.070,.050),vec3(.42,.285,.185),smoothstep(.33,.72,fb(vec2(d.x*1.6,y*3.)))+.2*y),w*.9);
 // morros da serra
 float mt=.035+.075*textureLod(uNoise,vec2(v.x*1.3+.1,.3),1.).r;float ml=(1.-smoothstep(mt-.003,mt+.003,d.y))*smoothstep(.25,-.2,d.x)*step(d.z,.4);c=mix(c,mix(c,vec3(.22,.19,.165),.55),ml);
 c=mix(c,vec3(.27,.185,.12),1.-smoothstep(-.12,0.,d.y));
 o=vec4(c,1.);}`;
export const SKY_F=`in vec2 v;out vec4 o;uniform mat4 uIV;
void main(){vec4 a=uIV*vec4(v*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uCam);float m=max(dot(d,uSun),0.);
 vec3 c=sky(d,0.)+uSunC*(smoothstep(.99955,.9998,m)*7.+.10*pow(m,40.));
 float az=atan(d.x,-d.z)*.15915494;float du=textureLod(uNoise,vec2(az*6.-uT*.035,d.y*1.6+uT*.004),0.).r*textureLod(uNoise,vec2(az*13.-uT*.08,d.y*2.6),0.).g;
 c=mix(c,fogC(d),smoothstep(.18,.42,du)*.6*(1.-smoothstep(.05,.42,d.y)));c=mix(c,fogC(d),(1.-smoothstep(0.,.13,d.y))*.8);
 o=vec4(c,1.);}`;
// Partículas: poeira, fogo, faíscas, respingos
export const SPR_V=`
layout(location=0) in vec2 aQ;layout(location=4) in vec4 i0;layout(location=5) in vec4 i1;layout(location=6) in vec4 i2;
uniform mat4 uVP;uniform vec3 uR,uU;out vec2 q;out vec4 c;out vec4 k;out vec3 vW;
void main(){q=aQ;c=i1;k=i2;float a=i2.x,s=sin(a),co=cos(a);vec2 r=vec2(co*aQ.x-s*aQ.y,s*aQ.x+co*aQ.y)*i0.w;vW=i0.xyz+uR*r.x+uU*r.y*(i2.y>.5&&i2.y<1.5?1.5:1.);gl_Position=uVP*vec4(vW,1.);}`;
export const SPR_F=`in vec2 q;in vec4 c,k;in vec3 vW;out vec4 o;
void main(){float r=length(q);if(r>1.)discard;float n=texture(uNoise,q*.16+k.zw).r,n2=texture(uNoise,q*.33+k.wz+vec2(0.,-uT*.25)).g;
 float near=smoothstep(.7,3.2,length(uCam-vW));
 if(k.y<.5){float a=c.a*smoothstep(1.,.25,r+(n-.5)*1.3)*near;float sh=shadow(vW,vec3(0));vec3 v=normalize(vW-uCam);float ph=.55+1.5*pow(max(dot(v,uSun),0.),4.);
  vec3 l=c.rgb*(sky(vec3(0,1,0),6.)*.8+uSunC*sh*.17*ph*(.7+.6*n));o=vec4(mix(l,fogC(v),clamp(fogA(vW),0.,1.))*a,a);}
 else if(k.y<1.5){float f=smoothstep(1.,.1,r+(n2-.45)*1.5);o=vec4(c.rgb*f*f*c.a,f*c.a*.12);}
 else{float f=smoothstep(1.,0.,r);o=vec4(c.rgb*f*f*c.a,0.);}
}`;
export const WIND_V=`
layout(location=0) in vec2 aQ;uniform mat4 uVP;uniform vec3 uWv,uVel;out vec2 q;out float a;out vec3 vW;
void main(){float i=float(gl_InstanceID);vec3 r=fract(vec3(i*.7548777,i*.5698403,i*.3819660)+.13);vec3 B=vec3(44.,13.,44.);
 vec3 p=r*B+uWv*uT*(.7+.6*fract(i*.37));p=mod(p-uCam+B*.5,B)-B*.5+uCam;p.y=max(p.y,0.)+.3+.3*sin(uT*3.+i);
 vec3 dv=normalize(uWv-uVel),vd=normalize(p-uCam),sd=normalize(cross(dv,vd));float L=.10+.35*fract(i*.91),d=length(p-uCam);
 vW=p+dv*aQ.x*L*(1.+length(uVel)*.02)+sd*aQ.y*(.006+.0009*d);q=aQ;a=smoothstep(1.,3.5,d)*(1.-smoothstep(14.,22.,d));gl_Position=uVP*vec4(vW,1.);}`;
export const WIND_F=`in vec2 q;in float a;in vec3 vW;out vec4 o;void main(){float f=(1.-q.x*q.x)*(1.-abs(q.y))*a*.5;
 vec3 v=normalize(vW-uCam);vec3 c=vec3(.75,.47,.24)*(sky(vec3(0,1,0),6.)+uSunC*.35*(.4+2.*pow(max(dot(v,uSun),0.),5.)));o=vec4(c*f,f);}`;
export const TRAIL_V=`layout(location=0) in vec4 aP;uniform mat4 uVP;out float a;out vec3 vW;out float e;void main(){vW=aP.xyz;a=abs(aP.w);e=sign(aP.w);gl_Position=uVP*vec4(aP.xyz,1.);gl_Position.z-=.0006*gl_Position.w;}`;
export const TRAIL_F=`in float a,e;in vec3 vW;out vec4 o;void main(){float n=texture(uNoise,vW.xz*1.4).r;float f=a*(1.-pow(abs(e),4.))*.62*smoothstep(.2,.6,n+.2);o=vec4(vec3(.10,.05,.022)*f,f);}`;
// ---------- pós-processamento ----------
export const AOV_F=`in vec2 v;out vec4 o;uniform sampler2D uD;uniform mat4 uIV,uIP,uPrj;uniform vec3 uSv;uniform vec2 uPx;uniform float uPj;
vec3 vp(vec2 u){vec4 p=uIP*vec4(vec3(u,textureLod(uD,u,0.).r)*2.-1.,1.);return p.xyz/p.w;}
void main(){float z=textureLod(uD,v,0.).r;vec3 P=vp(v);float j=ign(gl_FragCoord.xy);
 float ao=0.;if(z<1.&&-P.z<90.){vec3 dx=dFdx(P),dy=dFdy(P);vec3 a=vp(v+vec2(uPx.x,0.))-P,b=P-vp(v-vec2(uPx.x,0.)),c=vp(v+vec2(0.,uPx.y))-P,d=P-vp(v-vec2(0.,uPx.y));
  vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));float R=.9,rs=clamp(R*uPj/-P.z,uPx.y*3.,.16);
  for(int i=0;i<AOS;i++){float t=(float(i)+j)/float(AOS),an=j*6.283+float(i)*2.4;vec3 q=vp(v+vec2(cos(an)*uPx.x/uPx.y,sin(an))*rs*t)-P;float d2=dot(q,q);ao+=max(dot(q,N)-.02-.004*-P.z,0.)/(d2+.03)*max(1.-d2/(R*R*2.),0.);}
  ao=ao/float(AOS)*1.5;
  // sombra de contato: raio traçado na tela em direção ao sol
  if(dot(N,uSv)>0.){float L=clamp(-P.z*.09,.35,1.6),hit=0.;for(int i=0;i<CTS;i++){vec3 q=P+N*.012*(1.-P.z*.12)+uSv*L*(float(i)+.3+j)/float(CTS);vec4 c4=uPrj*vec4(q,1.);vec2 u=c4.xy/c4.w*.5+.5;if(u.x<0.||u.x>1.||u.y>1.)break;float dz=vp(u).z-q.z;if(dz>.012-.0012*P.z&&dz<.30){hit=1.-float(i)/float(CTS)*.6;break;}}ao=1.-(1.-min(ao,1.))*(1.-hit*.42);}}
 // luz volumétrica: marcha pelo mapa de sombras com densidade de areia
 vec4 w=uIV*vec4(vec3(v,z)*2.-1.,1.);vec3 W=w.xyz/w.w,r=W-uCam;float D=length(r);r/=D;float mx=min(D,95.),st=mx/float(VLS),l=0.,tt=0.;
 for(int i=0;i<VLS;i++){float t=(float(i)+j)*st;vec3 p=uCam+r*t;vec4 q=uSVP*vec4(p,1.);vec3 s=q.xyz*.5+.5;float k=all(lessThan(abs(s.xy-.5),vec2(.5)))?texture(uSh,s):1.;
  float dn=(.35+1.1*textureLod(uNoise,vec2(p.x+p.y*.6-uT*7.,p.z-p.y*.4)*.017,1.).r)*exp(-max(p.y,0.)*.055);tt+=dn*st;l+=k*dn*st*exp(-tt*.011);}
 float m=max(dot(r,uSun),0.);l*=.0005+.0011*pow(m,3.)+.0010*pow(m,14.);
 o=vec4(clamp(1.-ao,0.,1.),l*uDust,min(-P.z,500.)/500.,1.);}`;
// Iluminação indireta por raios no espaço da tela: 1 rebote de cor
export const GI_F=`in vec2 v;out vec4 o;uniform sampler2D uC,uD;uniform mat4 uIP,uPrj;uniform vec2 uPx;uniform float uFr;
vec3 vp(vec2 u){vec4 p=uIP*vec4(vec3(u,textureLod(uD,u,0.).r)*2.-1.,1.);return p.xyz/p.w;}
void main(){vec3 P=vp(v);float z=min(-P.z,500.)/500.;if(-P.z>70.){o=vec4(0,0,0,z);return;}
 vec3 a=vp(v+vec2(uPx.x*2.,0.))-P,b=P-vp(v-vec2(uPx.x*2.,0.)),c=vp(v+vec2(0.,uPx.y*2.))-P,d=P-vp(v-vec2(0.,uPx.y*2.));vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 vec3 s=vec3(0);float j=ign(gl_FragCoord.xy+uFr*5.588),L=.6+-P.z*.10;
 for(int r=0;r<GIR;r++){float u1=fract((float(r)+j)*.618034),u2=(float(r)+fract(j*7.3))/float(GIR);float ph=u1*6.2832,ct=1.-2.*u2;vec3 dir=normalize(N*1.02+vec3(sqrt(max(1.-ct*ct,0.))*vec2(cos(ph),sin(ph)),ct));
  for(int i=0;i<5;i++){float t=L*pow((float(i)+.4+j*.6)/5.,1.6);vec3 q=P+N*.03+dir*t;vec4 k=uPrj*vec4(q,1.);vec2 u=k.xy/k.w*.5+.5;if(k.w<=0.||u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float dz=vp(u).z-q.z;
   if(dz>0.&&dz<.25+t*.5){s+=min(textureLod(uC,u,0.).rgb,vec3(7.));break;}}}
 o=vec4(s/float(GIR),z);}`;
export const BLUR4_F=`in vec2 v;out vec4 o;uniform sampler2D uA;uniform vec2 uDir;void main(){vec4 c=textureLod(uA,v,0.);vec3 s=c.rgb;float w=1.;for(int i=-4;i<=4;i++){if(i==0)continue;vec4 t=textureLod(uA,v+uDir*float(i),0.);float k=exp(-abs(t.a-c.a)*500./(.3+c.a*40.))*(1.-abs(float(i))*.17);s+=t.rgb*k;w+=k;}o=vec4(s/w,c.a);}`;
// redemoinho: superfície de revolução animada
export const DEV_V=`uniform mat4 uVP;uniform vec4 uP;out vec2 q;out vec3 vW,n;void main(){int i=gl_VertexID,c=i/6,k=i%6;vec2 g=vec2(c%48,c/48)+(k==0?vec2(0,0):k==1||k==3?vec2(1,0):k==2||k==5?vec2(0,1):vec2(1,1));
 q=g/vec2(48.,24.);float a=q.x*6.2832,h=q.y,H=uP.w;float r=(.045+.30*pow(h,1.7)+.09*exp(-h*14.))*H*(1.+.12*sin(h*19.-uT*4.+a*2.));vec2 off=vec2(sin(h*4.+uT*.8),cos(h*3.1+uT*.6))*.07*H*h;
 n=vec3(cos(a),0.,sin(a));vW=uP.xyz+vec3(n.x*r+off.x,h*H,n.z*r+off.y);gl_Position=uVP*vec4(vW,1.);}`;
export const DEV_F=`in vec2 q;in vec3 vW,n;out vec4 o;void main(){vec3 v=normalize(vW-uCam);float e=pow(abs(dot(normalize(n),v)),1.2);float a=texture(uNoise,vec2(q.x*2.-uT*.85-q.y*1.6,q.y*1.5-uT*.25)).r*.65+texture(uNoise,vec2(q.x*5.-uT*1.6-q.y*3.,q.y*3.-uT*.5)).g*.45;
 a=smoothstep(.36,.75,a)*e*(1.-smoothstep(.65,1.,q.y))*.75;vec3 c=vec3(.52,.29,.14)*(sky(vec3(0,1,0),6.)*.85+uSunC*.22*(.6+2.*pow(max(dot(v,uSun),0.),4.)));o=vec4(mix(c,fogC(v),clamp(fogA(vW),0.,1.))*a,a);}`;
export const BOLT_V=`uniform mat4 uVP;uniform vec3 uP,uR;uniform float uSe;out float x;out float br;
float h(float n){return fract(sin(n*127.1+uSe*311.7)*43758.5);}
vec3 pt(float i,float b){float t=i/25.;vec2 j=vec2(0);float A=26.;for(int o=0;o<4;o++){float f=exp2(float(o)+1.),k=t*f,c=floor(k),u=k-c;j+=(mix(vec2(h(c+f*9.),h(c+f*17.)),vec2(h(c+1.+f*9.),h(c+1.+f*17.)),u)-.5)*A;A*=.55;}
 vec3 p=uP+vec3(j.x,(1.-t)*230.,j.y);if(b>.5){float s=.18+.2*b;float q=max(t-s,0.);p=uP+vec3(j.x,(1.-t)*230.,j.y)+q*vec3((h(b)-.5)*330.,0.,(h(b+5.)-.5)*200.);}return p;}
void main(){float i=float(gl_VertexID/2),b=float(gl_InstanceID);x=float(gl_VertexID%2)*2.-1.;br=b>.5?.35*(1.-i/25.):1.;vec3 p=pt(i,b);gl_Position=uVP*vec4(p+uR*x*(b>.5?1.1:2.1),1.);}`;
export const BOLT_F=`in float x,br;uniform float uA;out vec4 o;void main(){float f=pow(1.-abs(x),2.);o=vec4(vec3(7.,7.5,11.)*f*uA*br,0.);}`;
export const BLUR_F=`in vec2 v;out vec4 o;uniform sampler2D uA;uniform vec2 uDir;void main(){vec4 c=textureLod(uA,v,0.);vec2 s=c.rg;float w=1.;
 for(int i=-3;i<=3;i++){if(i==0)continue;vec4 t=textureLod(uA,v+uDir*float(i),0.);float k=exp(-abs(t.b-c.b)*500./(.25+c.b*30.))*(1.-abs(float(i))*.2);s+=t.rg*k;w+=k;}o=vec4(s/w,c.b,1.);}`;
export const COMB_F=`in vec2 v;out vec4 o;uniform sampler2D uC,uA,uGi;uniform vec3 uSunC;uniform float uGk,uFl;void main(){vec4 c=textureLod(uC,v,0.);vec2 a=textureLod(uA,v,0.).rg;vec3 al=c.rgb/(dot(c.rgb,vec3(.3,.6,.1))*1.4+.25);vec3 g=textureLod(uGi,v,0.).rgb*uGk;o=vec4(c.rgb*mix(vec3(.10,.06,.04),vec3(1.),a.r)*(1.+uFl*vec3(.55,.65,.95))+al*min(g,vec3(2.))*.30+uSunC*a.g*(1.+uFl*.5),c.a);}`;
// profundidade de campo + desfoque de movimento numa única coleta
export const GATH_F=`in vec2 v;out vec4 o;uniform sampler2D uC,uD;uniform mat4 uIV,uPV;uniform vec2 uPx;uniform float uMB,uFoc,uDof,uNF,uT,uAsp;uniform sampler2D uNoise;uniform vec4 uHz[5];
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float lz(float d){return .3*uNF/(uNF-d*(uNF-.3));}
void main(){vec2 v0=v;float zz0=lz(textureLod(uD,v,0.).r);vec2 hz=vec2(0);for(int i=0;i<5;i++){vec4 h=uHz[i];if(h.z<=0.||zz0<h.w)continue;vec2 k=(v-h.xy)*vec2(uAsp,1.)/h.z;k.y=k.y>0.?k.y*.38:k.y*1.6;float f=exp(-dot(k,k)*2.2);hz+=f*(textureLod(uNoise,v*vec2(uAsp,1.)*.9/h.z*.22+vec2(0.,-uT*.65),0.).rg-.5)*h.z*.07;}
 vec2 v=v0+hz;vec4 c=textureLod(uC,v,0.);float d=textureLod(uD,v,0.).r,z=lz(d);vec4 w=uIV*vec4(vec3(v,d)*2.-1.,1.);vec4 p=uPV*vec4(w.xyz/w.w,1.);
 vec2 ve=(v-(p.xy/p.w*.5+.5))*uMB*c.a;float l=length(ve);ve*=min(1.,.045/max(l,1e-5));
 float coc=clamp(z>uFoc?(z-uFoc)/(z+25.)*1.15-.25:(uFoc*.55-z)/uFoc*2.,0.,1.)*uDof;
 float j=ign(gl_FragCoord.xy)-.5;vec4 s=vec4(c.rgb,1.);
 for(int i=0;i<GT;i++){float t=(float(i)+.5+j)/float(GT)-.5,a=float(i)*2.39996+j*6.283,r=sqrt((float(i)+.5)/float(GT));vec2 u=v+ve*t+vec2(cos(a),sin(a))*r*coc*uPx;
  vec4 q=textureLod(uC,u,0.);float k=c.a>.5?step(.5,q.a):1.;float zz=lz(textureLod(uD,u,0.).r);k*=zz<z-3.-z*.1?.25:1.;s+=vec4(min(q.rgb,vec3(12.)),1.)*k;}
 o=vec4(s.rgb/s.a,1.);}`;
export const DOWN_F=`in vec2 v;out vec4 o;uniform sampler2D uC;uniform vec2 uPx;uniform float uTh;void main(){vec3 c=textureLod(uC,v,0.).rgb*4.;for(int i=0;i<4;i++)c+=textureLod(uC,v+uPx*vec2(i&1,i>>1)*2.-uPx,0.).rgb;c/=8.;
 float l=max(c.r,max(c.g,c.b));c*=uTh>0.?max(l-uTh,0.)/(l+.001):1.;o=vec4(min(c,vec3(20.)),1.);}`;
export const UP_F=`in vec2 v;out vec4 o;uniform sampler2D uC;uniform vec2 uPx;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++){vec2 s=vec2(i&1,i>>1)*2.-1.;c+=textureLod(uC,v+s*uPx,0.).rgb*2.;}
 c+=textureLod(uC,v+vec2(uPx.x*2.,0.),0.).rgb+textureLod(uC,v-vec2(uPx.x*2.,0.),0.).rgb+textureLod(uC,v+vec2(0.,uPx.y*2.),0.).rgb+textureLod(uC,v-vec2(0.,uPx.y*2.),0.).rgb;o=vec4(c/12.,1.);}`;
export const FIN_F=`in vec2 v;out vec4 o;uniform sampler2D uC,uB,uNoise;uniform float uT,uHit,uNit,uAsp,uFl,uDirt;uniform vec3 uSs;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 k=v-.5;float r=dot(k*vec2(uAsp,1.)/max(uAsp,1.),k*vec2(uAsp,1.)/max(uAsp,1.));vec2 ca=k*r*(.012+.03*uNit+.05*uHit);
 vec3 c=vec3(textureLod(uC,v-ca,0.).r,textureLod(uC,v,0.).g,textureLod(uC,v+ca,0.).b);vec3 b=textureLod(uB,v,0.).rgb;
 float di=textureLod(uNoise,v*vec2(uAsp,1.)*1.7,0.).b;c+=b*(.09+.14*di*di);
 // reflexo de lente anamórfico, grãos de areia na lente
 vec2 sp=(v-uSs.xy)*vec2(uAsp,1.);vec3 fl=vec3(1.,.55,.25)*exp(-abs(sp.y)*70.)*exp(-abs(sp.x)*1.5)*.30;
 for(int i=0;i<5;i++){float t=.45+float(i)*.37,R=.018+.02*fract(float(i)*1.7);vec2 g=(v-mix(uSs.xy,vec2(.5),t*1.35))*vec2(uAsp,1.);fl+=mix(vec3(1.,.5,.2),vec3(.3,.7,.8),fract(float(i)*.6))*smoothstep(R,R*.75,length(g))*.045;}
 c+=fl*uSs.z;vec2 gd=v*vec2(uAsp,1.)*9.+vec2(sin(v.y*13.),cos(v.x*11.))*.35,gi=floor(gd);float hs=fract(sin(dot(gi,vec2(41.3,289.1)))*43758.5),h2=fract(hs*91.7),h3=fract(hs*517.3);vec2 gp=fract(gd)-vec2(.2+.6*h3,.2+.6*h2);float gr=.03+.13*h2*h2;gp*=mix(vec2(1.),vec2(.7,1.35),h3);float sd=smoothstep(gr,gr*.25,length(gp)+.02*sin(atan(gp.y,gp.x)*3.+hs*30.))*step(1.-uDirt*.20,hs);c=mix(c,(b*1.4+.10)*vec3(.62,.42,.27),sd*.38);
 c*=vec3(.475,.462,.480);c=aces(c);float l=dot(c,vec3(.3,.59,.11)); // cor: sombras azul-petróleo, luzes laranja
 c=mix(vec3(l),c,1.04);c+=mix(vec3(-.012,.003,.013),vec3(.022,.002,-.014),smoothstep(.08,.7,l));c=mix(c,c*c*(3.-2.*c),.34);
 c*=1.-r*1.05;c=mix(c,vec3(.75,.12,.03)*l*1.6,uHit*r*2.);
 c+=(fract(sin(dot(gl_FragCoord.xy+fract(uT)*91.,vec2(12.9898,78.233)))*43758.5453)-.5)*.022;
 c=pow(max(c,0.),vec3(.4545*1.0));o=vec4(c,dot(c,vec3(.3,.59,.11)));}`;
export const FXAA_F=`in vec2 v;out vec4 o;uniform sampler2D uC;uniform vec2 uPx;
void main(){vec4 m=textureLod(uC,v,0.);float a=textureLod(uC,v+vec2(-1,-1)*uPx,0.).a,b=textureLod(uC,v+vec2(1,-1)*uPx,0.).a,c=textureLod(uC,v+vec2(-1,1)*uPx,0.).a,d=textureLod(uC,v+uPx,0.).a;
 float mn=min(m.a,min(min(a,b),min(c,d))),mx=max(m.a,max(max(a,b),max(c,d)));
 vec2 r=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float rd=max((a+b+c+d)*.03125,.0078);r=clamp(r/(min(abs(r.x),abs(r.y))+rd),-8.,8.)*uPx;
 vec3 A=.5*(textureLod(uC,v+r*(1./3.-.5),0.).rgb+textureLod(uC,v+r*(2./3.-.5),0.).rgb);vec4 e=.25*(textureLod(uC,v-r*.5,0.)+textureLod(uC,v+r*.5,0.));vec3 B=A*.5+e.rgb;float l=dot(B,vec3(.3,.59,.11));
 vec3 c2=mx-mn<.03?m.rgb:(l<mn||l>mx?A:B);vec3 bl=(textureLod(uC,v+vec2(uPx.x,0.),0.).rgb+textureLod(uC,v-vec2(uPx.x,0.),0.).rgb+textureLod(uC,v+vec2(0.,uPx.y),0.).rgb+textureLod(uC,v-vec2(0.,uPx.y),0.).rgb)*.25;
 o=vec4(clamp(c2+(c2-bl)*.22,0.,1.),1.);}`;
