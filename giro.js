// Giroscopio: convierte el movimiento del teléfono en giros de cámara
import{T}from'./motor.js';
const LS='guardia-giro2',q=new T.Quaternion,ant=new T.Quaternion,d=new T.Quaternion,eu=new T.Euler,ej=new T.Quaternion,X90=new T.Quaternion(-Math.SQRT1_2,0,0,Math.SQRT1_2),Z=new T.Vector3(0,0,1),ra=Math.PI/180;
export const giro={modo:1,sens:1,vivo:false,yaw:0,pit:0,estado:'sin pedir'};
export const MODOS=['no','al apuntar','siempre'],SENS=[['baja',.8],['media',1.4],['alta',2.2]];
try{const c=JSON.parse(localStorage.getItem(LS));if(c){giro.modo=c.modo;giro.sens=c.sens}}catch{}
export const recuerda=()=>{try{localStorage.setItem(LS,JSON.stringify({modo:giro.modo,sens:giro.sens}))}catch{}};
let hay=false,oye=false;
function lee(e){if(e.alpha===null||e.beta===null||e.gamma===null)return;giro.vivo=true;
  const a=(screen.orientation?.angle??window.orientation??0)*ra;eu.set(e.beta*ra,e.alpha*ra,-e.gamma*ra,'YXZ');q.setFromEuler(eu).multiply(X90).multiply(ej.setFromAxisAngle(Z,-a));
  if(hay&&a===lee.a){d.copy(ant).invert().multiply(q);if(d.w<0)d.set(-d.x,-d.y,-d.z,-d.w);const lx=2*d.x,ly=2*d.y;d.copy(q).multiply(ej.copy(ant).invert());const wy=2*d.y*(d.w<0?-1:1);
    const y=Math.abs(wy)>Math.abs(ly)?wy:ly,m=Math.hypot(lx,y),k=Math.min(1,m/.0016);if(m<.6){giro.yaw+=y*k;giro.pit+=lx*k}}
  lee.a=a;ant.copy(q);hay=true}
export function toma(){const r=[giro.yaw,giro.pit];giro.yaw=giro.pit=0;return r}
// Hay que llamarla desde un toque. Devuelve true si llegan datos del sensor.
export async function pide(){
  if(giro.vivo)return true;
  let previo=null;try{const f=window.DeviceOrientationEvent?.requestPermission;if(f)previo=f.call(window.DeviceOrientationEvent).catch(()=>null)}catch{}
  try{const p=window.claude?.use?await Promise.race([claude.use('permissions'),new Promise(r=>setTimeout(()=>r(null),4000))]):null;if(p){const s=await p.state?.('motion');if(s==='unavailable'){giro.estado='no disponible';return false}if(s!=='granted')await p.request(['motion'])}}catch{}
  await previo;if(!oye){oye=true;addEventListener('deviceorientation',lee)}
  for(let i=0;i<15&&!giro.vivo;i++)await new Promise(r=>setTimeout(r,100));
  giro.estado=giro.vivo?'activo':'no disponible';return giro.vivo}
