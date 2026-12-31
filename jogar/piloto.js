// Piloto esculpido: descompacta a malha, monta fios de cabelo, olhos e acessórios
import{gl,M,V}from'./gl.js';
import{Mesh}from'./models.js';
import DATA from'./piloto_malha.js';
const PIV=[0,-.105,.022],HEAD=[0,1.612,.112];
async function unzip(){const b=atob(DATA),u=new Uint8Array(b.length);for(let i=0;i<u.length;i++)u[i]=b.charCodeAt(i);
 return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}
function part(u){const d=new DataView(u.buffer,u.byteOffset),n=d.getUint32(0,true),m=d.getUint32(4,true),lo=[8,12,16].map(o=>d.getFloat32(o,true)),sc=d.getFloat32(20,true);let o=24;
 const pl=c=>{const r=new Uint32Array(c);for(let i=0;i<c;i++)r[i]=u[o+i]|u[o+c+i]<<8|u[o+2*c+i]<<16;o+=3*c;return r},v=new Float32Array(n*13),ix=new Uint32Array(m);
 for(let k=0;k<3;k++){const z=pl(n);let a=0;for(let i=0;i<n;i++){a+=(z[i]>>>1)^-(z[i]&1);v[i*13+k]=lo[k]+a*sc}}
 const f=pl(m);let hw=0;for(let i=0;i<m;i++){const x=hw-f[i];ix[i]=x;if(x>=hw)hw=x+1}
 const by=(k,g)=>{for(let i=0;i<n;i++)v[i*13+k]=g(u[o+i]);o+=n},s8=x=>(x>127?x-256:x)/127,sq=x=>(x/255)**2;
 for(let k=0;k<3;k++)by(3+k,s8);for(let k=0;k<3;k++)by(6+k,sq);by(9,x=>x/255);by(11,x=>x/255);by(12,x=>x);return{v,i:ix}}
const mirror=q=>{const v=q.v.slice();for(let i=0;i<v.length;i+=13){v[i]*=-1;v[i+3]*=-1}return{v,i:q.i}};
function hair(u,step){const d=new DataView(u.buffer,u.byteOffset);let o=4,n=d.getUint32(0,true);const v=[],ix=[],TON=[[.050,.030,.019],[.040,.024,.016],[.105,.075,.055],[.012,.008,.007],[.02,.013,.011]];
 while(n--){const c=d.getUint32(o,true),sg=d.getUint32(o+4,true),k=d.getUint32(o+8,true);o+=12;const pb=o;o+=c*sg*6;const wb=o;o+=c;if(k===2)continue;const st=k?(step>1?(k<2?3:99):1):step;
  for(let i=0;i<c;i+=st){const w=u[wb+i]/1e5*(k?1:Math.min(2.2,Math.sqrt(st)*1.15))*(st>1?1.5:1),h=((i*7919)%1000)/1000,p=[];for(let j=0;j<sg;j++)p.push([0,1,2].map(q=>d.getInt16(pb+(i*sg+j)*6+q*2,true)/1e5));
   for(let j=0;j<sg;j++){const T=V.norm(V.sub(p[Math.min(sg-1,j+1)],p[Math.max(0,j-1)])),N=V.norm([p[j][0],p[j][1]-.02,p[j][2]-.01]),a=h*6.28;let S=V.norm(V.cross(T,N));S=V.norm(V.add(V.mul(S,Math.cos(a*.18)),V.mul(N,Math.sin(a)*.5)));const t=j/(sg-1),W=w*.5*(1-.75*t*t),cl=V.mix(TON[k],[.30,.19,.11],(k===0?.12+.42*h*h:0)*t);
    for(const s of[-1,1])v.push(...V.add(p[j],V.mul(S,s*W)),...T,...cl,.5,0,k===0?t:.4+.4*t,13);if(j<sg-1){const b=v.length/13-2;ix.push(b,b+1,b+2,b+1,b+3,b+2)}}}}
 return{v,i:ix}}
function eyes(){const m=new Mesh();for(const s of[-1,1])m.at(M.T(s*.032,.0165,-.0634)).mat([s*.5+.5,0,0],.05,0,0,12).grid(32,24,(u,v)=>{const a=u*6.28318,t=v*2.0,d=[Math.sin(t)*Math.cos(a),Math.sin(t)*Math.sin(a),-Math.cos(t)],c=Math.max(0,Math.cos(Math.min(t,.56)/.56*1.5708));return[V.mul(d,.0119+.0008*c),d]})
  .mat([.33,.12,.09],.12,0,0,14).at(M.T(0,0,0)).grid(16,2,(u,v)=>{const x=(u*2-1)*.0132,e=-.0040*Math.pow(1-Math.abs(x/.0145)**2.3,.85)+.0010*x/.0132*s,z=-Math.sqrt(Math.max(1e-6,.0123**2-x*x-e*e))-.0002+v*.0012;return[[x,e+(v-.5)*.0007,z],[0,.7,-.7]]}).end().end();return m}
