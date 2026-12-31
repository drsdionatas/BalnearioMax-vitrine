# Trilha do trailer de 30 s: narração + música e efeitos sintetizados
import re,sys
src=open('instrumentos.py').read();src=re.sub(r"CENAS=\[.*?\n(?=T0=)","CENAS=[('x',720)]\n",src,flags=re.S).replace('cache=True','cache=False');exec(src)
W=720/24;Bt=60/104
CUT=dict(cid=5.0417,roda=8.2083,side=9.25,rosto=10.5417,rampa=12.875,salto=14.7083,pouso=20.2917,ia=21.6667,ib=22.4167,ic=23.1667,fim=23.9583);G1=25.4583;G2=28.8333
MUS=buf();HIT=buf();AMB=buf();MOT=buf();VOZ=buf()
r_,x=wavfile.read('voz/narracao.wav');x=(x if x.ndim==1 else x[:,0]).astype(float)/32768
def fala(a,b,t,g=1.):
    s=x[int((a-.04)*r_):int((b+.10)*r_)].copy();k=int(.012*r_);s[:k]*=np.linspace(0,1,k);s[-k*8:]*=np.linspace(1,0,k*8);s=resample_poly(s,SR,r_)
    s=hp(s,70);s=s-.18*bp(s,90,170,1)+.16*bp(s,2200,4600,1) # limpa: sem saturação, sem reforço de graves
    e=np.sqrt(np.maximum(sosfiltfilt(butter(1,5,'low',fs=SR,output='sos'),s*s),1e-9));al=np.percentile(e,80);s=s*np.clip((al/np.maximum(e,al*.35))**.35,.7,1.45)
    q=np.abs(s)>.06*np.abs(s).max();s=s/np.sqrt(np.mean(s[q]**2))*.175;put(VOZ,s,t,g)
