// Base WebGL2: matrizes, programas, texturas e alvos de render
export const M={
 id:()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),
 mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
 all(...m){return m.reduce((a,b)=>M.mul(a,b))},
 T:(x,y,z)=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]),
 S:(x,y,z)=>new Float32Array([x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1]),
 RX(a){const c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1])},
 RY(a){const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1])},
 RZ(a){const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1])},
 persp(f,a,n,r){const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0])},
 ortho(w,h,n,f){return new Float32Array([1/w,0,0,0,0,1/h,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1])},
 look(e,t,u=[0,1,0]){const z=V.norm(V.sub(e,t)),x=V.norm(V.cross(u,z)),y=V.cross(z,x);
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1])},
 pt:(m,p)=>[0,1,2].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i]),
 dir:(m,p)=>[0,1,2].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]),
 inv(m){const a=Array.from({length:4},(_,r)=>[0,1,2,3].map(c=>m[c*4+r]).concat([0,1,2,3].map(c=>+(c===r))));
  for(let i=0;i<4;i++){let p=i;for(let r=i;r<4;r++)if(Math.abs(a[r][i])>Math.abs(a[p][i]))p=r;[a[i],a[p]]=[a[p],a[i]];
   const d=a[i][i];for(let c=0;c<8;c++)a[i][c]/=d;
   for(let r=0;r<4;r++)if(r!==i){const k=a[r][i];for(let c=0;c<8;c++)a[r][c]-=k*a[i][c]}}
  const o=new Float32Array(16);for(let r=0;r<4;r++)for(let c=0;c<4;c++)o[c*4+r]=a[r][c+4];return o}
};
export const V={sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],
 mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 norm(a){const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]},mix:(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)};
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,
 sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},
 rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

export let gl,HF=true;
export function initGL(cv){
 gl=cv.getContext('webgl2',{antialias:false,alpha:false,depth:false,powerPreference:'high-performance'});
 if(!gl)return false;
 HF=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));
 return true}
export function prog(name,vs,fs,def=''){
 const h='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;\n'+def+'\n';
 const p=gl.createProgram(),ss=[];
 for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t);gl.shaderSource(o,h+(t===gl.VERTEX_SHADER?'#define VTX\n':'')+s);gl.compileShader(o);gl.attachShader(p,o);ss.push(o)}
 return{p,name,ss,u:null}}
export function link(q){gl.linkProgram(q.p)}
export function ready(q){
 if(!gl.getProgramParameter(q.p,gl.LINK_STATUS))throw Error(q.name+': '+q.ss.map(s=>gl.getShaderInfoLog(s)).join('\n')+gl.getProgramInfoLog(q.p));
 q.u={};const n=gl.getProgramParameter(q.p,gl.ACTIVE_UNIFORMS);let unit=0;gl.useProgram(q.p);
 for(let i=0;i<n;i++){const a=gl.getActiveUniform(q.p,i),nm=a.name.replace('[0]','');const o={l:gl.getUniformLocation(q.p,a.name),t:a.type,s:a.size};
  if(a.type===gl.SAMPLER_2D||a.type===gl.SAMPLER_2D_SHADOW){o.unit=unit++;gl.uniform1i(o.l,o.unit)}q.u[nm]=o}}
export function use(q,vals){gl.useProgram(q.p);set(q,vals)}
export function set(q,vals){for(const k in vals){const o=q.u[k],v=vals[k];if(!o||v==null)continue;
 switch(o.t){case gl.FLOAT:o.s>1?gl.uniform1fv(o.l,v):gl.uniform1f(o.l,v);break;case gl.FLOAT_VEC2:gl.uniform2fv(o.l,v);break;
 case gl.FLOAT_VEC3:gl.uniform3fv(o.l,v);break;case gl.FLOAT_VEC4:gl.uniform4fv(o.l,v);break;case gl.FLOAT_MAT4:gl.uniformMatrix4fv(o.l,false,v);break;
 default:gl.activeTexture(gl.TEXTURE0+o.unit);gl.bindTexture(gl.TEXTURE_2D,v)}}}
export function tex(w,h,{data=null,fmt='half',wrap=false,mip=false,near=false,cmp=false}={}){
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
 const F={half:HF?[gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT]:[gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE],byte:[gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE],depth:[gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT]}[fmt];
 gl.texImage2D(gl.TEXTURE_2D,0,F[0],w,h,0,F[1],F[2],data);
 if(mip&&data)gl.generateMipmap(gl.TEXTURE_2D);
 const f=near||(fmt==='depth'&&!cmp)?gl.NEAREST:gl.LINEAR;
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap===true?gl.REPEAT:gl.CLAMP_TO_EDGE);
 if(cmp){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL)}
 return t}
export function target(w,h,{color='half',depth=false,cmp=false,mip=false,wrap=false}={}){
 w=Math.max(1,w|0);h=Math.max(1,h|0);const f=gl.createFramebuffer(),o={f,w,h};gl.bindFramebuffer(gl.FRAMEBUFFER,f);
 if(color){o.t=tex(w,h,{fmt:color,mip,wrap});gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,o.t,0)}else{gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
 if(depth){o.d=tex(w,h,{fmt:'depth',cmp});gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,o.d,0)}
 return o}
export function free(o){if(!o)return;gl.deleteFramebuffer(o.f);o.t&&gl.deleteTexture(o.t);o.d&&gl.deleteTexture(o.d)}
export function bind(o){gl.bindFramebuffer(gl.FRAMEBUFFER,o?o.f:null);gl.viewport(0,0,o?o.w:gl.canvas.width,o?o.h:gl.canvas.height)}
let fsv;export function full(){fsv??=gl.createVertexArray();gl.bindVertexArray(fsv);gl.drawArrays(gl.TRIANGLES,0,3)}
