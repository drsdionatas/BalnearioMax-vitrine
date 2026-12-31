import numpy as np,cv2,time,pickle
from scipy import ndimage as nd
from skimage import measure
import head as Hd
rs=np.random.default_rng(7);t0=time.time()
f,_,_=Hd.build(.7);h=Hd.H;O=Hd.O;print('campo',f.shape,time.time()-t0)
samp=lambda V,p,o=1:nd.map_coordinates(V,((p-O)/h).T,order=o,mode='nearest')
G=[np.gradient(f,h,axis=i).astype('f4') for i in range(3)]
def nrm(p):n=np.stack([samp(g,p) for g in G],-1);return n/(np.linalg.norm(n,axis=-1,keepdims=True)+1e-9)
occ=(f<0).astype('f4');bl=[(d,nd.gaussian_filter(occ,d/h/1.3)) for d in(2.2,6,16)]
def ao(p,n):
    a=np.ones(len(p));
    for (d,b),k in zip(bl,(.9,1.0,.8)):a*=np.clip(1-k*np.clip(samp(b,p+n*d*.9)-.13,0,1)*1.5,.1,1)
    return a
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# ------- malha -------
v,F,_,_=measure.marching_cubes(f[::2,::2,::2],0);v=v*2*h+O;F=F[:,::-1]
keep=v[:,1]>-168;F=F[keep[F].all(1)]
x,y,z=v.T;ax=np.abs(x);near=(z>-48)&(y<34)&(y>-122);ear=(ax>66)&(z<-60)&(z>-125)&(y>-42)&(y<40);eye=near&(np.hypot(ax-32,y)<22)
cell=np.where(eye,.1,np.where(near,1.5,np.where(ear,1.9,4.6)))
key=np.round(v/cell[:,None]).astype(np.int64);key=np.c_[key,(cell*10).astype(int)];_,inv,cnt=np.unique(key,axis=0,return_inverse=True,return_counts=True);inv=inv.ravel()
V=np.stack([np.bincount(inv,v[:,i])/cnt for i in range(3)],-1)
F=inv[F];F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
used=np.unique(F);mp=-np.ones(len(V),int);mp[used]=np.arange(len(used));V=V[used];F=mp[F]
for _ in range(3):V=V-nrm(V)*samp(f,V)[:,None]/np.maximum(.5,np.linalg.norm(np.stack([samp(g,V) for g in G],-1),axis=-1))[:,None]
NV=nrm(V);AV=ao(V,NV);print('malha',V.shape,F.shape,time.time()-t0)
# ------- textura cilíndrica -------
T=1024;TH=1.42;Y0,Y1=-126,86
u=(np.arange(T)+.5)/T;th=(u*2-1)*TH;yy=Y1+(Y0-Y1)*u;tt,YY=np.meshgrid(th,yy)
dirs=np.stack([np.sin(tt),0*tt,np.cos(tt)],-1).reshape(-1,3);org=np.stack([0*YY,YY,0*YY-86],-1).reshape(-1,3)
r=np.full(T*T,138.);done=np.zeros(T*T,bool)
for i in range(420):
    a=np.where(~done)[0]
    if not len(a):break
    d=samp(f,org[a]+dirs[a]*r[a,None]);hit=d<.02;r[a]=np.where(hit,r[a],r[a]-np.clip(d*.55,.03,8));done[a]=hit|(r[a]<20)
Pt=org+dirs*r[:,None];N=nrm(Pt);print('raios',time.time()-t0)
X,Y,Z=[Pt[:,i].reshape(T,T) for i in range(3)];AX=np.abs(X);R=r.reshape(T,T)
mmx=2*TH*np.clip(R,40,110)/T;mmy=(Y1-Y0)/T
AO=ao(Pt,N).reshape(T,T)
def fb(sx,sy,seed,oct=4):
    g=np.random.default_rng(seed);o=0;k=1
    for i in range(oct):n=nd.gaussian_filter(g.standard_normal((T,T)),(sy/2**i,sx/2**i));o=o+k*n/n.std();k*=.55
    return o/np.std(o)
