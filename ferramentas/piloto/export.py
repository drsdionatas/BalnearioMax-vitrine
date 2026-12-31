import numpy as np,pickle,gzip,base64,struct
import head as Hd
from scipy import ndimage as nd
from scipy.spatial import cKDTree
rs=np.random.default_rng(5);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
H=pickle.load(open('head.pkl','rb'));parts,MAT=pickle.load(open('body.pkl','rb'))
def cluster(P,F,N,C,K,cell):
    key=np.round(P/cell).astype(np.int64);_,first,inv,cnt=np.unique(key,axis=0,return_index=True,return_inverse=True,return_counts=True);inv=inv.ravel()
    av=lambda A:np.stack([np.bincount(inv,A[:,i])/cnt for i in range(A.shape[1])],-1)
    n=av(N);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;k=av(K);k[:,2]=K[first,2];F=inv[F];F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])];return av(P),F,n,av(C),k
def order(P,F,N,C,K):
    c=P[F].mean(1);q=((c-c.min(0))/(np.ptp(c,axis=0).max()+1e-9)*1023).astype(int);m=np.zeros(len(F),np.int64)
    for b in range(10):
        for i in range(3):m|=((q[:,i]>>b)&1).astype(np.int64)<<(3*b+i)
    F=F[np.argsort(m)];_,fi=np.unique(F.ravel(),return_index=True);o=F.ravel()[np.sort(fi)];mp=np.zeros(len(P),int);mp[o]=np.arange(len(o));return P[o],mp[F],N[o],C[o],K[o]
def pack(P,F,N,C,K):
    P,F,N,C,K=order(P,F,N,C,K);lo=P.min(0);sc=np.ptp(P,axis=0).max()/65535;p=np.round((P-lo)/sc).astype(np.int64);d=np.diff(p,axis=0,prepend=0);z=((d<<1)^(d>>63)).astype('<u4')&0x1ffff
    f=F.ravel();hw=np.maximum.accumulate(np.r_[-1,f[:-1]])+1;df=(hw-f).astype('<u4')
    pl=lambda a,b:b''.join(((a>>(8*i))&255).astype('u1').tobytes() for i in range(b))
    body=struct.pack('<II4f',len(P),len(f),*lo,sc)+b''.join(pl(z[:,i],3) for i in range(3))+pl(df,3)
    body+=b''.join(np.round(N[:,i]*127).astype('i1').tobytes() for i in range(3))+b''.join(np.round(np.sqrt(np.clip(C[:,i],0,1))*255).astype('u1').tobytes() for i in range(3))+b''.join(np.round(np.clip(K[:,i],0,1)*255).astype('u1').tobytes() for i in range(2))+K[:,2].astype('u1').tobytes()
    return body
# corpo
def side(P,F,n,a,m):
    G=np.c_[P[:,0],P[:,1],-P[:,2]]/1000;NN=np.c_[n[:,0],n[:,1],-n[:,2]];col=np.array([q[0] for q in MAT])[m];ro=np.array([q[1] for q in MAT])[m];ty=np.array([q[2] for q in MAT])[m]
    col=col*(.38+.62*a)[:,None];return G,NN,col,ro,ty
out=[];low=[]
tr,sc,ar,_=parts
for k,q in enumerate((tr,sc,ar)):
    G,NN,col,ro,ty=side(*q);w=np.zeros(len(G))
    if k==2:
        g=q[0];SH,EL,WR=[np.array(x,float) for x in((192,1382,-165),(388,1200,-28),(408,1243,172))]
        t1=np.clip(((g-SH)@(EL-SH))/((EL-SH)@(EL-SH)),0,1);t2=np.clip(((g-EL)@(WR-EL))/((WR-EL)@(WR-EL)),0,1);w=np.where(t2>0,.42+.58*ss(0,1,t2),.42*ss(.1,1,t1)*(t1))
        w=.42*t1*t1*(3-2*t1)*(t2<=0)+(t2>0)*(.42+.58*t2*t2*(3-2*t2))
    K=np.c_[ro,w,ty];M=(G,q[1],NN,col,K);out.append(pack(*M));low.append(pack(*cluster(*M,.021 if k<2 else .015)))
