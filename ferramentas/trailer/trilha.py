# Trilha do trailer de 30 s: narração + música e efeitos sintetizados
import re,sys
src=open('instrumentos.py').read();src=re.sub(r"CENAS=\[.*?\n(?=T0=)","CENAS=[('x',720)]\n",src,flags=re.S).replace('cache=True','cache=False');exec(src)
W=720/24;Bt=60/104
CUT=dict(cid=5.5,roda=8.917,side=9.958,rosto=11.25,rampa=14.292,salto=16.125,pouso=21.708,ia=23.333,ib=24.083,ic=24.833,fim=25.625)
MUS=buf();HIT=buf();AMB=buf();MOT=buf();VOZ=buf()
r_,x=wavfile.read('voz/narracao.wav');x=(x if x.ndim==1 else x[:,0]).astype(float)/32768
def fala(a,b,t,g=1.):
    s=x[int((a-.04)*r_):int((b+.10)*r_)].copy();k=int(.012*r_);s[:k]*=np.linspace(0,1,k);s[-k*4:]*=np.linspace(1,0,k*4);s=resample_poly(s,SR,r_)
    s=hp(s,70);s=s-.18*bp(s,90,170,1)+.16*bp(s,2200,4600,1) # limpa: sem saturação, sem reforço de graves
    e=np.sqrt(np.maximum(sosfiltfilt(butter(1,5,'low',fs=SR,output='sos'),s*s),1e-9));al=np.percentile(e,80);s=s*np.clip((al/np.maximum(e,al*.35))**.35,.7,1.45)
    q=np.abs(s)>.06*np.abs(s).max();s=s/np.sqrt(np.mean(s[q]**2))*.175;put(VOZ,s,t,g)
F=[(.1,1.65,.75,'Balneário Camboriú.'),(2.3,3.55,2.75,'Vista para o mar.'),(4.1,5.55,4.0,'Varanda gourmet.'),(6.1,6.55,5.95,'Hoje…'),(7.,8.45,7.05,'só sobrou a areia.'),(9.,9.95,9.12,'Três rodas.'),(10.3,11.25,10.16,'Um sidecar.'),(11.9,12.75,11.55,'E um piloto…'),(13.2,14.75,12.65,'sem plano de saúde.'),(15.4,16.55,17.0,'Tudo que sobe…'),(16.9,17.45,18.95,'desce.'),(18.1,18.85,20.35,'Em teoria.'),(19.4,20.55,26.10,'Balneário Max.'),(21.,22.15,27.32,'Sessenta segundos.'),(22.8,23.55,28.72,'Boa sorte.')]
for a,b,t,_ in F:fala(a,b,t)
# ambiente: vento quente e mar
n=N;t=np.arange(n)/SR;ve=np.stack([bp(rng.normal(size=n),150,900,1)*(.55+.3*np.sin(t*.8+c)+.15*np.sin(t*2.1+c*2)) for c in(0,1)],1);AMB+=ve*np.interp(t,[0,.5,8.8,9.2,16.0,16.3,21.6,21.8,30],[0,.42,.42,.12,.12,.34,.34,.10,.10])[:,None]
# 1. abertura: corda solta e sino grave, solidão
D=38
for k,(m,tt) in enumerate([(50,.35),(57,.95),(53,1.55),(50,2.45),(55,3.05),(53,3.65),(50,4.45),(45,5.0)]):put(MUS,violao(m,3.,.8),tt,.85,(-.25,.25)[k%2])
put(MUS,coro([38,45,50],5.6,.5),.2,.32);put(HIT,impacto(.55,1.2,.3,4.),.05,.55)
put(HIT,reverso(1.1),CUT['cid']-1.1,.5);put(HIT,impacto(1.1,1.25,.9),CUT['cid'],1.05);put(HIT,braam(mid(D-0),2.6,1.),CUT['cid']+.02,.85)
def trovao(t,g=1.):
    n=int(3.2*SR);u=np.arange(n)/SR;s=np.stack([lp(rng.normal(size=n),130)*7*np.exp(-u/.9)+bp(rng.normal(size=n),200,2600,1)*np.exp(-u/.13)*1.4 for _ in(0,1)],1);put(HIT,np.tanh(s)*.8,t,g)