gs=lambda cx,cy,a,b,xx=None:np.exp(-(((AX if xx is None else xx)-cx)/a)**2-((Y-cy)/b)**2)
front=ss(-75,-45,Z)
# pontos aleatórios em espaço de textura -> poros
def dots(n,rad,w,seed):
    g=np.random.default_rng(seed);im=np.zeros((T,T),'f4');xs=g.integers(0,T,n);ys=g.integers(0,T,n);ok=g.random(n)<w[ys,xs];np.add.at(im,(ys[ok],xs[ok]),g.uniform(.5,1,ok.sum()));im=nd.gaussian_filter(im,rad);return im/(im.max()+1e-9)
nose=np.clip(gs(0,-30,19,17)+gs(0,-10,11,20),0,1);cheek=gs(30,-28,17,18)
up,dn=Hd.lids(AX-32);inE=(Y<up)&(Y>dn)&(np.abs(AX-31.7)<15.5)
lipU=ss(.0,.8,np.minimum(Y+66.8,(-57.2-3.0*np.exp(-(AX/2.6)**2)-np.clip(AX-5,0,99)*.30-np.clip(AX-15,0,99)*.17)-Y))*(AX<26)
lipL=ss(.0,1.2,np.minimum(-66.4-Y,Y+76.2-.0105*AX**2))*(AX<26)
lip=np.clip(lipU+lipL,0,1)*front;lip=nd.gaussian_filter(lip,1.6)
beard=(ss(-34,-52,Y+.12*AX)*ss(-122,-112,Y)*ss(72,60,AX)*(1-.85*ss(10,17,AX)*ss(-60,-50,Y)*ss(40,34,AX))+ss(-44,-47,Y)*ss(-60,-57,Y)*(AX<22)*.9+ss(56,62,AX)*ss(5,-15,Y)*ss(-85,-70,Z)*.8);beard=np.clip(beard,0,1)*(1-lip)*ss(-112,-85,Z)
beard=nd.gaussian_filter(beard,5)
scalp=np.clip(ss(63,70,Y-.0*AX+5*np.cos(X*.09))+ss(-38,-50,Z+.25*(40-Y))*ss(-20,5,Y)*ss(50,56,AX),0,1);scalp=nd.gaussian_filter(scalp,7)
# altura fina (mm)
hgt=-.17*dots(60000,1.35,np.clip(.25+nose+.8*cheek+.2*gs(0,45,40,22),0,1)*front,1)-.07*dots(150000,.9,np.ones((T,T)),2)
c1=fb(2.2,7,3,2);c2=fb(7,2.0,4,2);hgt+=.018*(np.abs(c1)+np.abs(c2))+.05*fb(9,9,5,2)*.6
wob=2.2*np.sin(X*.055+.5)+.9*fb(60,30,6,2)
for k,(yc,a,w) in enumerate([(33,.32,50),(41.5,.44,46),(50.5,.36,42),(59,.2,34)]):hgt-=a*np.exp(-((Y-yc-wob-.0035*X**2*-1)/1.05)**2)*np.exp(-(X/w)**4)*(1+.35*fb(26,8,20+k,2))
for xc,a in((-5.2,.55),(6.0,.42)):hgt-=a*np.exp(-((X-xc-.06*(Y-20)*np.sign(xc)+.6*fb(30,20,9,1))/1.0)**2)*ss(8,15,Y)*ss(34,24,Y)
for k in range(5): # pés de galinha
    an=(-.55+k*.27);dx,dy=AX-49,Y-1;q=-dx*np.sin(an)+dy*np.cos(an);l=dx*np.cos(an)+dy*np.sin(an);hgt-=.24*np.exp(-((q+.03*l*l*.3*np.sign(an))/.6)**2)*ss(0,4,l)*ss(17+k,8,l)
for k in range(3):hgt-=(.16-.03*k)*np.exp(-((Y-(dn-3.0-2.6*k+.012*(AX-32)**2))/.5)**2)*np.exp(-((AX-31)/12)**4)
hgt-=lip*.17*np.abs(np.sin(X*2.1+1.3*fb(16,60,11,2)))**3
# fios: barba e sobrancelha desenhados
S=2;st=np.zeros((T*S,T*S),'u1');g=np.random.default_rng(12)
def strokes(n,w,L,ang,val,th_=1):
    xs=g.integers(0,T,n);ys=g.integers(0,T,n);ok=g.random(n)<w[ys,xs]
    for i,j in zip(xs[ok],ys[ok]):
        l=g.uniform(*L)/mmy*S;a=ang(X[j,i],Y[j,i])+g.normal(0,.35);p=(int(i*S),int(j*S));q=(int(i*S+np.cos(a)*l),int(j*S-np.sin(a)*l));cv2.line(st,p,q,int(g.uniform(*val)),th_,cv2.LINE_AA)
