// Motor: carga, materiales con luz precalculada, posproceso y calidad
import * as T from './lib/three.module.min.js';
import{GLTFLoader}from'./lib/GLTFLoader.js';
import{MeshoptDecoder}from'./lib/meshopt_decoder.js';import{MeshoptSimplifier as SIM}from'./lib/meshopt_simplifier.js';
import{clone as clona}from'./lib/SkeletonUtils.js';
import{EffectComposer}from'./lib/EffectComposer.js';
import{RenderPass}from'./lib/RenderPass.js';
import{ShaderPass}from'./lib/ShaderPass.js';
import{UnrealBloomPass}from'./lib/UnrealBloomPass.js';
export{T,clona};
export const gl=document.getElementById('gl');
export const R=new T.WebGLRenderer({canvas:gl,antialias:false,powerPreference:'high-performance',stencil:false});
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.NoToneMapping;R.info.autoReset=false;
export const S=new T.Scene,cam=new T.PerspectiveCamera(58,1,.06,60);S.background=new T.Color(0x010203);S.fog=new T.FogExp2(0x05080a,.034);S.add(cam);
export const tactil=matchMedia('(pointer:coarse)').matches;
// ---- lámparas para brillos especulares (sin parpadeo: los pesos cambian con suavidad)
const NL=6;export const U={lp:{value:Array.from({length:NL},()=>new T.Vector3)},lc:{value:Array.from({length:NL},()=>new T.Vector3)},esc:{value:4*Math.PI},t:{value:0}};
const PAR=`uniform vec3 uLp[${NL}],uLc[${NL}];
void lampBrillo(vec3 pos,vec3 n,vec3 v,vec3 f0,float ro,inout vec3 o){float a=max(.012,ro*ro),a2=a*a;for(int i=0;i<${NL};i++){vec3 L=(viewMatrix*vec4(uLp[i],1.)).xyz-pos;float d2=dot(L,L);L*=inversesqrt(d2);float nl=max(dot(n,L),0.);vec3 h=normalize(L+v);float nh=max(dot(n,h),0.),q=nh*nh*(a2-1.)+1.,D=a2/(3.1416*q*q),F=pow(1.-max(dot(v,h),0.),5.);o+=min(D*.25,6.)*(f0+(1.-f0)*F)*nl*uLc[i]/(d2+.6);}}`;
const NORM=`#ifdef USE_NORMALMAP
float relieve=clamp(1.+dot(normal-nonPerturbedNormal,normalize((viewMatrix*vec4(.35,.8,.45,0.)).xyz))*1.1,.35,1.7);
#else
float relieve=1.;
#endif
`;
function inyecta(m,f){m.onBeforeCompile=s=>{s.uniforms.uLp=U.lp;s.uniforms.uLc=U.lc;s.uniforms.uEsc=U.esc;f&&f(s);
  s.fragmentShader=s.fragmentShader.replace('#include <lights_pars_begin>','#include <lights_pars_begin>\n'+PAR).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nlampBrillo(-vViewPosition,normal,geometryViewDir,material.specularColor,material.roughness,reflectedLight.directSpecular);')
  .replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.rgb=clamp(gl_FragColor.rgb,vec3(0.),vec3(5.));');};return m}
// ---- texturas
const TL=new T.TextureLoader,cola=[];export const prog={n:0,t:0};
const pr=p=>{prog.t++;cola.push(p.then(x=>(prog.n++,x)));return p};
// en móvil, relieve y brillo a 512: la mitad de memoria gráfica sin que se note
const cabe=(n,i)=>{if(!tactil||!/_[nr]$/.test(n)||i.width<=512)return i;const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*i.height/i.width);const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(i,0,0,c.width,c.height);return c};
export function tex(n,srgb=true,rep=true,ani=8){const t=new T.Texture;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=ani;pr(new Promise((ok,no)=>new T.ImageLoader().load('a/'+n+'.webp',i=>{t.image=cabe(n,i);t.needsUpdate=true;ok()},undefined,()=>no(Error('No cargó '+n)))));return t}
const gx=n=>{const t=tex(n);t.flipY=false;return t},gn=n=>{const t=tex(n,false);t.flipY=false;return t};
// ---- mundo
export const M={};
const est=(n,ro)=>inyecta(new T.MeshStandardMaterial({map:tex(n),normalMap:tex(n+'_n',false),...(ro?{roughnessMap:tex(n+'_r',false)}:{roughness:.9}),metalness:0}),s=>{
  s.uniforms.lm=M.lm;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 l;varying vec2 vL;').replace('#include <uv_vertex>','#include <uv_vertex>\nvL=l;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D lm;uniform float uEsc;varying vec2 vL;').replace('#include <lights_fragment_maps>',NORM+'irradiance+=texture2D(lm,vL).rgb*uEsc*relieve;\n')});
const obj=o=>inyecta(new T.MeshStandardMaterial({vertexColors:true,...o}),s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 luz;varying vec3 vZ;').replace('#include <uv_vertex>','#include <uv_vertex>\nvZ=pow(luz,vec3(2.2));');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uEsc;varying vec3 vZ;').replace('#include <color_fragment>','diffuseColor.rgb*=pow(vColor,vec3(2.2));').replace('#include <lights_fragment_maps>',NORM+'irradiance+=vZ*uEsc*relieve;\n')});
export let N=null;
// binarios como base64 en JSON: así también se sirven con enlace público
const bin=async n=>{const r=await fetch('a/'+n+'.json');if(!r.ok)throw Error('No cargó '+n);const s=atob((await r.json()).b64),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a.buffer};
const datos=pr(Promise.all([fetch('a/nivel.json').then(r=>r.json()),bin('nivel_g')]));
const ani=pr(fetch('a/anim.json').then(r=>r.json()));
const GL=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),mods={};export const QUIEN=['heroe','jefe','pac','pac2','pac3','enf'];
for(const q of QUIEN)mods[q]=pr(bin(q).then(b=>GL.parseAsync(b,'')));
M.lm={value:tex('lm',true,false,1)};M.lm.value.generateMipmaps=false;M.lm.value.minFilter=T.LinearFilter;
const mug=tex('mugre'),mugn=tex('mugre_n',false),car=tex('carteles',true,false),san=tex('sangre',true,false);
const MT={pared:est('pared',1),suelo:est('suelo',1),techo:est('techo',0),
 metal:obj({map:mug,normalMap:mugn,roughness:.38,metalness:.35}),pint:obj({map:mug,normalMap:mugn,roughness:.5}),plast:obj({map:mug,normalMap:mugn,roughness:.42}),tela:obj({map:mug,normalMap:mugn,roughness:.95}),madera:obj({map:mug,normalMap:mugn,roughness:.6}),carton:obj({map:mug,roughness:.9}),papel:obj({roughness:.95,side:T.DoubleSide}),ceram:obj({map:mug,roughness:.18}),espejo:obj({map:mug,normalMap:mugn,roughness:.08}),cortina:obj({map:mug,roughness:.9,side:T.DoubleSide}),
 cartel:obj({map:car,roughness:.6}),sangre:obj({map:san,roughness:.16,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide}),
 pantalla:new T.MeshBasicMaterial({map:car,color:new T.Color(1.5,1.5,1.5)}),rotulo:new T.MeshBasicMaterial({map:car,color:new T.Color(1.15,1.15,1.15)}),noche:new T.MeshBasicMaterial({color:0x0a1626}),lampara:new T.MeshBasicMaterial({vertexColors:true})};
MT.lampara.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=pow(vColor,vec3(2.2))*3.2;')};
MT.sangre.map.premultiplyAlpha=false;
export{MT};
export const matDin=(c,ro=.5,me=0,mapa=true)=>personaje(new T.MeshStandardMaterial({color:c,roughness:ro,metalness:me,...(mapa?{map:mug,normalMap:mugn}:{})}));
// ---- personajes: cubo ambiente de 6 ejes
export function personaje(m,u={value:Array.from({length:6},()=>new T.Vector3(.05,.05,.05))}){m.userData.amb=u;m.customProgramCacheKey=()=>'pj'+(m.userData.piel||0);return inyecta(m,s=>{s.uniforms.uA=u;s.uniforms.uDor=m.userData.dor||{value:0};
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uA[6];uniform float uEsc;').replace('#include <lights_fragment_maps>',`vec3 nw=inverseTransformDirection(normal,viewMatrix),n2=nw*nw;irradiance+=((nw.x>0.?uA[0]:uA[1])*n2.x+(nw.y>0.?uA[2]:uA[3])*n2.y+(nw.z>0.?uA[4]:uA[5])*n2.z)*uEsc;
   float bor=pow(1.-max(dot(normal,geometryViewDir),0.),3.);reflectedLight.indirectDiffuse+=bor*(uA[0]+uA[1]+uA[2]+uA[4]+uA[5])*.35*diffuseColor.rgb;\n`)})}
const base={};
function matP(q){if(base[q])return base[q];const b={};for(const p of['body','head'])b[p]={map:gx(q+'_'+p),normalMap:gn(q+'_'+p+'_n'),roughnessMap:gn(q+'_'+p+'_r')};if(q!='pac'){b.extra={map:gx(q+'_extra')};if(q=='heroe'||q=='jefe')b.extra.normalMap=gn(q+'_extra_n')}return base[q]=b}
for(const q of QUIEN)matP(q);
export const CL={};
// ---- detalle: tres versiones de cada malla que comparten vértices; se cambia solo la lista de triángulos
function detalles(g,heroe){if(g.userData.det)return g.userData.det;const P=g.attributes.position,I=g.index,n=I.count,p=new Float32Array(P.count*3),ix=new Uint32Array(n);for(let i=0;i<P.count;i++){p[i*3]=P.getX(i);p[i*3+1]=P.getY(i);p[i*3+2]=P.getZ(i)}for(let i=0;i<n;i++)ix[i]=I.getX(i);
  const haz=(k,er)=>{const o=new T.BufferGeometry;for(const a in g.attributes)o.setAttribute(a,g.attributes[a]);const[r]=SIM.simplify(ix,p,3,Math.floor(n*k/3)*3,er);o.setIndex(new T.BufferAttribute(P.count<65536?Uint16Array.from(r):r,1));return o};
  const k=heroe&&n>9e4?.4:1;return g.userData.det=[k<1?haz(k,.004):g,haz(.45*k,.01),haz(.2*k,.03)]}
export function detalle(h,n){if(h.det===n)return;h.det=n;for(const m of h.mallas)m.geometry=m.userData.det[n]}
export function crea(q){const g=clona(mods[q].v),u={value:Array.from({length:6},()=>new T.Vector3)},r=new T.Group;r.add(g);const h={g:r,u,q,hue:{},mallas:[]};
  g.traverse(o=>{if(o.isBone||o.name=='Bip01')h.hue[o.name.replace(/^Bip01_?/,'')||'raiz']=o;if(o.isSkinnedMesh){const p=/head/.test(o.material.name)?'head':/body/.test(o.material.name)?'body':'extra';const b=matP(q)[p],piel=p!='extra'&&q!='heroe';
    o.material=personaje(new T.MeshStandardMaterial({...b,roughness:1,metalness:0,...(p=='extra'?{roughness:.85,side:T.DoubleSide,...(q=='heroe'||q=='jefe'?{}:{alphaTest:.35})}:{})}),u);o.userData.p=p;o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;o.userData.det=detalles(o.geometry,q=='heroe');h.mallas.push(o)}});detalle(h,0);
  h.mez=new T.AnimationMixer(g);h.acc={};return h}
export const accion=(h,n)=>h.acc[n]??=(()=>{const a=h.mez.clipAction(CL[n]);a.play();a.setEffectiveWeight(0);return a})();
function b64(s,C){const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new C(a.buffer)}
// ---- plantas: la geometría y la luz se cambian enteras
export let nv=1;const mundo=[],crudo={};
function alza(j,bin){for(const m of mundo){S.remove(m);m.geometry.dispose()}mundo.length=0;N=j;
  for(const n in j.m){const d=j.m[n],g=new T.BufferGeometry,at=(k,C,s,no)=>d[k]&&new T.BufferAttribute(new C(bin,d[k][0],d[k][1]),s,no);g.setAttribute('position',at('p',Float32Array,3));g.setAttribute('normal',at('n',Int8Array,3,true));g.setAttribute('uv',at('u',Float32Array,2));if(d.l)g.setAttribute('l',at('l',Float32Array,2));if(d.c){g.setAttribute('color',at('c',Uint8Array,3,true));g.setAttribute('luz',at('z',Uint8Array,3,true))}g.setIndex(at('i',Uint32Array,1));
    const m=new T.Mesh(g,MT[n]);m.name=n;m.matrixAutoUpdate=false;const opa=!['sangre','lampara','pantalla','rotulo','noche','papel','cartel'].includes(n);m.castShadow=opa&&!['suelo','techo'].includes(n);m.receiveShadow=!['lampara','pantalla','rotulo','noche'].includes(n);if(n=='sangre')m.renderOrder=1;S.add(m);mundo.push(m)}
}
const suelta_=(n,lm)=>new Promise((ok,no)=>new T.ImageLoader().load('a/'+n+'.webp',i=>{const t=new T.Texture(i);t.colorSpace=T.SRGBColorSpace;if(lm){t.generateMipmaps=false;t.minFilter=T.LinearFilter}else t.anisotropy=8;t.needsUpdate=true;ok(t)},undefined,()=>no(Error('No cargó '+n))));
export const precarga=n=>crudo[n]??=Promise.all([fetch(`a/nivel${n}.json`).then(r=>r.json()),bin(`nivel${n}_g`),suelta_('lm'+n,1),suelta_('carteles'+n)]).catch(e=>{crudo[n]=null;throw e});
export async function nivel(n){const[j,b,lm,ca]=await precarga(n);alza(j,b);if(M.lm.value!=lm)M.lm.value.dispose();if(MT.cartel.map!=ca)MT.cartel.map.dispose();M.lm.value=lm;for(const k of['cartel','pantalla','rotulo'])MT[k].map=ca;for(const a of act){a.l=null;a.w=0}nv=n}
export async function carga(av){const iv=setInterval(()=>av(prog.n/prog.t),60);
  try{const[j,bin]=await datos;N=j;for(const q in mods)mods[q].v=(await mods[q]).scene;const A=await ani;
  for(const n in A){const c=A[n];let L=Math.min(c.n,120);const tm=Array.from({length:L},(_,i)=>i*c.dt),tr=[];
    for(const k in c.t){const[b,p]=k.split('|'),nm=b.replace(/ /g,'_');if(/Nub/.test(nm))continue;if(p=='q'){const i=b64(c.t[k],Int16Array),f=new Float32Array(L*4);for(let x=0;x<L*4;x++)f[x]=i[x]/32767;tr.push(new T.QuaternionKeyframeTrack(nm+'.quaternion',tm,f))}
      else if(b=='Bip01'){const f=b64(c.t[k],Float32Array).slice(0,L*3),z0=f[2],zf=f[L*3-1];for(let x=0;x<L;x++){f[x*3]*=1;f[x*3+2]-=z0+(zf-z0)*x/(L-1)}tr.push(new T.VectorKeyframeTrack(nm+'.position',tm,f))}}
    CL[n]=new T.AnimationClip(n,tm[L-1],tr)}
  crudo[1]=[j,bin,M.lm.value,MT.cartel.map];alza(j,bin);
  await Promise.all([...cola,SIM.ready])}finally{clearInterval(iv)}av(1)}
// ---- sondas
const ZE=Array.from({length:18},()=>0);
export function ambiente(x,z,u,k=1){const c=N.son,fx=x-.5,fz=z-.5,i0=Math.floor(fx),j0=Math.floor(fz);let w=0;const s=ZE.fill(0);
  for(let a=0;a<2;a++)for(let b=0;b<2;b++){const p=c[(i0+a)+','+(j0+b)];if(!p)continue;const q=Math.abs(1-a-(fx-i0))*Math.abs(1-b-(fz-j0))+.001;w+=q;for(let i=0;i<18;i++)s[i]+=q*Math.pow(p[i]/255,2.2)}
  if(!w)return;for(let i=0;i<6;i++)u.value[i].lerp(ZV.set(s[i*3]/w,s[i*3+1]/w,s[i*3+2]/w).addScalar(.006),k)}
const ZV=new T.Vector3;
// ---- lámparas cercanas y visibles
const act=Array.from({length:NL},()=>({l:null,w:0}));
export function lamparas(x,z,dt,ve){const c=N.luces.map((l,i)=>({i,l,d:Math.hypot(l[0]-x,l[2]-z)})).filter(o=>o.d<16&&ve(x,z,o.l[0],o.l[2])).sort((a,b)=>a.d-b.d).slice(0,NL);
  for(const a of act){if(!a.l)continue;const on=c.some(o=>o.l==a.l);a.w+=((on?1:0)-a.w)*Math.min(1,dt*4);if(!on&&a.w<.02)a.l=null}
  for(const o of c)if(!act.some(a=>a.l==o.l)){const f=act.find(a=>!a.l);if(f){f.l=o.l;f.w=0}}
  act.forEach((a,i)=>{if(a.l){const l=a.l,k=a.w*l[6]*.011;U.lp.value[i].set(l[0],l[1],l[2]);U.lc.value[i].set(l[3]*k,l[4]*k,l[5]*k)}else U.lc.value[i].set(0,0,0)})}
// ---- linterna
export const lin=new T.SpotLight(0xfff1d8,95,20,.47,.75,1.7);lin.castShadow=true;lin.shadow.mapSize.set(1024,1024);lin.shadow.camera.near=.25;lin.shadow.camera.far=18;lin.shadow.bias=-.0006;lin.shadow.normalBias=.025;S.add(lin,lin.target);
{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),g=x.createRadialGradient(128,128,4,128,128,126);g.addColorStop(0,'#fff');g.addColorStop(.32,'#fff');g.addColorStop(.42,'#b9b9b9');g.addColorStop(.75,'#8a8a8a');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,256,256);x.globalAlpha=.035;x.strokeStyle='#000';for(let i=1;i<7;i++){x.lineWidth=3+i%3*2;x.beginPath();x.arc(128,128,i*17,0,7);x.stroke()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;lin.map=t}
// haz y polvo
const hazM=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{k:{value:1}},vertexShader:'varying vec3 vP,vN,vV;void main(){vP=position;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}',fragmentShader:'uniform float k;varying vec3 vP,vN,vV;void main(){float f=abs(dot(normalize(vN),normalize(vV)));float z=vP.z;gl_FragColor=vec4(vec3(1.,.93,.8)*pow(f,2.4)*.085*k*smoothstep(0.,.5,z)*exp(-z*.42),1.);}'});
{const g=new T.ConeGeometry(2.6,6,40,1,true);g.translate(0,-3,0);g.rotateX(-Math.PI/2);var haz=new T.Mesh(g,hazM);haz.renderOrder=3;S.add(haz)}
export{haz};
const NP=260,pg=new T.BufferGeometry,pp=new Float32Array(NP*3);for(let i=0;i<NP*3;i++)pp[i]=Math.random()*9;pg.setAttribute('position',new T.BufferAttribute(pp,3));
const polM=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:U.t,c:{value:new T.Vector3},lo:{value:new T.Vector3},ld:{value:new T.Vector3},on:{value:1},h:{value:800}},vertexShader:`uniform float t,h,on;uniform vec3 c,lo,ld;varying float v;void main(){vec3 p=position+vec3(sin(t*.11+position.y),t*.035,cos(t*.09+position.x))*.6;p=mod(p-c+4.5,9.)-4.5+c;vec3 d=p-lo;float l=length(d);float a=smoothstep(.86,.97,dot(d/l,ld));vec4 m=viewMatrix*vec4(p,1.);float z=-m.z;v=(a*on*.45/(1.+l*l*.12)+.012)*smoothstep(.35,1.2,z);gl_Position=projectionMatrix*m;gl_PointSize=clamp(h*.0052/z,1.,5.);}`,fragmentShader:'varying float v;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.94,.84)*v*smoothstep(.5,.1,r),1.);}'});
const pol=new T.Points(pg,polM);pol.frustumCulled=false;pol.renderOrder=4;S.add(pol);
// ---- posproceso
const FIN={uniforms:{tDiffuse:{value:null},t:{value:0},dan:{value:0},bajo:{value:0},exp:{value:1.5},res:{value:new T.Vector2}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D tDiffuse;uniform float t,dan,bajo,exp;uniform vec2 res;varying vec2 u;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec2 d=u-.5;float r=dot(d,d);vec2 ca=d*r*.010*(1.+dan*5.);vec3 c=vec3(texture2D(tDiffuse,u-ca).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u+ca).b);
 c=aces(c*exp);float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,.86-bajo*.6);c*=mix(vec3(.80,1.,1.07),vec3(1.04,1.,.94),smoothstep(0.,.55,l));
 c*=1.-smoothstep(.12,.62,r*(1.25+bajo*1.3))*.92;c=mix(c,vec3(.30,.0,.0)*(l+.25),clamp(dan*smoothstep(.04,.38,r)*1.4,0.,.9));
 c=pow(c,vec3(1./2.2));c+=(h(gl_FragCoord.xy+fract(t)*61.)-.5)*.028;gl_FragColor=vec4(c,1.);}`};
const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4});export const comp=new EffectComposer(R,rt);comp.addPass(new RenderPass(S,cam));const flo=new UnrealBloomPass(new T.Vector2(4,4),.34,.6,1.05);comp.addPass(flo);export const fin=new ShaderPass(FIN);comp.addPass(fin);fin.renderToScreen=true;
// ---- calidad: solo baja, nunca sube, para que no haya saltos de brillo
export let Q=tactil?1:2;export function ponQ(q){Q=q;tam=''}let tam='';
function mide(){const w=gl.clientWidth,h=gl.clientHeight,k=w+'x'+h+Q;if(k==tam||!w)return;tam=k;const mx=[4.2e5,9.5e5,2.4e6][Q],d=Math.min(devicePixelRatio||1,[1,1.5,2][Q],Math.sqrt(mx/(w*h)));for(const r of[comp.renderTarget1,comp.renderTarget2])if(r.samples!=(Q?4:0)){r.samples=Q?4:0;r.dispose()}
  R.setPixelRatio(d);R.setSize(w,h,false);comp.setPixelRatio(d);comp.setSize(w,h);flo.enabled=Q>0;const s=[512,1024,1536][Q];if(lin.shadow.mapSize.x!=s){lin.shadow.mapSize.set(s,s);lin.shadow.map?.dispose();lin.shadow.map=null}cam.aspect=w/h;cam.updateProjectionMatrix();polM.uniforms.h.value=h*d}
let su=0,nn=0;export function ritmo(dt){if(dt>.25||window.FIJA)return;su+=dt;if(++nn<120)return;const m=su/nn;su=nn=0;if(m>.030&&Q>0)ponQ(Q-1)}
const va=new T.Vector3;
export function pinta(t){mide();U.t.value=t;fin.uniforms.t.value=t;polM.uniforms.c.value.copy(cam.position);polM.uniforms.lo.value.copy(lin.position);polM.uniforms.ld.value.copy(lin.target.position).sub(lin.position).normalize();polM.uniforms.on.value=lin.intensity>1?1:0;haz.visible=lin.intensity>1;haz.position.copy(lin.position);haz.lookAt(lin.target.position);R.info.reset();comp.render()}