F=[(0.065, 4.139, 0.8, 'a'), (4.88, 6.852, 5.38, 'b'), (7.657, 12.287, 8.24, 'c'), (12.935, 14.769, 15.7, 'd'), (15.065, 15.787, 18.8, 'e'), (16.454, 17.824, 24.02, 'f'), (17.963, 19.148, 26.42, 'g'), (19.519, 20.398, 27.76, 'h')]
LEG=[(0.093, 1.389, 'Balneário Camboriú.'), (1.944, 2.824, 'Vista para o mar.'), (3.056, 4.12, 'Varanda gourmet.'), (4.907, 5.556, 'Hoje…'), (5.648, 6.806, 'só sobrou a areia.'), (7.685, 8.704, 'Três rodas.'), (8.796, 9.769, 'Um sidecar.'), (10.0, 10.787, 'E um piloto…'), (10.833, 12.222, 'sem plano de saúde.'), (12.963, 13.935, 'Tudo que sobe…'), (14.167, 14.741, 'desce.'), (15.093, 15.787, 'Em teoria.'), (16.481, 17.778, 'Balneário Max.'), (17.981, 19.12, 'Sessenta segundos.'), (19.537, 20.389, 'Boa sorte.')]
for a,b,t,_ in F:fala(a,b,t)
# ambiente: vento quente e mar
n=N;t=np.arange(n)/SR;ve=np.stack([bp(rng.normal(size=n),150,900,1)*(.55+.3*np.sin(t*.8+c)+.15*np.sin(t*2.1+c*2)) for c in(0,1)],1);AMB+=ve*np.interp(t,[0,.5,8.3,8.7,14.6,14.9,20.2,20.4,23.9,24.0,25.2,25.35,30],[0,.42,.42,.12,.12,.34,.34,.10,.10,.30,.34,0,0])[:,None]
# 1. abertura: corda solta e sino grave, solidão
D=38
for k,(m,tt) in enumerate([(50,.35),(57,.95),(53,1.55),(50,2.45),(55,3.05),(53,3.65),(50,4.45),(45,5.0)]):put(MUS,violao(m,3.,.8),tt,.85,(-.25,.25)[k%2])
put(MUS,coro([38,45,50],4.6,.5),.2,.32);put(HIT,impacto(.55,1.2,.3,4.),.05,.55)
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
motor(CUT['roda'],CUT['side'],58,66,.6);motor(CUT['side'],CUT['rosto'],60,72,.6);motor(CUT['rosto'],CUT['rampa'],48,44,.28);motor(a,CUT['salto'],70,152,.95,1.3)
# 4. no ar: tudo some. Motor esticado, coração, corda aguda
s=CUT['salto'];put(HIT,np.stack([queda(150,26,.45,2.8)*np.exp(-t_(2.8)/1.)]*2,1),s,.95);motor(s,s+1.1,150,30,.5,.45)
def coracao(t,g):put(HIT,np.stack([lp(queda(92,42,.03,.5)*np.exp(-t_(.5)/.09),190)]*2,1),t,g*1.7);put(HIT,np.stack([lp(queda(80,38,.03,.5)*np.exp(-t_(.5)/.075),165)]*2,1),t+.27,g*1.2)
for k,c in enumerate((s+.35,s+3.05,s+3.6,s+4.75)):coracao(c,.8+.05*k)
n=int(5.4*SR);u=np.arange(n)/SR;put(MUS,np.stack([(sen(mid(86)*(1+.0015*np.sin(u*5+c)),n)*.5+sen(mid(93)*(1+.001*np.sin(u*4+c)),n)*.25)*np.interp(u,[0,.8,4.4,5.4],[0,.12,.16,0]) for c in(0,1)],1),s+.1,.8);put(MUS,coro([50,57,62],4.2,.5),s+.5,.42);put(HIT,vento(2.6,180,900),s+.5,.5);put(HIT,vento(2.4,200,1300),s+2.9,.5)
put(HIT,reverso(1.),CUT['pouso']-1.0,.8)
# 5. pouso e explosão da música
p=CUT['pouso'];put(HIT,impacto(1.35,1.4,1.),p,1.25);put(HIT,braam(mid(D),1.6,1.1,3400),p+.01,.95);put(MUS,prato(),p,.6);motor(p+.15,CUT['ia'],55,120,.8,.7)
s16=Bt/4;tt=p;k=0;A=[1,0,.3,.7,0,.35,.9,0,1,.3,0,.7,.8,.35,.75,.6];R=[D,D,D-4,D-2]
while tt<CUT['fim']-.06:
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
# 6. final: corte seco, voz no silêncio, golpe com o título; depois o golpe final
FIN=buf()
def golpe(k=1.,grave=0.,cauda=5.):
    t=t_(cauda);n=len(t);w=rng.normal(size=(n,2));o=np.zeros((n,2))
    o+=(bp(w,2500,9000)*np.exp(-t/.010)[:,None]*2.2+bp(w,900,3200)*np.exp(-t/.045)[:,None]*2.0) # estalo
    ph=np.cumsum(52+150*np.exp(-t/.030))/SR;o+=(np.sin(2*np.pi*ph)*np.exp(-t/.20)*1.5)[:,None] # soco
    ph=np.cumsum(33-grave+34*np.exp(-t/.40))/SR;o+=(np.sin(2*np.pi*ph)*np.exp(-t/1.15)*np.minimum(t/.012,1)*.95)[:,None] # subgrave limpo, caindo
    o+=bp(w,85,260)*np.exp(-t/.38)[:,None]*2.4+bp(w,260,800)*np.exp(-t/.16)[:,None]*1.6 # corpo, o que se ouve no celular
    for f,g,tau,p in((61,.55,1.,-.2),(97,.5,.8,.25),(173,.42,.6,-.4),(311,.30,.45,.45)):m=metal(f,cauda)*np.exp(-t/tau)*g*1.9;o+=np.stack([m*(1-p),m*(1+p)],1)
    for _ in range(90): # estilhaços caindo
        a=int((.05+rng.gamma(1.6,.28))*SR);L=int(.03*SR)
        if a+L<n:g=bp(rng.normal(size=L),1200+2500*rng.random(),7000,1)*np.exp(-np.arange(L)/SR/.006)*.5*np.exp(-a/SR/.7);p=rng.random();o[a:a+L]+=np.stack([g*p,g*(1-p)],1)
    return (o+rev(hp(o,90),CAT)*.42+rev(hp(o,160),HALL)*.20)*k
