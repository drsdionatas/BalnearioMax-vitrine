# Corpo do piloto sentado: roupa com dobras, cintos que assentam no corpo, mãos segurando o guidão. mm; x dir, y cima, f = frente (jogo: z=-f)
import numpy as np,pickle,time
from scipy import ndimage as nd
from scipy.interpolate import CubicSpline
from skimage import measure
import head as Hd
smin,smax,ell,cap=Hd.smin,Hd.smax,Hd.ell,Hd.cap
t0=time.time()
def grid(O,E,h):
    N=((np.array(E)-O)/h).astype(int)+1;ax=[(O[i]+np.arange(N[i])*h).astype('f4') for i in range(3)];return np.meshgrid(*ax,indexing='ij'),np.array(O,float),N
_ns=[nd.gaussian_filter(np.random.default_rng(i).standard_normal((96,96,96)).astype('f4'),1.6,mode='wrap') for i in range(4)]
_ns=[n/n.std() for n in _ns]
def noise(p,s,i=0):
    return nd.map_coordinates(_ns[i],[ (q/ (s if np.isscalar(s) else s[k]))%95 for k,q in enumerate(p)],order=1,mode='wrap')
def limb(p,a,b,r1,r2,fold,seed,bend=0,m=22.):
    a=np.array(a,float);b=np.array(b,float);d=b-a;L=np.linalg.norm(d);d/=L
    u=np.cross(d,[0,1,.3]);u/=np.linalg.norm(u);w=np.cross(d,u)
    q=[p[i]-a[i] for i in range(3)];t=sum(q[i]*d[i] for i in range(3));x=sum(q[i]*u[i] for i in range(3));y=sum(q[i]*w[i] for i in range(3))
    tc=np.clip(t/L,0,1);r=np.sqrt(x*x+y*y+(t-tc*L)**2);e=r-(r1+(r2-r1)*tc)
    if fold:
        n=noise((t+.5*x,x*.45,y*.45),(9.,m,m),seed);n2=noise((t*1.0-.7*y,x*.5,y*.5),(15.,m*1.4,m*1.4),(seed+1)%4)
        wt=.35+.9*np.exp(-((tc-bend)/.22)**2)+.55*np.exp(-((tc-(1-bend))/.12)**2)
        e=e+fold*wt*(np.abs(n)*1.5-1.0+(np.abs(n2)-.8)*1.2)
    return e
def torso(p):
    A=np.abs(p[0]);q=(A,p[1],p[2])
    f=ell(q,(0,920,-375),(168,125,135));f=smin(f,ell(q,(0,1060,-345),(142,130,102)),70)
    f=smin(f,ell(q,(0,1215,-275),(166,190,122)),60);f=smin(f,ell(q,(62,1275,-195),(88,72,50)),40)
    f=smin(f,cap(q,(0,1410,-200),(172,1392,-165),70,56),45);f=smin(f,cap(q,(0,1420,-190),(0,1500,-140),66,60),35)
    return f
# materiais: cor linear, rugosidade, tipo (4 couro/borracha,10 tecido,0 metal,7 pele)
MAT=[((.115,.088,.060),.92,10),((.040,.027,.019),.55,4),((.075,.047,.029),.62,4),((.34,.26,.17),.9,10),((.028,.022,.018),.5,4),((.42,.36,.30),.35,0),((.41,.23,.15),.55,7),((.215,.034,.022),.95,10),((.52,.35,.14),.35,0)]
PANO,BOTA,JAQ,CAM,CINTO,ACO,PELE,LENCO,LATAO=range(9)
parts=[]
def mesh(p,O,h,lst,cell,trim=None):
    f=None;idx=None
    for i,(e,m) in enumerate(lst):
        if f is None:f=e.copy();idx=np.full(e.shape,m,'u1')
        else:k=e<f;idx[k]=m;f=np.minimum(f,e)
    v,F,_,_=measure.marching_cubes(f,0);F=F[:,::-1];G=[np.gradient(f,h,axis=i).astype('f4') for i in range(3)]
    key=np.round(v*h/cell).astype(int);_,inv,cnt=np.unique(key,axis=0,return_inverse=True,return_counts=True);inv=inv.ravel()
    V=np.stack([np.bincount(inv,v[:,i])/cnt for i in range(3)],-1);F=inv[F];F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
    S=lambda A,V,o=1:nd.map_coordinates(A,V.T,order=o,mode='nearest')
    for _ in range(2):
        g=np.stack([S(q,V) for q in G],-1);V=V-g*S(f,V)[:,None]/np.maximum((g*g).sum(1),.3)[:,None]/h
    g=np.stack([S(q,V) for q in G],-1);n=g/(np.linalg.norm(g,axis=1,keepdims=True)+1e-9)
    occ=(f<0).astype('f4');ao=np.ones(len(V))
    for d,k in((8,.9),(22,1.0),(55,.7)):ao*=np.clip(1-k*1.5*np.clip(S(nd.gaussian_filter(occ,d/h/1.4),V+n*d*.9/h)-.14,0,1),.12,1)
    m=idx[tuple(np.clip(np.round(V).astype(int),0,np.array(f.shape)-1).T)]
    P=V*h+O;parts.append((P,F,n,ao,m));print(len(P),len(F),time.time()-t0)
