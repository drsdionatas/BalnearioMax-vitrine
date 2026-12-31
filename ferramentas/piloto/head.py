# Escultura da cabeça em campo de distância. mm; x direita, y cima, z frente; pupila em (±32,0,0)
import numpy as np
from scipy.interpolate import RBFInterpolator, CubicSpline
from scipy import ndimage as nd
C=np.array([0,8,-86.])
LM=[(0,118,-85),(0,112,-45),(0,97,-16),(0,72,-1),(0,50,7),(0,30,11.5),(0,18,13),(0,4,6.5),(0,-20,6),(0,-43,12.5),(0,-56,14.5),(0,-66,13.5),(0,-83,9.5),(0,-98,14.5),(0,-111,6),(0,-116,-12),(0,-112,-40),
(0,95,-150),(0,50,-181),(0,15,-183),(0,-30,-168),(0,-62,-150),
(20,21,12),(35,23,7.5),(50,17,-6),(60,7,-21),(66,25,-47),(71,50,-72),(60,70,-36),(35,72,-9),(30,50,4.5),(52,50,-14),
(17,1,-1.5),(32,2,-10),(47,0,-15),(56,-2,-22),(30,-20,-2.5),(45,-20,-8),(18,-20,2.5),(52,-25,-12),(62,-18,-31),(69,-10,-56),(71,-5,-82),
(35,-38,-1),(50,-45,-19),(20,-43,8),(60,-46,-44),(28,-66,3.5),(40,-66,-9),(49,-68,-32),(15,-97,11.5),(26,-98,1.5),(15,-111,1.5),(34,-104,-15),(44,-94,-40),(51,-80,-70),(59,-55,-82),(61,-38,-92),
(66,-30,-115),(73,10,-110),(76,45,-95),(74,62,-108),(60,90,-90),(60,40,-150),(50,-30,-150),(40,108,-85)]
P=[]
for p in LM:
    P.append(p)
    if p[0]: P.append((-p[0],p[1],p[2]))
P=np.array(P,float);D=P-C;R=np.linalg.norm(D,axis=1)
rb=RBFInterpolator(D/R[:,None],R,kernel='cubic',smoothing=2e-4,degree=1)
# tabela lat/lon da base
la=np.linspace(-np.pi/2,np.pi/2,181);lo=np.linspace(-np.pi,np.pi,361)
LA,LO=np.meshgrid(la,lo,indexing='ij')
TB=rb(np.stack([np.cos(LA)*np.sin(LO),np.sin(LA),np.cos(LA)*np.cos(LO)],-1).reshape(-1,3)).reshape(LA.shape).astype('f4')
def smin(a,b,k):
    h=np.maximum(k-np.abs(a-b),0)/k;return np.minimum(a,b)-h*h*h*k/6
smax=lambda a,b,k:-smin(-a,-b,k)
def ell(p,c,r,rot=None):
    q=[p[i]-c[i] for i in range(3)]
    if rot is not None:q=[sum(rot[i][j]*q[j] for j in range(3)) for i in range(3)]
    k0=np.sqrt(sum((q[i]/r[i])**2 for i in range(3)));k1=np.sqrt(sum((q[i]/r[i]**2)**2 for i in range(3)))+1e-9
    return k0*(k0-1)/k1
def cap(p,a,b,r1,r2=None):
    r2=r1 if r2 is None else r2;a=np.array(a,'f4');b=np.array(b,'f4');d=b-a
    t=np.clip(sum((p[i]-a[i])*d[i] for i in range(3))/float(d@d),0,1)
    return np.sqrt(sum((p[i]-a[i]-t*d[i])**2 for i in range(3)))-(r1+(r2-r1)*t)
