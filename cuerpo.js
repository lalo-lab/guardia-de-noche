// Cuerpos: cinemática inversa, giros en espacio de mundo y caída física
import{T}from'./motor.js';
const V=()=>new T.Vector3,Qn=()=>new T.Quaternion,a=V(),b=V(),c=V(),d=V(),e=V(),f=V(),q1=Qn(),q2=Qn(),q3=Qn();
export const pos=(o,v)=>v.setFromMatrixPosition(o.matrixWorld);
export function giraW(o,dq){o.parent.getWorldQuaternion(q3);q1.copy(q3).invert().multiply(dq).multiply(q3);o.quaternion.premultiply(q1);o.updateMatrixWorld(true)}
const ej=Qn();export const giraEje=(o,ax,an)=>{if(o&&Math.abs(an)>1e-4)giraW(o,ej.setFromAxisAngle(ax,an))};
function apunta(o,hijo,des){pos(o,a);pos(hijo,b);b.sub(a).normalize();c.copy(des).sub(a).normalize();giraW(o,q2.setFromUnitVectors(b,c))}
const g0=Qn(),g1=Qn(),g2=Qn(),co=V(),ta=V();
// brazo de dos huesos hacia tg con el codo hacia polo; w mezcla con la animación
export function brazo(h,L,tg,polo,w=1){const A=h.hue[L+'_UpperArm'],F=h.hue[L+'_Forearm'],H=h.hue[L+'_Hand'];if(w<.01)return;g0.copy(A.quaternion);g1.copy(F.quaternion);
  pos(A,d);pos(F,e);pos(H,f);const l1=d.distanceTo(e),l2=e.distanceTo(f);ta.copy(tg);co.copy(ta).sub(d);let D=co.length();const mx=(l1+l2)*.995;if(D>mx){co.multiplyScalar(mx/D);ta.copy(d).add(co);D=mx}
  co.normalize();const x=(l1*l1-l2*l2+D*D)/(2*D),y=Math.sqrt(Math.max(0,l1*l1-x*x));f.copy(polo).addScaledVector(co,-polo.dot(co)).normalize();const el=e.copy(d).addScaledVector(co,x).addScaledVector(f,y);const el2=el.clone();
  apunta(A,F,el2);apunta(F,H,ta);
  if(w<1){g2.copy(A.quaternion);A.quaternion.copy(g0).slerp(g2,w);g2.copy(F.quaternion);F.quaternion.copy(g1).slerp(g2,w);A.updateMatrixWorld(true)}}
const m1=new T.Matrix4,m2=new T.Matrix4,x1=V(),y1=V(),z1=V(),x2=V(),y2=V(),z2=V();
const base=(m,x,y,z,fw,up)=>{z.copy(fw).normalize();x.crossVectors(up,z).normalize();y.crossVectors(z,x);return m.makeBasis(x,y,z)};
// orienta la mano: dedos hacia df, pulgar hacia dp; cierra los dedos
const hq=Qn();
export function mano(h,L,df,dp,cie=1.1,w=1){const H=h.hue[L+'_Hand'],D2=h.hue[L+'_Finger2'],D0=h.hue[L+'_Finger0'];pos(H,a);pos(D2,b).sub(a);pos(D0,c).sub(a);base(m1,x1,y1,z1,b,c);base(m2,x2,y2,z2,df,dp);m1.transpose();m2.multiply(m1);if(w>.01){hq.copy(H.quaternion);giraW(H,q2.setFromRotationMatrix(m2));if(w<1){q2.copy(H.quaternion);H.quaternion.copy(hq).slerp(q2,w);H.updateMatrixWorld(true)}}
  pos(H,a);pos(D0,c).sub(a);pos(D2,b).sub(a);base(m1,x1,y1,z1,b,c);
  if(cie){const s=L=='R'?1:-1;d.copy(y1).normalize();for(let i=1;i<5;i++){for(const k of['','1','2']){const o=h.hue[L+'_Finger'+i+k];o&&giraEje(o,d,s*cie*(k==''?.8:1))}}}}
