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