def curve(p,pts,rs,n=18,closed=False):
    pts=np.array(pts,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
    cs=CubicSpline(t,pts);cr=CubicSpline(t,rs,bc_type='natural');u=np.linspace(0,t[-1],n);Q=cs(u);r=np.maximum(cr(u),.05);o=None
    for i in range(n-1):
        d=cap(p,Q[i],Q[i+1],r[i],r[i+1]);o=d if o is None else np.minimum(o,d)
    return o
def box(p,lo_,hi):return tuple(slice(max(0,int((lo_[i]-O[i])/H)),min(N[i],int((hi[i]-O[i])/H)+2)) for i in range(3))
RX=lambda a:[[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]
RY=lambda a:[[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]
RZ=lambda a:[[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]]
def lids(x): # x a partir do centro do olho, + = lateral
    t=np.clip((x+.3)/15.6,-1,1);tilt=.075*x
    up=4.3*np.power(1-np.abs(t+.10*(1-t*t))**2.1,.72)+tilt;dn=-4.4*np.power(1-np.abs(t-.12*(1-t*t))**2.3,.85)+tilt
    return up,dn
def build(h=1.0):
    global H,O,N
    H=h;O=np.array([-96,-190,-200.]);E=np.array([96,128,46.]);N=((E-O)/H).astype(int)+1
    ax=[(O[i]+np.arange(N[i])*H).astype('f4') for i in range(3)]
    X,Y,Z=np.meshgrid(*ax,indexing='ij')
    # assimetria leve: ninguém é simétrico
    Xa=X+1.1*np.exp(-((Y+40)/35)**2)*np.clip((Z+40)/50,0,1)*.8;Ya=Y+X*.012*np.exp(-((Y+60)/40)**2)
    A=np.abs(Xa);p=(A,Ya,Z)
    d=[Xa-C[0],Ya-C[1],Z-C[2]];rr=np.sqrt(sum(q*q for q in d))+1e-6
    lat=np.arcsin(np.clip(d[1]/rr,-1,1));lon=np.arctan2(d[0],d[2])
    f=(rr-nd.map_coordinates(TB,[(lat+np.pi/2)/np.pi*180,(lon+np.pi)/(2*np.pi)*360],order=1,mode='nearest'))*.88
    del lat,lon,rr,d
    # pescoço, trapézio, esternocleido, pomo
    n=ell(p,(0,-150,-96),(49,95,50));n=smin(n,cap(p,(57,-40,-112),(14,-188,-52),11,8),18);n=smin(n,ell(p,(0,-150,-52),(13,17,10)),20);n=smin(n,cap(p,(20,-120,-150),(70,-200,-125),26,34),30)
    f=smin(f,n,22);del n
    def loc(fn,lo_,hi,op):
        s=box(p,lo_,hi);
        # aplica nos dois lados
        q=(A[s],Ya[s],Z[s]);f[s]=op(f[s],fn(q))
    full=lambda y0,y1,z0,z1,xm:((-xm,y0,z0),(xm,y1,z1))
    U=lambda k:lambda a,b:smin(a,b,k)
    S=lambda k:lambda a,b:smax(a,-b,k)
    B=full(-60,40,-30,46,70)
    # arcada e glabela
    loc(lambda q:curve(q,[(6,15,8.5),(20,17.5,7.5),(36,20,2),(50,14.5,-9)],[4.6,5.4,5.0,3.6],14),*B,U(15))
    # nariz
    loc(lambda q:curve(q,[(0,10,3.5),(0,-3,7.2),(0,-17,13.8),(0,-29,20.5)],[6.4,6.0,7.0,8.0],16),*B,U(13))
    loc(lambda q:curve(q,[(5,2,0),(8.5,-14,5),(11,-28,10)],[4.6,6.6,8.0],10),*B,U(14))
    loc(lambda q:ell(q,(0,-33.5,24.3),(10.4,8.8,9.4)),*B,U(11))
    loc(lambda q:ell(q,(3.4,-33.5,28),(4.8,5,4.6)),*B,U(8))
    loc(lambda q:ell(q,(12.4,-35.8,13.4),(6.0,7.2,9.6),RY(.35)),*B,U(9))
    loc(lambda q:cap(q,(0,-41.5,15),(0,-39.5,27),3.6,4.0),*B,U(8))
    loc(lambda q:curve(q,[(8.5,-27.5,22),(9.6,-32,21.5),(9.4,-37.5,22.5)],[.1,.35,.1],10),*B,S(5.5)) # sulco alar
    loc(lambda q:curve(q,[(13.5,-27,13.5),(18.6,-32.5,9),(18.8,-40.5,7.4)],[.1,.5,.4],10),*B,S(5))
    loc(lambda q:ell(q,(6.8,-42.5,19.2),(3.2,4.3,6.0),RY(-.32)),*B,S(3)) # narinas
    # malar, bochecha, sulco nasogeniano
    M=full(-125,38,-100,46,90)
    loc(lambda q:ell(q,(47,-21,-19),(17,9.5,10),RY(-.55)),*M,U(24))
    loc(lambda q:ell(q,(27,-40,-7.5),(11,14,10)),*M,U(15))
    loc(lambda q:curve(q,[(19.5,-37,10.5),(25,-48,8.5),(31.5,-60,4.6),(34,-70,.5)],[.0,.5,.4,.0],14),*M,S(10))
    # filtro e lábios
    loc(lambda q:curve(q,[(4.4,-44,12.8),(5.0,-52,14.2),(5.2,-58,15.6)],[1.5,1.9,2.0],9),*M,U(9))
    loc(lambda q:cap(q,(0,-46,17.9),(0,-56,19.6),1.5,1.7),*M,S(6))
    loc(lambda q:curve(q,[(25.5,-66.6,5.2),(18.5,-64,10.6),(10.5,-61.9,14.2),(4.6,-60.9,15.7),(0,-62,15.6)],[1.0,2.1,2.9,3.4,3.1],16),*M,U(5.5))
    loc(lambda q:curve(q,[(25,-67.8,5),(18,-70.2,9.8),(9.5,-71.9,12.7),(0,-72.2,13.4)],[.9,2.5,3.7,4.0],16),*M,U(5.5))
    loc(lambda q:curve(q,[(28,-67.4,5.2),(20,-66.5,11.3),(11,-66.4,16.3),(4,-67.1,18.9),(0,-66.7,19.2)],[.35,.55,.6,.65,.6],18),*M,S(2.3))
    loc(lambda q:ell(q,(28.6,-67.6,5.2),(1.6,2.1,2.4)),*M,S(8)) # comissura
    loc(lambda q:ell(q,(0,-97.5,4),(15,11,11)),*M,U(20)) # queixo
    loc(lambda q:curve(q,[(30,-105,-16),(43,-95,-42),(51,-79,-70),(56,-55,-86)],[5,6,6.5,5],14),*full(-150,10,-135,20,90),U(24)) # mandíbula
    loc(lambda q:ell(q,(51,-66,-56),(9,22,18)),*full(-140,20,-135,20,90),U(26)) # masseter
    # órbita, pálpebras
    Eb=full(-24,26,-36,20,62)
    loc(lambda q:curve(q,[(17.5,8,3.5),(27,12.0,4.0),(41,11.0,-3),(50,4,-12)],[.6,1.2,.9,.3],12),*Eb,S(11))
    def lid(q):
        x,y,z=q[0]-32,q[1],q[2]+12.6;return np.sqrt(x*x+y*y+z*z)-13.7
    loc(lid,*Eb,U(9))
    s=box(p,*Eb);x=A[s]-32;up,dn=lids(x);y=Ya[s];z=Z[s];f0=f[s]
    er=np.sqrt(x*x+y*y+(z+12.6)**2)
    ap=np.maximum(np.maximum(y-up,dn-y),np.abs(x+.3)-15.5)*.85
    crease=np.sqrt(((y-(up+4.6+.05*x))*.9)**2+np.minimum(0,er-13.2)**2+np.maximum(0,er-15.8)**2)-.25+np.maximum(0,np.abs(x)-14)*.4
    f0=smax(f0,-crease,2.6)
    bag=np.sqrt(((y-(dn-7.5+.02*x*x))*.8)**2+np.maximum(0,er-17)**2)-.2+np.maximum(0,np.abs(x+3)-11)*.35;f0=smax(f0,-bag,2.2)
    f0=smax(f0,-np.maximum(ap,-(z+22)),.9)
    f0=smin(f0,er-11.0,.6) # fundo atrás do globo ocular
    f0=smin(f0,ell((x,y,z),(-15.2,-1.1,-6.6),(2.2,1.9,2.6)),1.2) # carúncula
    f[s]=f0
    # orelha (coordenadas locais: u frente/trás, v cima, w para fora)
    s=box(p,(-96,-45,-130),(96,40,-60))
    a=.42;qx,qy,qz=A[s]-70.5,Ya[s]+4,Z[s]+92;w=qx*np.cos(a)+qz*np.sin(a);u=-(-qx*np.sin(a)+qz*np.cos(a));u,v=u*np.cos(.17)-qy*np.sin(.17)*-1*-1,qy*np.cos(.17)+u*np.sin(.17)
    q=(u,v,w)
    hel=[(-4,-3,5),(-9,9,6),(-6,23,9),(5,30,11.5),(16,24,13),(20,10,13.5),(17,-6,12.5),(10,-18,10.5)]
    e=curve(q,hel,[1.4,2.4,3.0,3.1,2.9,2.7,2.5,2.0],26)
    plate=np.maximum(ell(q,(4,4,7.5),(17,27,40)),np.abs(w-(7.5+.18*u+.004*u*u))-1.5);e=smin(e,plate,3)
    e=smin(e,curve(q,[(6,-15,9),(11,-3,11.5),(9,9,12.5),(4,18,11)],[2.2,2.7,2.7,1.6],12),3.5)
    e=smin(e,curve(q,[(9,9,12.5),(-1,14,9.5)],[2.2,1.4],6),3)
    e=smin(e,ell(q,(1,-22.5,8),(8,9,3.4)),5);e=smin(e,ell(q,(-7,-6,8.5),(3,5.5,3)),3.5);e=smin(e,ell(q,(3.5,-14,9.5),(4.5,3,3)),3)
    e=smax(e,-ell(q,(1,-2,11.5),(7.5,10,6.6)),2.5)
    e=smin(e,ell(q,(2,3,-2),(14,22,7)),5)
    f[s]=smin(f[s],e,4)
    return f,(X,Y,Z),ax
def preview(f,ang=0,pit=0,size=None,light=(-.45,.45,.77)):
    c=(np.array([0,-25,-80.])-O)/H;ca,sa=np.cos(ang),np.sin(ang);cp,sp=np.cos(pit),np.sin(pit)
    R=np.array([[ca,0,sa],[0,1,0],[-sa,0,ca]])@np.array([[1,0,0],[0,cp,-sp],[0,sp,cp]])
    n=int(290/H);g=nd.affine_transform(f,R,offset=c-R@np.array([n*.42,n/2,n/2]),output_shape=(int(n*.84),n,n),order=1,cval=40)
    ins=g<0;ins=ins[:,:,::-1];k=ins.argmax(2);hit=ins.any(2);g=g[:,:,::-1]
    I,J=np.meshgrid(*map(np.arange,k.shape),indexing='ij');k1=np.clip(k-1,0,n-1);a=np.take_along_axis(g,k1[...,None],2)[...,0];b=np.take_along_axis(g,k[...,None],2)[...,0];z=k1+a/(a-b+1e-9)
    G=[nd.map_coordinates(np.gradient(g,axis=i),[I,J,z],order=1) for i in range(3)];nn=np.stack([G[0],G[1],-G[2]],-1);nn/=np.linalg.norm(nn,axis=-1,keepdims=True)+1e-9
    L=np.array(light);L/=np.linalg.norm(L);l=np.clip(nn@L,0,1)*.85+np.clip(nn@np.array([.8,.1,.3]),0,1)*.18+.10*(nn[...,1]*.5+.5);h_=L+np.array([0,0,1]);h_/=np.linalg.norm(h_);l+=np.clip(nn@h_,0,1)**30*.18
    im=np.where(hit,l,.12);return (np.clip(im,0,1)**.4545*255).astype('u1').T[::-1]
if __name__=='__main__':
    import cv2,time;t=time.time();f,_,_=build(1.0);print(f.shape,time.time()-t)
    im=np.hstack([preview(f,a) for a in(0,.6,1.45)]);cv2.imwrite('p.png',cv2.resize(im,None,fx=2.6,fy=2.6,interpolation=cv2.INTER_CUBIC));print(time.time()-t)