# cabeça
V,F,N,A=H['V'],H['F'],H['N'],H['A'];V0=V.copy();G=np.c_[V[:,0],V[:,1]+16.5,-(V[:,2]+76)]/1000;NN=np.c_[N[:,0],N[:,1],-N[:,2]]
ax=np.abs(V[:,0])-32;er=np.sqrt(ax**2+V[:,1]**2+(V[:,2]+12.6)**2);up,dn=Hd.lids(ax)
bl=ss(17.5,14.6,er)*ss(up+6.5,up+.8,V[:,1])*(V[:,1]>(up+dn)/2)*ss(17.5,14.5,np.abs(ax))
skin=np.array([.335,.200,.140])*np.ones((len(V),1));ear=ss(64,72,np.abs(V[:,0]))*ss(-55,-70,V[:,2]);skin=skin*(1-ear[:,None])+np.array([.36,.17,.12])*ear[:,None]
hairy=np.clip(ss(56,70,V[:,1])+ss(-55,-75,V[:,2])*ss(-62,-48,V[:,1]),0,1)*(1-ear);hairy=np.maximum(hairy,ss(50,60,np.abs(V[:,0]))*ss(4,14,V[:,1])*ss(-42,-54,V[:,2])*(1-ear));skin=skin*(1-.82*hairy[:,None]);skin*=(.35+.65*A)[:,None]
M=(G,F,NN,skin,np.c_[np.full(len(V),.55),bl,np.full(len(V),11)]);out.append(pack(*M));low.append(pack(*cluster(*M,.0085)))
# ---- fios ----
f,_,_=Hd.build(1.4);O,h=Hd.O,Hd.H;gr=[nd.gaussian_filter(q,1.2) for q in np.gradient(f,h)];S=lambda V_,p:nd.map_coordinates(V_,((p-O)/h).T,order=1,mode='nearest')
def nr(p):n=np.stack([S(g,p) for g in gr],-1);return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
tri=V0[F];ar_=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)
def roots(n,wf):
    c=tri.mean(1);w=ar_*wf(c);i=rs.choice(len(F),n,p=w/w.sum());b=rs.dirichlet((1,1,1),n);return (tri[i]*b[...,None]).sum(1)
strands=[]  # (pontos Nx5x3, largura mm, cor, tipo)
line=lambda c:67-.0035*c[:,0]**2+3*np.cos(c[:,0]*.13)
topw=lambda c:ss(0,7,c[:,1]-line(c))*ss(66,56,np.abs(c[:,0]))*(c[:,2]>-150)
def grow(P,D,L,clear,seg=5,cl=None):
    n=nr(P);pts=[P-n*1.0];p=P.copy();d=D.copy()
    for i in range(1,seg):
        st=(L/(seg-1))[:,None];p=p+d*st;fv=S(f,p);nn=nr(p);need=clear*(i/(seg-1))**.6+.4;p=p+nn*np.maximum(0,need-fv)[:,None];pts.append(p.copy());d=d+np.array([0,-.10,-.05])+rs.normal(0,.05,d.shape);d/=np.linalg.norm(d,axis=1,keepdims=True)
    q=np.stack(pts,1)
    if cl is not None:
        kc,am=cl;t=(np.arange(seg)/(seg-1))**1.4;q=q+(q[kc]-q)*(am*t)[None,:,None]*1.0
    return q
n=5200;P=roots(n,topw);nn=nr(P);sweep=np.c_[P[:,0]*.010,np.full(n,.55),np.full(n,-1.15)];sw=sweep+nn*.75+rs.normal(0,.13,(n,3))+np.c_[np.sin(P[:,0]*.16+P[:,2]*.05)*.28,0*P[:,0],0*P[:,0]];sw/=np.linalg.norm(sw,axis=1,keepdims=True)
L=rs.uniform(38,66,n)*(.55+.45*ss(0,30,P[:,1]-line(P)));cen=rs.choice(n,230,replace=False);kc=cen[cKDTree(P[cen]).query(P)[1]];strands.append((grow(P,sw,L,rs.uniform(3,15,n),6,(kc,.62)),rs.uniform(.65,1.15,n),0))
def shortw(c):
    a=np.abs(c[:,0]);return np.where((ss(0,3,c[:,1]-line(c))>0)&(a<54),0,1)*np.where(c[:,2]>-62,ss(0,10,c[:,1]-line(c)),1)*np.clip(ss(-58,-46,c[:,1]+.25*np.maximum(0,-c[:,2]-110)*0)+0,0,1)*ss(-44,-54,c[:,2]-np.where(c[:,1]>28,12,0))*(np.hypot(c[:,2]+92,c[:,1]+4)>30)*(np.abs(c[:,0])<76.5)