# ---- tronco e pernas ----
h=4.;p,O,N=grid([-330,270,-640],[330,1500,230],h);X,Y,Z=p;A=np.abs(X);q=(A,Y,Z)
T=torso(p);fold=noise((X*.5,Y+.35*X,Z*.5),(26,11,26),0);fold2=noise((X*.6-.3*Y,Y,Z*.6),(30,17,30),1)
side=np.clip((A-40)/120,0,1);low=np.clip((1130-Y)/160,0,1)
Tj=T-11+3.6*(np.abs(fold)*1.4-1)*(.35+.9*low+.5*side)+2.6*(np.abs(fold2)-.8)
legs=None
for s in(-1,1):
    x=(X*s,Y,Z);e=limb(x,(98,905,-345),(234,752,72),93,66,5.0,s+1,1.0,30);e=smin(e,limb(x,(234,752,72),(231,400,-108),64,53,5.4,s+2,0.0,26),26)
    legs=e if legs is None else np.minimum(legs,e)
pel=smin(ell(q,(0,905,-375),(172,120,138)),legs,40)
boot=limb(q,(231,545,-38),(230,352,-118),63,51,2.6,2,1.0,20);boot=smin(boot,cap(q,(230,322,-128),(233,306,38),43,37),22)
sole=np.maximum(smin(cap(q,(230,300,-135),(233,290,45),47,42),boot-5,6),np.maximum(262-Y,Y-291));boot=np.minimum(smax(boot,264-Y,4),sole)
cuff=np.maximum(boot-9,np.abs(Y-535-.12*(Z+38))-17);bst=[np.maximum(boot-6,np.abs(Y-y-.3*(Z+80))-9) for y in(440,385)]
knee=np.maximum(np.maximum(ell(q,(234,752,72),(76,88,76))-3,-(legs+3)),-(Z-62));kn2=np.maximum(ell(q,(234,752,72),(82,30,84))-3,-(Z-70))
# jaqueta aberta: a gola abre em V
hem=905+18*np.sin(X*.018)+np.where(Z<-330,-35,0);wV=np.clip(9+(Y-1010)*.17,7,80);front=Z>-250
jac=smax(Tj,hem-Y,8);jac=np.where(front,smax(jac,-(np.maximum(wV-A,-(Tj+30))),7),jac)
lap=np.where(front,np.maximum(np.maximum(Tj-7,-(Tj+10)),np.maximum(np.abs(A-wV-21)-21*np.clip((Y-1090)/90,0,1),1085-Y)),99)
sea=np.minimum(np.abs(A-128)+np.where(front,0,99),np.abs(Y-1335-.12*A)+np.where(front,99,0));jac=smax(jac,-(np.maximum(sea,np.abs(Tj))-.2),3.5)
shirt=T-1+2.2*(np.abs(fold2)-.8)
ang=np.arctan2(X,Z+190);gola=np.abs(np.hypot(X/1.02,(Z+175+.35*(Y-1450))/1.0)-(92+.28*(Y-1440)))-7;gola=np.maximum(gola,np.maximum(1420-Y,Y-1468-6*np.cos(ang*2)));gola=np.where(Z>-95-.0*Y,np.maximum(gola,30-A),gola)
Tb=np.maximum(np.minimum(Tj,shirt+3),-(Tj+16))
belt=lambda d,w,o:np.maximum(Tb-o,np.abs(d)-w)
sh=belt(A-92-.12*(1250-Y),17,8);sh=np.maximum(sh,960-Y);diag=belt((X*.62+(Y-1180)*.60+(Z+250)*.0),22,11)
cin=np.maximum(np.maximum(smin(Tj,pel,30)-10,-(pel+30)),np.abs(Y-948-.05*Z)-19)
buck=np.minimum(np.maximum(np.maximum(Tb-16,np.abs(A-92-.12*(1250-Y))-22),np.abs(np.abs(Y-1165)-60)-11),np.maximum(np.maximum(Tj-17,np.abs(X)-27),np.abs(Y-936)-22));buck=np.where(Z>-250,buck,99)
pouch=np.maximum(np.maximum(Tb-34,np.abs(X-104)-34),np.abs(Y-1075)-42);pouch=np.where(Z>-260,smax(pouch,-(Tb+5),6),99);flap=np.where(Z>-260,np.maximum(np.maximum(Tb-38,np.abs(X-104)-37),np.abs(Y-1108)-15),99)
bag=smax(ell(p,(150,1010,-505),(118,105,62)),-(ell(p,(150,1010,-505),(100,88,52))),1)+2.2*(np.abs(fold)-.8);bag=smin(ell(p,(150,1010,-505),(112,98,60)),bag,8)+2.*(np.abs(fold2)-.8)
arm_l=np.maximum(ell(p,(-196,1400,-165),(94,74,92))-2,-(ell(p,(-196,1392,-165),(90,70,88))));arm2=np.maximum(ell(p,(-218,1352,-160),(86,70,86))-2,-(ell(p,(-214,1346,-160),(83,66,83))));arm2=np.maximum(arm2,Y-1385)
arm_l=np.maximum(arm_l,1362-Y+.25*(X+196));arm_l=arm_l+1.2*(noise(p,34,3))
neck=np.maximum(cap(q,(0,1420,-160),(0,1530,-128),58,54),Y-1500)
mesh(p,O,h,[(pel,PANO),(boot,BOTA),(cuff,CINTO),(np.minimum(*bst),CINTO),(knee,CINTO),(kn2,JAQ),(jac,JAQ),(lap,JAQ),(gola,JAQ),(shirt,CAM),(neck,PELE),(sh,CINTO),(diag,CINTO),(cin,CINTO),(buck,LATAO),(pouch,JAQ),(flap,CINTO),(bag,CAM),(arm_l,ACO),(arm2,ACO)],8.4)
# ---- lenço ----
h=3.;p,O,N=grid([-190,1405,-345],[190,1545,20],h);X,Y,Z=p;an=np.arctan2(X,Z+158);sc=None
for k,(R,y0,r,tl,ph) in enumerate([(97,1462,29,.10,0),(88,1489,26,-.16,2),(106,1443,25,.22,4)]):
    cy=y0+R*tl*np.sin(an+ph)-13*np.cos(an)+5*np.sin(an*3+ph);RR=np.hypot(X,(Z+158)*1.03);d=RR-R-5*np.sin(an*2+ph)-6*np.cos(an);e=np.hypot(d*.92,(Y-cy)*1.12)-r
    ph2=np.arctan2(Y-cy,d);n=noise((ph2*r*1.0+an*22*(1 if k%2 else -1),an*R*.32,0*X+k*30),(7.,14.,9.),k);e=e*.8+3.6*(np.abs(n)*1.5-1);sc=e if sc is None else smin(sc,e,4)
