# Torcida esculpida: 3 pessoas em pé
import numpy as np,pickle
import body_lib as B
from body_lib import grid,noise,limb,mesh,smin,smax,ell,cap
PANO,BOTA,JAQ,CAM,CINTO,ACO,PELE,LENCO,LATAO=range(9);res=[]
def alguem(k):
    h=9.;p,O,N=grid([-520,-10,-330],[520,2150,330],h);X,Y,Z=p;A=np.abs(X);q=(A,Y,Z);w=(1.0,.88,1.06)[k];L=[]
    t=ell(q,(0,960,-8),(158*w,115,112));t=smin(t,ell(q,(0,1100,-5),(135*w,130,98)),70);t=smin(t,ell(q,(0,1265,-12),(162*w,170,115)),60);t=smin(t,cap(q,(0,1425,-25),(165*w,1405,-20),64,52),45)
    f=noise((X*.5,Y+.4*X,Z*.5),(30,14,30),k);t=t-12+5.5*(np.abs(f)*1.4-1)
    hem=(880,700,960)[k]+25*np.sin(X*.03+k);skirt=smin(t,np.maximum(np.hypot(X/(1.0*w),Z/.78)-(165+.22*(1000-Y)+14*np.sin(np.arctan2(X,Z)*7+k)),np.abs(Y-870)-200),30) if k!=2 else t
    L.append((smax(skirt,hem-Y,10),JAQ if k!=1 else CAM))
    legs=None
    for s in(-1,1):
        x=(X*s,Y,Z);kf=(20,60,-10)[k] if s>0 else 0;e=limb(x,(92,930,0),(118,505,25+kf),86*w,60,6,1+k,1.,34);e=smin(e,limb(x,(118,505,25+kf),(128,120,-20+kf*.4),60,47,6,2,0.,30),26);legs=e if legs is None else np.minimum(legs,e)
        b=smin(cap(x,(128,230,-20+kf*.4),(128,70,-15+kf*.4),56,46),cap(x,(128,48,-20+kf*.4),(138,38,110+kf*.4),44,38),20);L.append((np.maximum(b,2-Y),BOTA))
    L.append((legs,PANO));L.append((np.maximum(t-9,np.abs(Y-985)-20),CINTO))
    for s in(-1,1):
        x=(X*s,Y,Z);S=(182*w,1392,-20)
        if k==1 and s<0:E,Wr=(330,1190,30),(245,1090,190)
        elif k==2 and s>0:E,Wr=(340,1560,40),(335,1840,60)
        else:E,Wr=(330+20*k,1545-25*k,35),(300-15*k+30*s,1810,70)
        u=limb(x,S,E,60*w,47,6,k,1.,26);fo=limb(x,E,Wr,46,34,4,1,0.,22);sl=smin(smin(u,fo,20),ell(x,S,(68,70,62)),22);E,Wr=map(np.array,(E,Wr));d=(Wr-E)/np.linalg.norm(Wr-E);tf=sum((x[i]-E[i])*d[i] for i in range(3));cut=(170,30,200)[k]
        L.append((smax(sl,tf-cut,5),JAQ if k!=1 else CAM));L.append((limb(x,E,Wr,37,26,0,0),PELE));H=Wr+d*62;hd=smin(ell(x,tuple(Wr+d*40),(34,46,22)),ell(x,tuple(H),(33,40,20)),14)
        for j in range(4):hd=smin(hd,cap(x,tuple(Wr+d*55+np.array([-24+16*j,0,0])),tuple(Wr+d*(112+6*(j in(1,2)))+np.array([-32+21*j,0,8*(j%2)])),9,7),7)
        L.append((smin(hd,cap(x,tuple(Wr+d*28),tuple(Wr+d*62+np.array([-46,0,10])),10,8),8),PELE))
    c=(0,1640,5);he=ell(p,(0,1662,-8),(76,96,95));he=smin(he,ell(q,(0,1600,28),(52,50,56)),34);he=smin(he,cap(p,(0,1640,88),(0,1622,104),10,13),12);he=smin(he,cap(p,(0,1440,-20),(0,1600,-5),56,50),24);he=smax(he,-ell(q,(32,1652,96),(17,10,16)),10);he=smin(he,ell(q,(79,1645,-8),(9,30,17)),6);he=smin(he,cap(q,(0,1592,80),(18,1593,72),7,4),8)
    L.append((he,PELE))
    if k==0:L.append((smax(ell(p,(0,1672,-14),(88,104,107))+2*noise(p,40,0),-(np.maximum(1662+.25*Z*-1-Y+Z*.55,0*Y-1)),5),BOTA))
    if k==1:
        r=np.hypot(X,(Z+5)*.96);L.append((np.minimum(np.maximum(np.abs(Y-1702-.00035*r*r*np.sign(1)+8*np.sin(np.arctan2(X,Z)*2))-6,r-215),np.maximum(ell(p,(0,1705,-8),(92,95,108)),1700-Y)),CINTO))
    if k==2:L.append((np.maximum(ell(p,(0,1685,-22),(80,108,100))+7*np.abs(noise(p,20,1)),1650-.6*Z-Y),BOTA))
    L.append((np.maximum(ell(p,(0,1470+10*k,-5),(100,52,92))+6*(np.abs(noise((X*.4,Y,Z*.4),(16,9,16),k))-.6),0*X-99),LENCO if k!=2 else JAQ))
    L.append((np.maximum(np.maximum(he-9,np.abs(Y-1652)-(20 if k else 17)),28-Z) if k!=1 else 0*X+99,CINTO))
    B.parts.clear();mesh(p,O,h,L,47.);return B.parts[-1]
pickle.dump([alguem(k) for k in range(3)],open('povo.pkl','wb'))
