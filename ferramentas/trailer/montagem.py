# Montagem: python3 montagem.py v|h saida.mp4 [quadro.png tempo]
import sys,json,subprocess,cv2,numpy as np
from PIL import Image,ImageDraw,ImageFont
PE=sys.argv[1]=='v';D='pe' if PE else 'deitado';W,H=(1080,1920) if PE else (1280,720);R=json.load(open('roteiro.json'));FL=json.load(open('falas.json'));FONT='BigShoulders-Bold.ttf'
Q=[(c['cena'],i) for c in R for i in range(c['n'])];ini={};n=0
for c in R:ini[c['cena']]=n;n+=c['n']
batida={ini[k]:v for k,v in dict(bcidade=1,croda=.8,dside=.8,erosto=.9,frampa=.5,hpouso=1.3,ia=.7,ib=.7,ic=.7,jfim=1.2).items()}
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
def poe(im,cm,al,esc=1.):
    A,S=cm
    if esc!=1.:
        M=cv2.getRotationMatrix2D((W/2,(np.argmax(A[...,3].sum(1)>0)+H-np.argmax(A[::-1,:,3].sum(1)>0))/2),0,esc);A=cv2.warpAffine(A,M,(W,H));S=cv2.warpAffine(S,M,(W,H))
    im=im*(1-S[...,None]*al*.80);k=A[...,3:]*al;return im*(1-k)+A[...,:3]*k
yy,xx=np.mgrid[:H,:W].astype('f4');vin=1-.38*np.clip((((xx/W-.5)**2)*(1.5 if PE else 2)+((yy/H-.5)**2)*1.5)*1.5,0,1)[...,None]
g=np.random.default_rng(1);graos=[cv2.resize(g.standard_normal((H//2,W//2)).astype('f4'),(W,H)) for _ in range(6)]
def quadro(n):
    c,i=Q[n];im=cv2.imread(f'{D}/{c}/{i:04d}.jpg');im=cv2.bilateralFilter(im,5,14,3) if PE else im;im=cv2.resize(im,(W,H),interpolation=cv2.INTER_LANCZOS4)[...,::-1].astype('f4')/255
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
    f0=ini['jfim']/24
    if t>=f0+.45:
        k=t-(f0+.45);im=im*(1-min(.30,k*.5));im=poe(im,tit,min(1,k/.10),1+.35*np.exp(-k/.07)+.012*k)
        if t>=27.17:im=poe(im,sub,min(1,(t-27.17)/.15))
        if t>=28.2:im=poe(im,url,min(1,(t-28.2)/.25))
    if t>29.75:im*=max(0,(30-t)/.25)
    im+=graos[n%6][...,None]*.011;return (np.clip(im,0,1)*255+.5).astype('u1')
if len(sys.argv)>3:Image.fromarray(quadro(int(float(sys.argv[3])*24))).save(sys.argv[2]);sys.exit()
br=['-crf','22','-maxrate','5200k','-bufsize','9000k'] if PE else ['-crf','22','-maxrate','4200k','-bufsize','8000k']
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','24','-i','-','-i','trilha.wav','-af','volume=-3.6dB,alimiter=limit=0.84:level=0','-c:v','libx264','-preset','veryfast',*br,'-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-t','30','-movflags','+faststart',sys.argv[2]],stdin=subprocess.PIPE)
for n in range(720):p.stdin.write(quadro(n).tobytes())
p.stdin.close();p.wait()