kn=smin(ell(p,(-92,1462,-95),(26,24,22)),sc,6)+1.5*noise(p,11,1)*np.exp(-((X+92)**2+(Y-1462)**2+(Z+95)**2)/2500)
mesh(p,O,h,[(np.minimum(sc,kn),LENCO)],6.0)
# ---- braços e mãos ----
h=2.5;p,O,N=grid([120,1080,-270],[520,1470,340],h);X,Y,Z=p
SH,EL,WR=(192,1382,-165),(388,1200,-28),(408,1243,172)
up=limb(p,SH,EL,72,54,5.5,1,1.0,24);fo=limb(p,EL,WR,55,41,5.0,2,0.0,20)
slv=smin(smin(up,fo,22),ell(p,(198,1372,-165),(74,80,74)),30);d=np.array(WR,float)-np.array(EL);L=np.linalg.norm(d);d/=L
tf=sum((p[i]-EL[i])*d[i] for i in range(3));slv=smax(slv,tf-L*.70,5);roll=np.maximum(slv-7,np.abs(tf-L*.655)-13)+1.3*noise(p,13,2);roll=np.where(tf>0,roll,99)
elb=np.maximum(ell(p,EL,(66,66,66)),-(np.minimum(up,fo)+2)+0*X);elb=np.maximum(elb,sum((p[i]-EL[i])*np.array([-.55,.8,.2])[i] for i in range(3))-(-18))
skin=limb(p,EL,WR,40,28,0,0);skin=smin(skin,cap(p,(402,1218,60),(404,1240,120),30,24),14)
G0,G1=np.array([358,1240,293.]),np.array([474,1213,168.]);ga=(G1-G0)/np.linalg.norm(G1-G0);upv=np.array([0,1,0.]);upv-=ga*(upv@ga);upv/=np.linalg.norm(upv);bk=np.cross(ga,upv);bk*=np.sign(-bk[2]) # para trás
at=lambda t,a,r:G0+(G1-G0)*t+r*(np.cos(a)*bk+np.sin(a)*upv)
hand=None;skf=None;W=np.array(WR,float)
LGT=(1.0,1.08,1.03,.9)
for i,t in enumerate((.30,.44,.58,.71)):
    k=LGT[i];K=at(t,1.15,46);A1=at(t,2.15,43*k);A2=at(t,3.25,35);A3=at(t,4.35,30)
    m=W+(K-W)*.25
    b=smin(cap(p,m,K,15,13.5),cap(p,K,A1,12.8,10.8),9);b=smin(b,cap(p,A1,A2,10.4,9.3),5);b=smin(b,ell(p,A1,(12.2,12.2,12.2)),3);tip=smin(cap(p,A2,A3,9.0,7.8),ell(p,A2,(10,10,10)),3)
    kk=smin(b,ell(p,K,(14.8,14.8,14.8)),4);hand=kk if hand is None else smin(hand,kk,5.5);skf=tip if skf is None else np.minimum(skf,tip)
