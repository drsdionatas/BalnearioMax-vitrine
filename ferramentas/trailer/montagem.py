# Montagem: python3 montagem.py v|h saida.mp4 [quadro.png tempo]
import sys,json,subprocess,cv2,numpy as np
from PIL import Image,ImageDraw,ImageFont
PE=sys.argv[1]=='v';D='pe' if PE else 'deitado';W,H=(1080,1920) if PE else (1280,720);R=json.load(open('roteiro.json'));FL=json.load(open('falas.json'));FONT='BigShoulders-Bold.ttf'
Q=[(c['cena'],i*(c['n']-1)/(c['m']-1),c['n']) for c in R for i in range(c['m'])];ini={};n=0;G1,G2=611,692
for c in R:ini[c['cena']]=n;n+=c['m']
batida={ini[k]:v for k,v in dict(bcidade=1,croda=.8,dside=.8,erosto=.9,frampa=.5,hpouso=1.3,ia=.7,ib=.7,ic=.7).items()}
def texto(linhas,tam,cor=(255,246,228),esp=1.0):
    f=[ImageFont.truetype(FONT,t) for t in tam];im=Image.new('L',(W,H),0);d=ImageDraw.Draw(im);hs=[int(t*esp) for t in tam];return f,hs
def camada(linhas,tam,cy,cores,entre=.92):
    a=Image.new('RGBA',(W,H),(0,0,0,0));s=Image.new('L',(W,H),0);d=ImageDraw.Draw(a);e=ImageDraw.Draw(s);tot=sum(t*entre for t in tam);y=cy-tot/2
    for l,t,c in zip(linhas,tam,cores):
        f=ImageFont.truetype(FONT,t)
        while d.textlength(l,font=f)>W*.90:t-=4;f=ImageFont.truetype(FONT,t)
        p=(W/2,y+t*entre/2);e.text(p,l,font=f,fill=255,anchor='mm',stroke_width=max(2,t//22));d.text(p,l,font=f,fill=c+(255,),anchor='mm');y+=t*entre
    sm=cv2.GaussianBlur(np.array(s),(0,0),max(4,W/110)).astype('f4')/255;A=np.array(a).astype('f4')/255;return A,np.clip(sm*1.15,0,.85)
CR,AR,VM=(255,246,228),(240,190,112),(255,92,48)
leg={}
if PE:
    for a,b,t in FL[:-3]:leg[t]=camada([t],[150 if len(t)<16 else 128],1405,[VM if t in('Em teoria.','desce.','só sobrou a areia.') else CR])
tit=camada(['Balneário','Max'] if PE else ['Balneário Max'],[330,430] if PE else [250],610 if PE else 300,[CR,CR],.86)
sub=camada(['60 segundos. Boa sorte.'],[88 if PE else 60],1010 if PE else 455,[AR]);url=camada(['Jogue grátis no navegador','drsdionatas.github.io/BalnearioMax-vitrine'],[74,46] if PE else [40,27],1490 if PE else 640,[CR,AR],1.2)
sub1=camada(['Sessenta segundos.'],[104 if PE else 66],1030 if PE else 455,[AR]);sub2=camada(['Boa sorte.'],[124 if PE else 78],1175 if PE else 535,[VM])
def poe(im,cm,al,esc=1.):
    A,S=cm
    if esc!=1.:
        M=cv2.getRotationMatrix2D((W/2,(np.argmax(A[...,3].sum(1)>0)+H-np.argmax(A[::-1,:,3].sum(1)>0))/2),0,esc);A=cv2.warpAffine(A,M,(W,H));S=cv2.warpAffine(S,M,(W,H))
    im=im*(1-S[...,None]*al*.80);k=A[...,3:]*al;return im*(1-k)+A[...,:3]*k
yy,xx=np.mgrid[:H,:W].astype('f4');vin=1-.38*np.clip((((xx/W-.5)**2)*(1.5 if PE else 2)+((yy/H-.5)**2)*1.5)*1.5,0,1)[...,None]
g=np.random.default_rng(1);graos=[cv2.resize(g.standard_normal((H//2,W//2)).astype('f4'),(W,H)) for _ in range(6)]
def le(c,i,tt):
    a=int(i);u=i-a;im=cv2.imread(f'{D}/{c}/{a:04d}.jpg')
    if c=='jfim' and u>.08 and a+1<tt:
        b=cv2.imread(f'{D}/{c}/{a+1:04d}.jpg');im=cv2.addWeighted(im,1-u,b,u,0)
    elif u>.5 and a+1<tt:im=cv2.imread(f'{D}/{c}/{a+1:04d}.jpg')
    return im
# ---- final: título em metal, brasas, tremor
def metalico(cm):
    A,S=cm;A=A.copy();m=A[...,3]>0;ys=np.where(m.any(1))[0];y0,y1=ys[0],ys[-1];v=np.clip((np.arange(H)-y0)/(y1-y0),0,1)[:,None]
    g=np.stack([1-.10*v,.97-.30*v,.90-.58*v],-1);A[...,:3]=np.broadcast_to(g,A[...,:3].shape)*(A[...,3:]>0);return A,S
rg=np.random.default_rng(5);NB=230;bx=rg.random(NB)*W;by=rg.random(NB)*H;bz=rg.uniform(.4,1.6,NB);ba=rg.uniform(0,6.28,NB);bv=rg.uniform(.25,1.,NB)
def brasas(im,k,forca):
    o=np.zeros((H//2,W//2,3),'f4');d=(1-np.exp(-k*3.2))*.55*H*bv
    for i in range(NB):
        cx,cy=W/2+np.cos(ba[i])*d[i]*bz[i]+k*70*bz[i],H*.42+np.sin(ba[i])*d[i]*bz[i]*.9-k*46*bz[i]+30*np.sin(k*3+i);v=max(0,1-k/2.6/bz[i])
        if v<=0:continue
        q=60*np.exp(-k*3.4)*bz[i]+3;p=(int(cx/2),int(cy/2));e=(int((cx-np.cos(ba[i])*q)/2),int((cy-np.sin(ba[i])*q)/2));cv2.line(o,p,e,(1.*v,.42*v,.10*v),max(1,int(1.6*bz[i])),cv2.LINE_AA)
    o=o+cv2.GaussianBlur(o,(0,0),5)*2.2;return im+cv2.resize(o,(W,H))*forca
def zoomb(im,f): # borrão radial do golpe
    a=im.copy()
    for i in range(1,7):a+=cv2.warpAffine(im,cv2.getRotationMatrix2D((W/2,H*.45),0,1+f*i/6),(W,H),borderMode=cv2.BORDER_REFLECT)
    return a/7
def tremor(k,a):return (a*np.exp(-k*5.5)*np.sin(k*71),a*np.exp(-k*5.5)*np.cos(k*57+.6))
def move(im,dx,dy):return cv2.warpAffine(im,np.array([[1.02,0,dx-W*.01],[0,1.02,dy-H*.01]],'f4'),(W,H),borderMode=cv2.BORDER_REFLECT)
def quadro(n):
    c,i,tt=Q[n];im=le(c,i,tt);im=cv2.bilateralFilter(im,5,14,3) if PE else im;im=cv2.resize(im,(W,H),interpolation=cv2.INTER_LANCZOS4)[...,::-1].astype('f4')/255
    z=1.;fl=0
    for b,f in batida.items():
        d=n-b
        if 0<=d<9:z+=.075*f*np.exp(-d/2.4);fl=max(fl,f*.55*np.exp(-d/1.3))
    if z>1.002:im=cv2.warpAffine(im,cv2.getRotationMatrix2D((W/2,H/2),0,z),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    im=np.clip(im,0,1)**1.02;im=im-.10*np.clip(im-.62,0,1);im=np.clip((im-.022)*1.05,0,1);im=im*(1-.32)+(im*im*(3-2*im))*.32;l=im.mean(2,keepdims=True);im=l+(im-l)*1.10;im+=np.array([-.008,.002,.012])*(1-l)**2
    im=np.clip(im*vin,0,1);im=im+fl*np.array([1,.86,.66])*(1-im);t=n/24
    if t<.6:im*=t/.6
    if PE:
        for a,b,x in FL[:-3]:
            if a-.02<=t<b+.10:im=poe(im,leg[x],min(1,(t-a+.05)/.08),1+.16*np.exp(-(t-a)/.05)+.02*(t-a))
    f0=ini['jfim']
    if n>=f0 and n<G1: # silêncio: escurece e aproxima
        k=(n-f0)/(G1-f0);z=1+.10*k*k;im=cv2.warpAffine(im,cv2.getRotationMatrix2D((W/2,H*.45),0,z),(W,H));im=im*(1-.50*min(1,k*2.2));l=im.mean(2,keepdims=True);im=l+(im-l)*(1-.45*k)
        if n>=G1-2:im*=.25
    if G1<=n<G2:
        k=(n-G1)/24
        if k<.5:im=zoomb(im,.22*np.exp(-k*8))
        im=im*(.50+.25*np.exp(-k*3));im=brasas(im,k,1.);esc=1+1.5*np.exp(-k*26)+.020*k;im=poe(im,TIT,1 if k>0 else .9,esc)
        if k<1.1: # brilho varrendo as letras
            A=TIT[0][...,3:];x0=W*(-.2+1.5*k);im=im+A*(np.exp(-(((xx-x0-(yy-H*.4)*.35)/(W*.07))**2))[...,None])*.55*(k>.12)
        im=im+1.05*np.exp(-k*17)*np.array([1,.84,.62])*(1-np.clip(im,0,1));dx,dy=tremor(k,W*.030);im=move(im,dx,dy)
        if t>=26.40:im=poe(im,sub1,min(1,(t-26.40)/.08),1+.12*np.exp(-(t-26.40)/.05))
        if t>=27.74:im=poe(im,sub2,min(1,(t-27.74)/.08),1+.12*np.exp(-(t-27.74)/.05))
        if n>=G2-3:im*=(.55,.22,.04)[n-G2+3]
    if n>=G2:
        k=(n-G2)/24;c0=np.array([.115,.062,.032])*(1-.75*np.clip(np.hypot((xx/W-.5)*1.1,(yy/H-.44)*1.5),0,1))[...,None];im=c0*(1+2.2*np.exp(-k*4));im=brasas(im,k+.02,1.25)
        im=poe(im,TIT,1,1+.55*np.exp(-k*30)+.03*k);im=poe(im,url,min(1,k/.12));im=im+1.15*np.exp(-k*17)*np.array([1,.80,.55])*(1-np.clip(im,0,1));dx,dy=tremor(k,W*.040);im=move(im,dx,dy)
    if t>29.8:im*=max(0,(30-t)/.2)
    im+=graos[n%6][...,None]*.011;return (np.clip(im,0,1)*255+.5).astype('u1')
TIT=metalico(tit)
if len(sys.argv)>3:Image.fromarray(quadro(int(float(sys.argv[3])*24))).save(sys.argv[2]);sys.exit()
br=['-crf','20','-maxrate','7000k','-bufsize','12000k'] if PE else ['-crf','22','-maxrate','4200k','-bufsize','8000k']
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','24','-i','-','-i','trilha.wav','-c:v','libx264','-preset','veryfast',*br,'-pix_fmt','yuv420p','-c:a','aac','-b:a','256k','-t','30','-movflags','+faststart',sys.argv[2]],stdin=subprocess.PIPE)
for n in range(720):p.stdin.write(quadro(n).tobytes())
p.stdin.close();p.wait()