// ---- caída física (Verlet)
const PT=['Pelvis','Neck','Head','L_UpperArm','R_UpperArm','L_Forearm','R_Forearm','L_Hand','R_Hand','L_Thigh','R_Thigh','L_Calf','R_Calf','L_Foot','R_Foot'];
const RA=[.13,.08,.12,.07,.07,.05,.05,.05,.05,.11,.11,.07,.07,.06,.06];
const EN=[[0,1],[1,2],[1,3],[1,4],[3,4],[3,9],[4,10],[3,10],[4,9],[9,10],[0,9],[0,10],[0,3],[0,4],[2,3],[2,4],[3,5],[5,7],[4,6],[6,8],[9,11],[11,13],[10,12],[12,14]];
const MI=[[3,7,.32],[4,8,.32],[9,13,.5],[10,14,.5],[11,12,.16],[13,14,.14],[2,0,.62],[7,8,.12],[2,11,.45],[2,12,.45]];
export class Caida{constructor(h,emp,choca,k=1){this.h=h;this.t=0;this.choca=choca;this.k=k;this.p=PT.map(n=>{const v=V();pos(h.hue[n],v);return v});this.r=this.p.map(v=>v.clone());this.o=this.p.map((v,i)=>v.clone().addScaledVector(emp,-(i==1||i==2||i==3||i==4?.022:i<9?.013:.002)));
    this.L=EN.map(([i,j])=>this.p[i].distanceTo(this.p[j]));this.M0=this.marco(new T.Matrix4,this.p).clone();const z=h.hue.raiz;this.rq=z.getWorldQuaternion(Qn());this.rp=pos(z,V());this.P0=this.p[0].clone();this.quieto=0;
    this.lp=h.hue.raiz.position.clone();this.lq={};for(const n in h.hue)this.lq[n]=h.hue[n].quaternion.clone()}
  marco(m,p){a.copy(p[1]).sub(p[0]);b.copy(p[3]).sub(p[4]).add(p[9]).sub(p[10]);return base(m,x1,y1,z1,a,b)}
  paso(dt){if(this.quieto>1)return;this.t+=dt;const n=2,h=dt/n;let mov=0;for(let s=0;s<n;s++){const tono=Math.max(0,1-this.t*2.2);
      this.p.forEach((v,i)=>{const o=this.o[i];a.copy(v).sub(o).multiplyScalar(v.y<RA[i]*this.k+.012?.80:.988);o.copy(v);v.add(a);v.y-=9.8*h*h*(1-tono*.45);mov+=a.length()});
      for(let it=0;it<9;it++){EN.forEach(([i,j],k)=>{const u=this.p[i],w=this.p[j];a.copy(w).sub(u);const l=a.length()||1e-5;a.multiplyScalar((l-this.L[k])/l*.5);u.add(a);w.sub(a)});
        for(const[i,j,l0]of MI){const u=this.p[i],w=this.p[j],lm=l0*this.k;a.copy(w).sub(u);const l=a.length()||1e-5;if(l<lm){a.multiplyScalar((l-lm)/l*.5);u.add(a);w.sub(a)}}
        this.p.forEach((v,i)=>{const y=RA[i]*this.k;if(v.y<y)v.y=y;if(it%3==0)this.choca(v,RA[i])})}}
    if(this.t>1&&mov<.02||this.t>4.5)this.quieto++;this.aplica()}
  aplica(){const h=this.h,M=this.marco(m2,this.p);m1.copy(this.M0).transpose();const D=Qn().setFromRotationMatrix(M.multiply(m1)),z=h.hue.raiz;for(const n in this.lq)h.hue[n].quaternion.copy(this.lq[n]);
    z.parent.getWorldQuaternion(q1).invert();z.quaternion.copy(q1.multiply(D).multiply(this.rq));a.copy(this.rp).sub(this.P0).applyQuaternion(D).add(this.p[0]);z.parent.worldToLocal(a);z.position.copy(a);z.updateMatrixWorld(true);
    const H=h.hue,P=this.p;const s=(x,y,v)=>apunta(H[x],H[y],d.copy(v));// extremidades
    s('Neck','Head',P[2]);for(const[L,i]of[['L',0],['R',1]]){s(L+'_UpperArm',L+'_Forearm',P[5+i]);s(L+'_Forearm',L+'_Hand',P[7+i]);s(L+'_Thigh',L+'_Calf',P[11+i]);s(L+'_Calf',L+'_Foot',P[13+i])}}
}
// avanza la animación partiendo de la pose limpia: un hueso con pista constante no lo reescribe el mezclador y los giros añadidos se acumularían
export function anima(h,dt){const H=h.hue,L=h.lim;if(L)for(const n in L)H[n].quaternion.copy(L[n]);h.mez.update(dt);const l=h.lim??={};for(const n in H)(l[n]??=Qn()).copy(H[n].quaternion)}
// cosas clavadas o agarradas: siguen al hueso sin colgar de él, siempre a tamaño real
const gp=V(),gq=Qn(),ge=V();
export function pega(g,b){b.updateWorldMatrix(true,false);b.matrixWorld.decompose(gp,gq,ge);gq.normalize().invert();g.userData.peg={b,p:g.position.clone().sub(gp).applyQuaternion(gq),q:gq.clone().multiply(g.quaternion)}}
export function siguePeg(g,vis){const k=g.userData.peg;if(!k)return;k.b.matrixWorld.decompose(gp,gq,ge);gq.normalize();g.position.copy(k.p).applyQuaternion(gq).add(gp);g.quaternion.copy(gq).multiply(k.q);g.scale.set(1,1,1);g.visible=vis}