trovao(CUT['cid']+30/24+.05,.7)
# 2. três golpes secos com braam subindo
for c,m in(('roda',0),('side',3),('rosto',5)):put(HIT,impacto(1.05,1.05,.8,2.6),CUT[c],1.05);put(HIT,braam(mid(D+m),.55 if c!='rosto' else 1.5,.95,3300),CUT[c]+.01,.72);put(HIT,vento(.4),CUT[c]-.2,.6)
q=Bt/4;tt=CUT['roda'];k=0
while tt<CUT['rampa']-.05:
    nt=[D+12,D+12,D+15,D+12,D+19,D+12,D+15,D+20][k%8];put(MUS,arco(nt,q*.9,.55+.25*(k%4==0)),tt,.55+.02*k/4,-.3);tt+=q;k+=1
# 3. corrida para a rampa: percussão + riser
a=CUT['rampa'];d=CUT['salto']-a;put(HIT,impacto(.95,1.,.7,2.),a,.9);put(HIT,subida(d,mid(38),mid(77)),a,1.0);tt=a;k=0
while tt<CUT['salto']-.02:
    v=.45+.55*k/26;put(MUS,taiko(v,62 if k%4==0 else 88),tt,.85*v,(-.3,.3)[k%2]);put(MUS,caixa(v),tt,.5*v);put(MUS,arco(D+12+[0,3,7,12][k%4],.09,.9),tt,.7,.2);tt+=max(.055,.125-.003*k);k+=1
def motor(a,b,f0,f1,g,curva=1.):
    n=int((b-a)*SR);u=np.linspace(0,1,n)**curva;f=f0+(f1-f0)*u;ph=2*np.pi*np.cumsum(f)/SR;s=np.tanh(2.8*(np.sin(ph)+.7*np.sin(2*ph+.4)+.5*np.sin(.5*ph)+.35*np.sin(3.02*ph)+.25*rng.normal(size=n)*np.abs(np.sin(ph*.5))**3));s=lp(s,1500)+.5*bp(s,300,2600,1);k=int(.03*SR);s[:k]*=np.linspace(0,1,k);s[-k:]*=np.linspace(1,0,k);put(MOT,s*.5,a,g)