strokes(75000,beard**1.3*.8,(.8,2.0),lambda x,y:-1.57+np.sign(x)*-.35*(abs(x)>25)*-1,(110,235))
strokes(60000,scalp*.95,(1.2,2.6),lambda x,y:1.57-np.sign(x)*.3,(150,255))
bl_=18.6+.17*(AX-10)-.0062*np.clip(AX-20,0,99)**2;bw=ss(8,14,AX)*ss(54,44,AX)*np.exp(-((Y-bl_)/(4.4-.05*np.clip(AX-10,0,50)))**2)*front
strokes(90000,np.clip(bw*1.9-.12,0,1)*1.0,(2.5,5.5),lambda x,y:(.75-.018*(abs(x)-10)) if x>0 else 3.14-(.75-.018*(abs(x)-10)),(150,255))
hair=cv2.resize(st,(T,T),interpolation=cv2.INTER_AREA).astype('f4')/255
print('fios',time.time()-t0)
# cor linear
L=lambda *c:np.array(c,'f4')
def mx(a,b,k):return a+(b-a)*k[...,None]
n1,n2,n3=fb(55,55,31),fb(14,14,32,3),fb(3,3,33,2)
col=np.ones((T,T,3),'f4')*L(.335,.200,.140);col*=(1+.10*n1+.06*n2+.035*n3)[...,None]
red=np.clip(1.0*nose+.75*cheek+.5*gs(0,-97,14,10)+.35*ss(58,72,AX)+.14*n2,0,1);col=mx(col,L(.40,.15,.095),red*.62)
col=mx(col,L(.27,.125,.095),np.clip(np.exp(-(np.hypot((AX-32)/1.25,Y+2)/11.5)**4)*.75,0,1))
col=mx(col,L(.36,.24,.155),gs(0,48,46,16)*.35);col=mx(col,L(.17,.135,.115),beard*.42)
fk=dots(9000,1.9,np.clip(nose+cheek,0,1),40);col=mx(col,L(.20,.085,.045),np.clip(fk*1.3-.25,0,.55))
col=mx(col,L(.27,.125,.10)*1.0,lip*.7);col*=(1-.45*np.exp(-((Y+66.7)/.8)**2)*(AX<26)*front)[...,None]
rough=.52+.05*n2-.10*nose-.06*gs(0,45,40,16)-.13*lip+.05*cheek
# barro branco: camada irregular aplicada com os dedos
sw=fb(3.2,46,50,3);sw2=fb(40,5,51,3);side=ss(24,44,AX);brush=(sw*side+sw2*(1-side)*.12+sw*(1-side)*.7)
base=ss(-108,-88,Y+5*fb(45,45,52,2)*.8)*ss(-70,-40,Z+7*n1)*ss(74,60,Y+4*n1)
pt=base*(1.12+.17*brush+.20*n1+.09*n2)
pt-=.62*np.exp(-(np.hypot((AX-32)/1.35,(Y+.5))/8.8)**4)      # pálpebras suadas
pt-=.42*lip+.30*np.exp(-((Y+67)/7.5)**2)*(AX<33)
pt-=.42*gs(0,-35,10,8)+.20*beard*(.6+.5*n2)+.85*bw
for xc,y0,y1,a in((-41,-6,-78,.8),(-36.5,-4,-52,.55),(24.5,-34,-88,.7),(52,8,-50,.6),(-11,64,28,.45),(30,66,34,.5)): # suor escorrido
    pt-=a*np.exp(-((X-xc-1.5*np.sin(Y*.09+xc)-.5*fb(12,40,60,1))/1.25)**2)*ss(y0+4,y0-3,Y)*ss(y1-6,y1+8,Y)
