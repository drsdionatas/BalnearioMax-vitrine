# Texturas do ambiente (repetem sem emenda) — areia pisada de praia, parede gasta. Cascalho e gramado: fotos CC0 (CC0Textures Gravel04, linolafett)
import numpy as np,cv2,os,skimage
from scipy import ndimage as nd
from scipy.spatial import cKDTree
T=1024;g=np.random.default_rng(3);D=os.path.dirname(skimage.__file__)+'/data/'
gf=lambda a,s:nd.gaussian_filter(a,s,mode='wrap')
def fb(s,o=5,k=.55,seed=0,an=1):
    r=np.random.default_rng(seed);a=0;w=1
    for i in range(o):n=gf(r.standard_normal((T,T)),(s/2**i,s*an/2**i));a=a+w*n/n.std();w*=k
    return a/a.std()
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def fotogr(n):
    a=cv2.imread(D+n+'.png',0).astype('f4');a=cv2.resize(a,(T//2,T//2));a-=nd.gaussian_filter(a,40,mode='wrap');w=64;r=np.linspace(0,1,w)
    for ax in(0,1): # emenda suave
        b=np.roll(a,T//4,ax);m=np.ones(T//2);m[:w]=r;m[-w:]=r[::-1];m=m[:,None] if ax==0 else m[None];a=a*m+b*(1-m)
    a/=a.std();return a
grv=np.tile(fotogr('gravel'),(2,2));grs=np.tile(fotogr('grass'),(2,2))
# ---- areia: 5 m por repetição ----
Y,X=np.mgrid[:T,:T];H=np.zeros((T,T))
px=T/5000. # px por mm
for i in range(300): # pegadas e montinhos
    cx,cy=g.integers(0,T,2);a=g.uniform(0,6.28);l,w=g.uniform(120,210)*px,g.uniform(75,130)*px;d=g.uniform(4,20)*(1 if i%3 else .5)
    dx=(X-cx+T//2)%T-T//2;dy=(Y-cy+T//2)%T-T//2;k=(np.abs(dx)<60)&(np.abs(dy)<60);u=dx[k]*np.cos(a)+dy[k]*np.sin(a);v=-dx[k]*np.sin(a)+dy[k]*np.cos(a);q=np.sqrt((u/l)**2+(v/(w*(1+.25*u/l)))**2)
    H[k]=H[k]*(1-.75*np.exp(-q**4))+(-d*np.exp(-q**4)+d*.55*np.exp(-((q-1.28)/.24)**2)*(1+.4*np.cos(np.arctan2(v,u)*3+i)))
H=gf(H+3*fb(16,4,.6,40)*np.clip(-H/12,0,1.2),2.2)+9*fb(70,4,.5,1)+3.4*fb(14,5,.62,2)
wr=fb(60,3,.5,4);ph=X/T*2*np.pi*46+1.9*wr+1.2*np.sin(Y/T*2*np.pi*2);rp=ss(.2,1.2,fb(120,2,.5,5));H+=3.6*rp*(np.abs(((ph/(2*np.pi))%1)-.35)*-2.2)
gr=fb(1.3,2,.7,6);H+=.55*gr
# pedrinhas e conchinhas a partir da foto de cascalho
gm=ss(1.0,1.5,gf(grv,.8))*ss(.35,1.3,fb(26,3,.6,7)+.3);lab,n=nd.label(gm>.5);sz=nd.sum(gm>.5,lab,range(n+1));ok=(sz>5)&(sz<170)&(g.random(n+1)<.3);pb=gf(ok[lab].astype(float),.7);H+=pb*7*(1+.15*grv)
dH=lambda H,k:(np.roll(H,1,1)-np.roll(H,-1,1),np.roll(H,1,0)-np.roll(H,-1,0))
nx,ny=[q*px*.42 for q in dH(gf(H,.6),1)]
cav=np.clip((gf(H,2.5)-gf(H,14))/9,-1,1)
c=np.array([.46,.315,.195])*np.ones((T,T,3));c*=(1+.13*fb(90,4,.55,8)+.075*fb(5,3,.6,9)+.10*g.standard_normal((T,T)).clip(-2,2)*.8)[...,None]
sp=g.random((T,T));c=np.where((sp>.985)[...,None],c*.42,c);c=np.where((sp<.012)[...,None],c*1.55,c)
c*=(1+.13*cav)[...,None];pc=np.stack([np.interp(fb(7,1,.5,10),[-2,0,2],q) for i,q in enumerate(([.17,.30,.56],[.135,.245,.48],[.105,.185,.37]))],-1)*(1+.22*grv[...,None]);c=c*(1-pb[...,None])+pc*pb[...,None]
tw=ss(1.35,1.9,gf(grs,.6))*ss(1.1,1.9,fb(40,3,.5,14));c=c*(1-.7*tw[...,None])+np.array([.13,.085,.045])*.7*tw[...,None]
W=lambda n,im,q=90:cv2.imwrite('../../jogar/'+n,(np.clip(im,0,1)*255+.5).astype('u1')[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,q])
W('areia_cor.webp',np.sqrt(np.clip(c,0,1)));N_=lambda n,im:cv2.imwrite('../../jogar/'+n,(np.clip(im,0,1)*255+.5).astype('u1')[...,::-1],[cv2.IMWRITE_JPEG_QUALITY,91,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
N_('areia_normal.jpg',np.stack([nx*.5+.5,ny*.5+.5,np.clip(.5+(H-gf(H,60))/70,0,1)],-1))
# ---- parede 8 m por repetição: reboco, tijolo, rachadura, escorrido ----
rx,ry=T/8/.24,T/8/.075;by=Y/ (T/ round(T/(T/8*.08)));row=np.floor(by);bx=X/(T/32.)+.5*(row%2);bi=np.floor(bx);fx,fy=bx-bi,by-row
hs=np.random.default_rng(5).random((512,64));bt=hs[row.astype(int)%512,bi.astype(int)%32];mort=np.maximum(ss(.10,.04,np.minimum(fx,1-fx)),ss(.2,.09,np.minimum(fy,1-fy)))
dm=fb(95,6,.62,20)+.35*fb(10,4,.6,21);dmg=ss(1.05,1.22,dm);edge=ss(.86,1.03,dm)*(1-dmg)
st=fb(240,1,.5,22)*0+gf(np.random.default_rng(23).standard_normal((T,T)),(170,3.0));st/=st.std();st2=gf(np.random.default_rng(24).standard_normal((T,T)),(80,1.2));st2/=st2.std()
p=g.random((90,2))*T;pp=np.concatenate([p+np.array([a,b])*T for a in(-1,0,1) for b in(-1,0,1)]);q=np.c_[(X+16*fb(30,4,.6,25)).ravel(),(Y+16*fb(30,4,.6,26)).ravel()];dd=cKDTree(pp).query(q,k=2)[0];crk=np.exp(-((dd[:,1]-dd[:,0]).reshape(T,T)/1.7)**2)*ss(.0,.9,fb(110,2,.5,27))
pl=.60*(1+.09*fb(130,5,.6,28)+.05*fb(4,3,.6,29));pl=pl*(1-.30*ss(.2,2.0,st))*(1-.16*ss(.4,2,st2));pc=np.stack([pl,pl*.945,pl*.86],-1)
mold=ss(.5,1.9,.6*st+.6*fb(60,5,.6,30));pc=pc*(1-.52*mold[...,None])+np.array([.10,.095,.075])*.52*mold[...,None]
rus=ss(1.5,2.4,st+.4*st2);pc=pc*(1-.5*rus[...,None])+np.array([.26,.115,.05])*.5*rus[...,None]
br=np.stack([.30+.13*bt,.135+.06*bt,.085+.035*bt],-1)*(1+.16*fb(4,3,.6,31))[...,None];br=br*(1-mort[...,None])+np.array([.34,.31,.27])*mort[...,None];br*=.78
cc=pc*(1-dmg[...,None])+br*dmg[...,None];cc*=(1-.55*edge*0-.8*crk*(1-dmg))[...,None];cc*=(1-.5*np.clip(np.roll(dmg,-3,0)-np.roll(dmg,3,0),0,1)*1)[...,None]
Hh=6*(1-dmg)+gf(-mort*3*dmg,.7)-3*crk+.5*fb(3,3,.6,32)+.8*fb(20,3,.6,33);nx,ny=[q*.13 for q in dH(gf(Hh,.6),1)]
W('parede_cor.webp',np.sqrt(np.clip(cc,0,1)),88);N_('parede_normal.jpg',np.stack([nx*.5+.5,ny*.5+.5,dmg],-1))

