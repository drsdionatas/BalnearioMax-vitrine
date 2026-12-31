# Trilha do trailer: tambores, vento, motor e trovão gerados por programa
import numpy as np,wave,sys
from scipy.signal import butter,sosfilt
R=44100;T=float(sys.argv[1]);cuts=[float(x) for x in sys.argv[2].split(',')];n=int(R*T);t=np.arange(n)/R;g=np.random.default_rng(4);L=np.zeros(n);Rr=np.zeros(n)
bp=lambda x,a,b:sosfilt(butter(2,[a,b],'band',fs=R,output='sos'),x);lp=lambda x,a:sosfilt(butter(2,a,'low',fs=R,output='sos'),x)
def put(s,at,v=1,pan=0):
    i=int(at*R);
    if i>=n:return
    s=s[:n-i];L[i:i+len(s)]+=s*v*(1-pan*.5);Rr[i:i+len(s)]+=s*v*(1+pan*.5)
def taiko(f,d=.7):
    k=np.arange(int(R*d))/R;return np.sin(2*np.pi*(f*k+f*.9*(1-np.exp(-k*18))/18))*np.exp(-k*6.5)+lp(g.standard_normal(len(k)),900)*np.exp(-k*45)*1.2
def boom():
    k=np.arange(int(R*2.6))/R;return np.sin(2*np.pi*(34*k+55*(1-np.exp(-k*7))/7))*np.exp(-k*1.7)+lp(g.standard_normal(len(k)),220)*np.exp(-k*2.6)*2.2
w=bp(g.standard_normal(n),180,900)*(.5+.3*np.sin(t*.9)+.2*np.sin(t*2.3+1));w2=bp(g.standard_normal(n),200,1100)*(.5+.3*np.sin(t*.8+1));L+=w*.22;Rr+=w2*.22
# motor entra na segunda cena
rp=np.interp(t,[0,cuts[1]-.3,cuts[1]+.8,cuts[2],cuts[3],cuts[4],cuts[5],cuts[6],cuts[7],T-1.2,T],[30,30,62,78,60,84,72,96,104,108,60]);ph=2*np.pi*np.cumsum(rp+1.5*np.sin(t*9))/R
e=np.tanh(2.4*(np.sin(ph)+.6*np.sin(2*ph+.4)+.45*np.sin(.5*ph)+.3*np.sin(3*ph)))*(.75+.25*np.sin(ph*.5));e=lp(e,900)*np.interp(t,[0,cuts[1]-.35,cuts[1]+.2,cuts[3],cuts[3]+.3,cuts[4],T-1.3,T],[.06,.08,.34,.32,.16,.32,.36,0]);L+=e*.55;Rr+=e*.55
b=60/126;q=b/4;i=0;x=cuts[1]
while x<T-1.4:
    k=i%16;v=min(1,.55+(x-cuts[1])/14)
    if k in(0,3,6,8,11,14):put(taiko(62 if k%8==0 else 80),x,.62*v*(1 if k%8==0 else .6),.3*(-1)**i)
    if x>cuts[4] and k%2:put(taiko(150,.2),x,.16,-.4)
    if k in(4,12):put(bp(g.standard_normal(int(R*.12)),900,4000)*np.exp(-np.arange(int(R*.12))/R*38),x,.55)
    i+=1;x+=q
for c in cuts[1:]:put(boom(),c,.55)
for c in(1.0,2.0):put(taiko(52,1.2),c,.7)
d=np.zeros(n)
for f in(36.7,55,73.4,110.2):d+=np.sin(2*np.pi*f*t+np.sin(t*.7)*.6)*(1 if f<60 else .4)
d=np.tanh(d*.8)*np.interp(t,[0,1.5,T-1.4,T-.05],[0,.16,.24,0]);L+=d;Rr+=d;put(boom(),T-1.4,1.1)
m=np.stack([L,Rr],1);m=np.tanh(m*1.05/np.percentile(abs(m),99.7)*.8);m*=np.interp(t,[0,.4,T-.7,T],[0,1,1,0])[:,None]*.86
w=wave.open('trilha.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(R);w.writeframes((m*32767).astype('<i2').tobytes())