motor(8.92,9.96,58,66,.6);motor(9.96,11.25,60,72,.6);motor(11.25,14.29,48,44,.28);motor(a,CUT['salto'],70,152,.95,1.3)
# 4. no ar: tudo some. Motor esticado, coração, corda aguda
s=CUT['salto'];put(HIT,np.stack([queda(150,26,.45,2.8)*np.exp(-t_(2.8)/1.)]*2,1),s,.95);motor(s,s+1.1,150,30,.5,.45)
def coracao(t,g):put(HIT,np.stack([lp(queda(92,42,.03,.5)*np.exp(-t_(.5)/.09),190)]*2,1),t,g*1.7);put(HIT,np.stack([lp(queda(80,38,.03,.5)*np.exp(-t_(.5)/.075),165)]*2,1),t+.27,g*1.2)
for k,c in enumerate((16.75,18.0,19.6,20.0+1.3)):coracao(c,.8+.05*k)
n=int(5.4*SR);u=np.arange(n)/SR;put(MUS,np.stack([(sen(mid(86)*(1+.0015*np.sin(u*5+c)),n)*.5+sen(mid(93)*(1+.001*np.sin(u*4+c)),n)*.25)*np.interp(u,[0,.8,4.4,5.4],[0,.12,.16,0]) for c in(0,1)],1),s+.1,.8);put(MUS,coro([50,57,62],4.2,.5),s+.5,.42);put(HIT,vento(2.6,180,900),s+.5,.5);put(HIT,vento(2.4,200,1300),s+2.9,.5)
put(HIT,reverso(1.),CUT['pouso']-1.0,.8)
# 5. pouso e explosão da música
p=CUT['pouso'];put(HIT,impacto(1.35,1.4,1.),p,1.25);put(HIT,braam(mid(D),1.6,1.1,3400),p+.01,.95);put(MUS,prato(),p,.6);motor(p+.15,CUT['ia'],55,120,.8,.7)
s16=Bt/4;tt=p;k=0;A=[1,0,.3,.7,0,.35,.9,0,1,.3,0,.7,.8,.35,.75,.6];R=[D,D,D-4,D-2]
while tt<CUT['fim']+.02:
    b=k%16;r=R[(k//8)%4]
    if A[b]:put(MUS,taiko(A[b],58 if b%8==0 else 78),tt,1.05*A[b],(-.4,.35,.1,-.15)[k%4])
    if b%4==0:put(MUS,bumbo(),tt,.85)
    if b in(4,12):put(MUS,caixa(1.),tt,.8)
    put(MUS,arco(r+12+[0,0,12,0,15,0,12,7][k%8],s16*.95,.95),tt,.85,-.3);put(MUS,arco(r+24+[0,0,12,0,15,0,12,7][k%8],s16*.9,.7),tt,.45,.35)
    if k%2==0:put(MUS,baixo(r-12,s16*1.8,1.),tt,.7)
    if b in(0,6,12):put(MUS,metais([r+12,r+19,r+24,r+27],s16*1.8,.95),tt,.62)
    tt+=s16;k+=1
for c in('ia','ib','ic'):put(HIT,impacto(.6,.8,.5,1.6),CUT[c],.75);put(HIT,vento(.36),CUT[c]-.18,.7);motor(CUT[c],CUT[c]+.76,100+8*'ia ib ic'.index(c),140+6*'ia ib ic'.index(c),.8)
trovao(CUT['ia']+.12,.6)
# 6. título
f=CUT['fim'];put(HIT,impacto(1.1,1.4,.8,5.),f,.95);put(HIT,braam(mid(D-0),2.9,1.1),f+.01,.62);put(MUS,coro([38,50,57,62],3.2,.7),f+.1,.55);motor(f,f+3.2,120,46,.26,.5);put(HIT,impacto(.9,1.2,.7,2.5),29.42,.75)
ev=seguidor(np.abs(VOZ[:,0]),.03,.25);du=1/(1+np.clip(ev/.07,0,1)*2.4);du2=1/(1+np.clip(ev/.06,0,1)*3.4)
VR=rev(VOZ,SALA)*.05+rev(VOZ,HALL)*.022;MUS=MUS+.5*hp(MUS,850,1);HIT=HIT+.3*hp(HIT,850,1);MU=MUS+rev(MUS,HALL)*.10
mix=MU*(.40*du)[:,None]+HIT*(.27*du2)[:,None]+AMB*(.9*du2)[:,None]+(MOT+rev(MOT,SALA)*.05)*(.30*du)[:,None]+(VOZ+VR)*.98
mix=mix-.45*lp(mix,75,1);mix=hp(mix,32)[:int(30*SR)]
from scipy.ndimage import minimum_filter1d,uniform_filter1d
def lim(x,teto=.80): # limitador com antecipação e ganho suave: não deforma os graves
    w=int(.020*SR);g=np.minimum(1,teto/np.maximum(np.abs(x).max(1),1e-9));g=minimum_filter1d(g,2*w+1);g=uniform_filter1d(uniform_filter1d(g,w),w);print('redução máx do limitador: %.1f dB'%(20*np.log10(g.min())));return x*g[:,None]
mix=lim(mix*1.0);e=int(.45*SR);mix[-e:]*=np.linspace(1,0,e)[:,None]**1.3
print('pico',np.abs(mix).max());wavfile.write('trilha.wav',SR,(mix*32767).astype('<i2'))
import json;json.dump([[t,t+(b-a),x_] for a,b,t,x_ in F],open('falas.json','w'),ensure_ascii=False)
rm=lambda z,a,b:20*np.log10(np.sqrt(np.mean(z[int(a*SR):int(b*SR)]**2))+1e-9)
for a,b,t,x_ in F:v=(VOZ+VR)*.98;d=t+b-a;print(f'{t:5.2f}-{d:5.2f} voz {rm(v,t,d):5.1f} fundo {rm((MU*(.40*du)[:,None]+HIT*(.27*du2)[:,None]+AMB*(.9*du2)[:,None]+MOT*(.30*du)[:,None]),t,d):5.1f}',x_)