for m_,p_ in((38,-.2),(38,.2)):put(MUS,arco(m_,1.3,.22,False),CUT['fim']+.05,.0,p_)
f=CUT['fim'];put(FIN,impacto(.45,.8,.3,1.4)*np.linspace(1,0,int(1.4*SR))[:,None],f,.30) # a música é cortada
def cor2(t,g):put(FIN,np.stack([lp(queda(92,42,.03,.5)*np.exp(-t_(.5)/.09),190)]*2,1),t,g);put(FIN,np.stack([lp(queda(80,38,.03,.5)*np.exp(-t_(.5)/.075),165)]*2,1),t+.25,g*.7)
cor2(f+.42,.35)
rv=reverso(.85);put(FIN,rv,G1-.97,.34);put(FIN,subida(.85,mid(50),mid(74)),G1-.97,.20) # sucção que para 0,12 s antes
put(FIN,golpe(1.,0.,4.5),G1,.62)
for d_,v,f_,p in((0,1.,54,0),(.016,.9,66,-.5),(.029,.85,78,.5)):put(FIN,taiko(v,f_,1.4),G1+d_,.42,p)
put(FIN,metais([38,45,50,53,57,62],1.5,1.),G1+.005,.50);put(FIN,braam(mid(38),1.7,.8,3600),G1+.01,.34);put(FIN,coro([50,57,62,65],2.4,.8),G1+.05,.36);put(FIN,prato(3.),G1,.30)
# cama viva sob a voz: ostinato e tambor longe
tt=G1+Bt;k=0
while tt<G2-.62:put(FIN,arco(38+12+[0,0,3,0,7,0,3,0][k%8],s16*.95,.7),tt,.20,-.3);k%4==0 and put(FIN,taiko(.7,60),tt,.20);tt+=s16;k+=1
rv=reverso(.62);put(FIN,rv,G2-.70,.36);put(FIN,subida(.62,mid(50),mid(81)),G2-.70,.22)
put(FIN,golpe(1.15,2.5,4.),G2,.70)
for d_,v,f_,p in((0,1.,48,0),(.014,1.,58,-.6),(.026,.95,70,.6),(.04,.9,86,0)):put(FIN,taiko(v,f_,1.4),G2+d_,.46,p)
put(FIN,metais([26,38,45,50,57,62,69],.55,1.),G2+.005,.55);put(FIN,braam(mid(26),.8,.8,4200),G2+.01,.36);put(FIN,prato(3.),G2,.34)
ev=seguidor(np.abs(VOZ[:,0]),.03,.25);du=1/(1+np.clip(ev/.07,0,1)*2.4);du2=1/(1+np.clip(ev/.06,0,1)*3.4)
VR=rev(VOZ,SALA)*.05+rev(VOZ,HALL)*.022;MUS=MUS+.5*hp(MUS,850,1);HIT=HIT+.3*hp(HIT,850,1);MU=MUS+rev(MUS,HALL)*.10
gate=np.ones(N);a_=int((CUT['fim']-.02)*SR);gate[a_:a_+int(.10*SR)]=np.linspace(1,0,int(.10*SR));gate[a_+int(.10*SR):]=0;MU=MU*gate[:,None];HIT=HIT*gate[:,None];MOT=MOT*gate[:,None]
fd=1/(1+np.clip(ev/.07,0,1)*1.3)
mix=FIN*(.74*fd)[:,None]+MU*(.30*du)[:,None]+HIT*(.215*du2)[:,None]+AMB*(.8*du2)[:,None]+(MOT+rev(MOT,SALA)*.05)*(.22*du)[:,None]+(VOZ+VR)*.90
mix=mix-.25*lp(mix,60,1);mix=hp(mix,32)[:int(30*SR)]
from scipy.ndimage import minimum_filter1d,uniform_filter1d
def lim(x,teto=.84): # limitador com antecipação e ganho suave: não deforma os graves
    w=int(.020*SR);g=np.minimum(1,teto/np.maximum(np.abs(x).max(1),1e-9));g=minimum_filter1d(g,2*w+1);g=uniform_filter1d(uniform_filter1d(g,w),w);print('redução máx do limitador: %.1f dB'%(20*np.log10(g.min())));return x*g[:,None]
mix=lim(mix*1.0);e=int(.35*SR);mix[-e:]*=np.linspace(1,0,e)[:,None]**1.3
print('pico',np.abs(mix).max());wavfile.write('trilha.wav',SR,(mix*32767).astype('<i2'))
import json;json.dump([[a+dl,b+dl,x_] for a,b,x_ in LEG for dl in [next(t-p for p,q_,t,_ in F if p-.01<=a<q_)]],open('falas.json','w'),ensure_ascii=False)
rm=lambda z,a,b:20*np.log10(np.sqrt(np.mean(z[int(a*SR):int(b*SR)]**2))+1e-9)
for a,b,t,x_ in F:v=(VOZ+VR)*.98;d=t+b-a;print(f'{t:5.2f}-{d:5.2f} voz {rm(v,t,d):5.1f} fundo {rm((MU*(.40*du)[:,None]+HIT*(.27*du2)[:,None]+AMB*(.9*du2)[:,None]+MOT*(.30*du)[:,None]),t,d):5.1f}',x_)

for q0 in np.arange(23.5,30,.25):print(f'{q0:.2f}:{rm(mix,q0,q0+.25):.0f}',end=' ')
print('\npicos golpe',np.abs(mix[int(G1*SR):int((G1+.3)*SR)]).max(),np.abs(mix[int(G2*SR):int((G2+.3)*SR)]).max())