n=9500;P=roots(n,shortw);nn=nr(P);D=nn*.6+np.array([0,-.75,-.55])+rs.normal(0,.16,(n,3));D/=np.linalg.norm(D,axis=1,keepdims=True);strands.append((grow(P,D,rs.uniform(6,13,n)*(.55+.45*ss(-40,40,P[:,1])),rs.uniform(1,2.6,n),4),rs.uniform(.6,.95,n),0))
# sobrancelha, cílios, barba curta
def bro(c):
    a=np.abs(c[:,0]);y=18.6+.17*(a-10)-.0062*np.clip(a-20,0,99)**2;return ss(8,13,a)*ss(54,45,a)*np.exp(-((c[:,1]-y)/(3.5-.045*np.clip(a-10,0,50)))**2)*(c[:,2]>-30)
n=900;P=roots(n,bro);s=np.sign(P[:,0]);a=np.abs(P[:,0]);an=.95-.030*(a-10);D=np.c_[s*np.cos(an),np.sin(an),0*a]+nr(P)*.45+rs.normal(0,.12,(n,3));D/=np.linalg.norm(D,axis=1,keepdims=True);strands.append((grow(P,D,rs.uniform(5.5,9.5,n),rs.uniform(.7,1.7,n),4),rs.uniform(.30,.46,n),1))
def bea(c):
    a=np.abs(c[:,0]);y=c[:,1];w=ss(-36,-56,y+.10*a)*ss(-121,-112,y)*(1-ss(-60,-58,y)*0);lip=(a<27)&(y>-77.5+.0105*a*a)&(y<-55);w=w*(~lip)*(1-.8*ss(9,15,a)*ss(-62,-54,y)*ss(44,36,a))
    m=ss(-44,-47,y)*ss(-60.5,-57,y)*(a<23);return (np.clip(w+m,0,1)*(c[:,2]>-80)+ss(57,63,a)*ss(5,-10,y)*ss(-86,-74,c[:,2])*(c[:,2]<-45))
n=2600;P=roots(n,bea);D=nr(P)*.7+np.array([0,-1,.0])+np.c_[np.sign(P[:,0])*.12,0*P[:,0],0*P[:,0]]+rs.normal(0,.3,(n,3));D/=np.linalg.norm(D,axis=1,keepdims=True);strands.append((grow(P,D,rs.uniform(1.6,3.8,n),rs.uniform(.6,1.8,n),3),rs.uniform(.28,.42,n),2))
for s in(-1,1):
    for upq,n in((1,80),(0,34)):
        x=rs.uniform(-14,14.5,n);u_,d_=Hd.lids(x);y=(u_ if upq else d_)+rs.normal(0,.15,n);z=-12.6+np.sqrt(np.maximum(20,13.9**2-x**2-y**2));P=np.c_[x,y,z];Lh=(rs.uniform(4.2,6.6,n) if upq else rs.uniform(2.,3.2,n))*(1-.35*(np.abs(x)/15)**2);c=[]
        for i in range(5):
            t=i/4;c.append(P+np.c_[x*.030*Lh*t,(1 if upq else -1)*Lh*(.16*t+.62*t*t),Lh*(.95*t-.38*t*t)])
        q=np.stack(c,1);q[...,0]=(q[...,0]+32)*s;strands.append((q,rs.uniform(.13,.2,n),3 if upq else 4))
hb=b''
hb+=struct.pack('<I',len(strands))
for q,w,k in strands:
    g=np.stack([q[...,0],q[...,1]+16.5,-(q[...,2]+76)],-1);n_,sg=q.shape[:2];hb+=struct.pack('<III',n_,sg,k)+np.round(g*100).astype('<i2').tobytes()+np.round(w*100).astype('u1').tobytes()
PV=[]
for k,q in enumerate(pickle.load(open('povo.pkl','rb'))):
    P,F_,n_,a_,m=q;cor=np.array([[.13,.11,.09],[.05,.04,.035],[1,1,1],[.95,.9,.8],[.07,.05,.04],[.4,.35,.3],[[.55,.51,.44],[.33,.18,.11],[.50,.46,.39]][k],[.45,.4,.35],[.4,.3,.15]])[m]*(.4+.6*a_)[:,None]
    PV.append(pack(np.c_[P[:,0],P[:,1],-P[:,2]]/1000,F_,np.c_[n_[:,0],n_[:,1],-n_[:,2]],cor,np.c_[np.full(len(P),.9),np.where((m==2)|(m==3)|(m==7),0,1),np.full(len(P),3)]))
secs=out+low+[hb]+PV;blob=struct.pack('<I',len(secs))+b''.join(struct.pack('<I',len(s)) for s in secs)+b''.join(secs)
z=gzip.compress(blob,9);open('../../jogar/piloto_malha.js','w').write('// Malha esculpida do piloto (corpo, lenço, braço, cabeça, versões leves, fios), gzip+base64\nexport default "'+base64.b64encode(z).decode()+'"\n')
print(len(blob),len(z),[len(s) for s in secs])