palm=smin(cap(p,W-d*6,at(.46,.75,30),29,27),cap(p,at(.32,.55,29),at(.68,.65,29),19,19),16);hand=smin(hand,palm,13)
th=smin(cap(p,W+(at(.2,.2,30)-W)*.35,at(.17,.0,33),18,13),cap(p,at(.17,.0,33),at(.15,-1.15,30),12.5,10.5),6);hand=smin(hand,th,9);skf=np.minimum(skf,cap(p,at(.15,-1.15,30),at(.22,-2.0,28),10,8))
hand=hand+.9*(np.abs(noise(p,7,3))-.8);wst=np.maximum(limb(p,EL,WR,40,28,0,0)-9,np.abs(tf-L*.965)-14);wst=np.where(tf>0,wst,99)
kp=np.min([np.maximum(ell(p,at(t,1.2,52),(13,9,12)),0*X-9) for t in(.30,.44,.58,.71)],0)
br=[np.maximum(skin-7,np.abs(tf-L*c-.10*(Y-1235)*s_)-w) for c,w,s_ in((.80,5,1),(.845,3.4,-1),(.885,4.5,.6))]
mesh(p,O,h,[(skin,PELE),(slv,JAQ),(roll,CAM),(elb,CINTO),(hand,BOTA),(skf,PELE),(wst,CINTO),(kp,LATAO),(br[0],CINTO),(br[1],LATAO),(br[2],LENCO)],5.0)
P,F,n,a,m=parts[-1];parts.append((P*[-1,1,1],F[:,::-1],n*[-1,1,1],a,m))
pickle.dump((parts,MAT),open('body.pkl','wb'))