function acess(){const m=new Mesh(),BR=[.52,.34,.13],ST=[.42,.38,.34],LE=[.055,.034,.022];
 for(let i=0;i<5;i++)m.mat(ST,.38,.9).at(M.T(-.262+i*.028,1.43+.032*Math.sin(i*.8+.5),.12+(i%2)*.055),M.RZ(.75-.20*i),M.RX((i%2?.25:-.2))).cyl(.013,.001,.085,10,0).cyl(.017,.015,.008,10).end();
 m.mat([.20,.03,.018],.95,0,0,2);for(const x of[-.05,.06])m.at(M.T(x,1.475,.25),M.RX(.18),M.RZ(x*6)).cloth(.15,.8+x*3,.15,8,18).end();
 m.mat([.070,.044,.028],.8,0,0,2);for(const s of[-1,1])m.at(M.T(s*.13,.93,.46),M.RX(.42),M.RZ(-s*.32)).cloth(.27,.55,.07,8,12).end();return m}
function goggles(){const m=new Mesh(),BR=[.48,.30,.11],LE=[.050,.030,.020],n=40;
 const E=(a,k=0)=>[Math.sin(a)*(.0795+k),.0790-.012*Math.cos(a),.010-Math.cos(a)*(Math.cos(a)>0?.0905+k:.103+k)];
 m.mat(LE,.6,0,0,4).grid(n,4,(u,v)=>{const a=u*6.28318,p=E(a,.0022*Math.sin(v*3.14)),c=E(a+.01),t=V.norm(V.sub(c,E(a)));return[[p[0],p[1]+(v-.5)*.017,p[2]],[-t[2],0,t[0]].map(x=>-x)]});
 for(const s of[-1,1]){m.at(M.T(s*.031,.0800,-.0815),M.RY(-s*.30),M.RX(-1.5708+.42));m.mat(LE,.75,0,0,4).lathe([[.0285,-.010],[.0300,-.004],[.0290,.003],[.0262,.005]],34).mat(BR,.34,1).lathe([[.0262,.002],[.0262,.0115],[.0272,.0125],[.0272,.0155],[.0258,.0170],[.0232,.0172],[.0226,.0150]],40);
  for(let i=0;i<22;i++)m.at(M.RY(i*.2856),M.T(.0274,.014,0)).box(.0012,.0026,.0022).end();for(let i=0;i<4;i++)m.at(M.RY(i*1.57+.5),M.T(.0266,.007,0)).sph(.0022,.0022,.0022,8,6).end();
  m.mat([.018,.040,.038],.04,.25,0,15).grid(26,5,(u,v)=>{const a=u*6.28318,r=.0228*v;return[[Math.cos(a)*r,.0148+.0022*(1-v*v),Math.sin(a)*r],[Math.cos(a)*v*.3,1,Math.sin(a)*v*.3]]}).end()}
 m.mat(BR,.34,1).tube([[-.010,.079,-.0925],[0,.082,-.095],[.010,.079,-.0925]],.0028,8,4);return m}
const img=s=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('textura '+s));i.src=s});
export async function loadTex(names){const L=await Promise.all(names.map(img)),ax=gl.getExtension('EXT_texture_filter_anisotropic');return L.map(i=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,i);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,gl.REPEAT);if(ax)gl.texParameterf(gl.TEXTURE_2D,ax.TEXTURE_MAX_ANISOTROPY_EXT,8);return t})}
export async function piloto(Geo){const u=await unzip(),d=new DataView(u.buffer),n=d.getUint32(0,true),S=[];let o=4+n*4;for(let i=0;i<n;i++){const l=d.getUint32(4+i*4,true);S.push(u.slice(o,o+l));o+=l}
 const lod=k=>{const[a,b,c,h]=S.slice(k*4,k*4+4).map(part);return{corpo:[a,b,c,mirror(c)].map(q=>new Geo(q)),cabeca:new Geo(h),cabelo:new Geo(hair(S[8],k?6:1))}};
 return{alto:lod(0),leve:lod(1),olhos:new Geo(eyes()),oculos:new Geo(goggles()),extra:new Geo(acess()),povo:S.slice(9).map(part).map(q=>new Geo(q)),tex:await loadTex(['face_cor.webp','face_normal.jpg','face_mat.webp','areia_cor.webp','areia_normal.jpg','parede_cor.webp','parede_normal.jpg'])}}
export const cabecaM=(R,y,p,r)=>M.all(R,M.T(HEAD[0]+PIV[0],HEAD[1]+PIV[1],HEAD[2]+PIV[2]),M.RY(y),M.RX(p),M.RZ(r),M.T(-PIV[0],-PIV[1],-PIV[2]));