for a_,b_ in(((-58,-20),(-30,-88)),((-50,-14),(-20,-84)),((-41,-10),(-11,-79))): # três dedos arrastados
    pass
q=(X-34-.42*(Y+30));
for o_ in(-7.5,0,7.8):pt-=.52*np.exp(-((q-o_+.7*fb(20,30,61,1))/2.5)**4)*ss(-6,-14,Y)*ss(-82,-66,Y)*(.75+.2*brush)
# rachaduras (células de Voronoi)
g=np.random.default_rng(70);m=2600;pp=np.c_[g.random(m)*T,g.random(m)*T];from scipy.spatial import cKDTree
qq=np.stack(np.meshgrid(np.arange(T),np.arange(T)),-1).reshape(-1,2)+np.stack([fb(9,9,71,2),fb(9,9,72,2)],-1).reshape(-1,2)*2.4
dd=cKDTree(pp).query(qq,k=2)[0];ck=np.exp(-((dd[:,1]-dd[:,0]).reshape(T,T)/1.5)**2)*ss(.35,1.2,fb(70,70,73,2)+.35*pt)
pore=dots(60000,1.2,np.ones((T,T)),74)
cov=ss(.30,.95,pt)*(1-.75*ck)*(1-.55*np.clip(pore*1.4-.2,0,1));cov*=1-.45*np.clip(-hgt*2.4-.05,0,1);cov=np.clip(cov,0,.94)
clay=np.ones((T,T,3),'f4')*L(.50,.475,.425)*(1+.07*n2+.05*n3+.06*brush)[...,None]
col=mx(col,L(.055,.036,.026),np.clip(hair*(1-.38*cov),0,1)*.95)
cv_h=cov*(1-.55*hair);col=mx(col,clay,cv_h)
# faixa vermelha própria do piloto, com borda de pincel
rd=ss(9.5+1.4*sw,7.3+1.4*sw,np.abs(X-.05*(Y-20)))*ss(9,16,Y+2*sw)*ss(80,70,Y)*(.80+.16*sw);rd=np.clip(rd,0,.93)*(1-.35*np.clip(pore*1.4,0,1))*(1-.6*ck);col=mx(col,L(.30,.035,.018),rd)
dirt=np.clip((1-AO)*.9+.22*np.clip(n1,0,2)*ss(-60,-100,Y)+.25*scalp,0,.8)*.75;col=mx(col,col*L(.42,.30,.22),dirt)
rough=rough+(.90-rough)*cov+.1*rd;rough=np.clip(rough+.18*hair,.2,.97)
hgt=hgt*(1-.35*cov)+.22*nd.gaussian_filter(cov,.8)+.12*rd-.10*ck*base+.07*hair+.03*brush*cov
# normal final = macro + altura fina
hx=np.gradient(nd.gaussian_filter(hgt,.55),axis=1)/mmx;hy=-np.gradient(nd.gaussian_filter(hgt,.55),axis=0)/mmy
tx=np.stack([np.cos(tt),0*tt,-np.sin(tt)],-1);N=N.reshape(T,T,3);Nn=N-(hx[...,None]*(tx-N*(tx*N).sum(-1,keepdims=True))+hy[...,None]*(L(0,1,0)-N*N[...,1:2]))*1.0;Nn/=np.linalg.norm(Nn,axis=-1,keepdims=True)
cav=np.clip(1+hgt*1.1-nd.gaussian_filter(hgt,6)*1.1,.55,1.1);AOt=np.clip(AO*cav,0,1)
Nn[...,2]*=-1 # jogo: frente é -z
wr=lambda n,im:cv2.imwrite(n,(np.clip(im,0,1)*255+.5).astype('u1')[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,93])
wr('../../jogar/face_cor.webp',np.sqrt(np.clip(col,0,1)));cv2.imwrite('../../jogar/face_normal.jpg',(np.clip(Nn*.5+.5,0,1)*255+.5).astype('u1')[...,::-1],[cv2.IMWRITE_JPEG_QUALITY,91,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]);wr('../../jogar/face_mat.webp',np.stack([AOt,rough,cov],-1))
pass
pickle.dump(dict(V=V,F=F,N=NV,A=AV),open('head.pkl','wb'));print('fim',time.time()-t0)
