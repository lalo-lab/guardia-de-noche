// Todo el sonido se genera en el momento
let C,Mx,rv,am,on=true;const N=()=>C.currentTime;let ru;
export function inicia(){if(C){C.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;C=new A;Mx=C.createGain();Mx.gain.value=on?.8:0;const k=C.createDynamicsCompressor();k.threshold.value=-14;k.ratio.value=5;Mx.connect(k).connect(C.destination);
  ru=C.createBuffer(1,C.sampleRate*2,C.sampleRate);const d=ru.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const ir=C.createBuffer(2,C.sampleRate*2.6,C.sampleRate);for(let c=0;c<2;c++){const x=ir.getChannelData(c);let l=0;for(let i=0;i<x.length;i++){const t=i/x.length;l+=((Math.random()*2-1)-l)*(.55-t*.45);x[i]=l*Math.pow(1-t,3.2)}}rv=C.createConvolver();rv.buffer=ir;const g=C.createGain();g.gain.value=.55;rv.connect(g).connect(Mx);
  // zumbido y viento
  am=C.createGain();am.gain.value=.0;am.connect(Mx);am.gain.linearRampToValueAtTime(1,N()+4);
  for(const[f,v,t]of[[41,.10,'sine'],[43.2,.08,'sine'],[61.5,.035,'triangle'],[100,.010,'sawtooth']]){const o=C.createOscillator(),q=C.createGain(),fi=C.createBiquadFilter();fi.type='lowpass';fi.frequency.value=220;o.type=t;o.frequency.value=f;q.gain.value=v;const l=C.createOscillator(),lg=C.createGain();l.frequency.value=.03+Math.random()*.06;lg.gain.value=v*.6;l.connect(lg).connect(q.gain);l.start();o.connect(fi).connect(q).connect(am);o.start()}
  const w=C.createBufferSource();w.buffer=ru;w.loop=true;const wf=C.createBiquadFilter();wf.type='bandpass';wf.frequency.value=260;wf.Q.value=1.5;const wg=C.createGain();wg.gain.value=.035;const wl=C.createOscillator(),wlg=C.createGain();wl.frequency.value=.07;wlg.gain.value=130;wl.connect(wlg).connect(wf.frequency);wl.start();w.connect(wf).connect(wg).connect(am);w.start()}
export function silencia(v){on=v;if(Mx)Mx.gain.setTargetAtTime(v?.8:0,N(),.05)}
const ofw={x:0,z:0,y:0};export const oyente=(x,z,yaw)=>{ofw.x=x;ofw.z=z;ofw.y=yaw};
function sal(p,v,wet=.5){const g=C.createGain();let vol=v,pan=0;if(p){const dx=p.x-ofw.x,dz=p.z-ofw.z,d=Math.hypot(dx,dz);vol*=1/(1+d*d*.045);pan=d>.3?-(dx*Math.cos(ofw.y)-dz*Math.sin(ofw.y))/d*.75:0}g.gain.value=vol;const s=C.createStereoPanner?C.createStereoPanner():null;if(s){s.pan.value=pan;g.connect(s);s.connect(Mx);const w=C.createGain();w.gain.value=wet;s.connect(w).connect(rv)}else g.connect(Mx);return g}
function rui(o,t,dur,f,q,v,tipo='bandpass',f2,at=.003){const s=C.createBufferSource();s.buffer=ru;s.loop=true;const b=C.createBiquadFilter();b.type=tipo;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+dur);b.Q.value=q;const g=C.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(b).connect(g).connect(o);s.start(t,Math.random());s.stop(t+dur+.05)}
function ton(o,t,dur,f,f2,v,tipo='sine',at=.004){const s=C.createOscillator(),g=C.createGain();s.type=tipo;s.frequency.setValueAtTime(f,t);s.frequency.exponentialRampToValueAtTime(Math.max(1,f2),t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(g).connect(o);s.start(t);s.stop(t+dur+.05)}
function voz(o,t,dur,f0,v,ron=.5,abre=1){const s=C.createOscillator(),s2=C.createOscillator(),m=C.createGain(),lf=C.createOscillator(),lg=C.createGain();s.type='sawtooth';s2.type='square';s2.frequency.value=f0*.502;for(const[x,k]of[[s,1],[s2,.502]]){x.frequency.setValueAtTime(f0*k*.86,t);x.frequency.linearRampToValueAtTime(f0*k*1.12,t+dur*.35);x.frequency.linearRampToValueAtTime(f0*k*.7,t+dur)}lf.frequency.value=22+Math.random()*16;lg.gain.value=f0*ron*.35;lf.connect(lg);lg.connect(s.frequency);lg.connect(s2.frequency);m.gain.setValueAtTime(0,t);m.gain.linearRampToValueAtTime(v,t+dur*.2);m.gain.setValueAtTime(v*.8,t+dur*.6);m.gain.exponentialRampToValueAtTime(.001,t+dur);
  for(const[f,q,k]of[[430*abre,6,1],[880*abre,8,.55],[2350,9,.16]]){const b=C.createBiquadFilter();b.type='bandpass';b.frequency.setValueAtTime(f*.8,t);b.frequency.linearRampToValueAtTime(f*1.15,t+dur*.4);b.frequency.linearRampToValueAtTime(f*.75,t+dur);b.Q.value=q;const g=C.createGain();g.gain.value=k*2.2;s.connect(b);s2.connect(b);b.connect(g).connect(m)}m.connect(o);for(const x of[s,s2,lf]){x.start(t);x.stop(t+dur+.05)}rui(o,t,dur,900*abre,1.2,v*.22,'bandpass',500,dur*.3)}
const F={
 paso:(p,v=1)=>{const o=sal(p,.16*v,.7),t=N();rui(o,t,.06,190+Math.random()*60,1,1.4,'lowpass');rui(o,t+.012,.05,1900+Math.random()*900,2,.16)},
 arrastra:p=>{const o=sal(p,.20,.7);rui(o,N(),.34,700,.8,.35,'bandpass',420,.09)},
 dardo:()=>{const o=sal(null,.55,.6),t=N();rui(o,t,.16,2600,.7,.9,'bandpass',500);rui(o,t,.05,300,.7,1.3,'lowpass');ton(o,t,.09,210,60,.8)},
 seco:()=>{const o=sal(null,.4,.2);rui(o,N(),.03,3200,3,.8)},
 recarga:()=>{const o=sal(null,.4,.3),t=N();rui(o,t,.05,1500,3,.9);rui(o,t+.5,.05,900,3,1);rui(o,t+.98,.07,2300,3,1);ton(o,t+.98,.05,300,120,.4)},
 impacto:p=>{const o=sal(p,.6,.5),t=N();rui(o,t,.09,500,1,1.2,'lowpass');rui(o,t,.04,2600,3,.4)},
 pared:p=>{const o=sal(p,.35,.6);rui(o,N(),.05,3600,4,.8)},
 gemido:(p,f=95)=>voz(sal(p,.34,.8),N(),1.3+Math.random()*1.3,f*(.85+Math.random()*.3),.55,.6),
 alerta:(p,f=130)=>voz(sal(p,.7,.9),N(),.9,f*1.25,.8,1,1.5),
 ataque:(p,f=130)=>voz(sal(p,.8,.6),N(),.6,f*1.5,.9,1.2,1.8),
 duerme:(p,f=90)=>voz(sal(p,.55,.8),N(),1.5,f*.72,.7,.3,.75),
 cuerpo:p=>{const o=sal(p,.7,.7),t=N();rui(o,t,.2,120,1,2,'lowpass');ton(o,t,.18,85,38,1)},
 golpe:()=>{const o=sal(null,.8,.4),t=N();rui(o,t,.14,260,.8,2,'lowpass');ton(o,t,.2,120,40,1);voz(o,t+.03,.35,150,.35,.2,1.2)},
 mazo:p=>{const o=sal(p,1.5,1),t=N();ton(o,t,.9,95,26,1.4);rui(o,t,.5,200,.7,2.4,'lowpass');rui(o,t,.14,2100,1,.7);for(const f of[523,871,1310])ton(o,t,1.1,f,f*.985,.10)},
 aire:p=>rui(sal(p,.8,.4),N(),.4,380,1.2,1.2,'bandpass',1300,.16),
 coge:()=>{const o=sal(null,.25,.4),t=N();rui(o,t,.05,1900,2,.7);ton(o,t+.03,.3,660,655,.25);ton(o,t+.12,.4,990,985,.2)},
 oxigeno:()=>{const o=sal(null,.4,.3),t=N();rui(o,t,1.1,3600,.7,.6,'bandpass',2200,.25);rui(o,t+1.2,.8,1500,.7,.35,'bandpass',800,.25)},
 clave:()=>{const o=sal(null,.3,1),t=N();ton(o,t,2.4,220,219,.4);ton(o,t,2.4,233,232,.3);ton(o,t,2,55,54,.8)},
 puerta:p=>{const o=sal(p,.8,1),t=N();rui(o,t,.1,300,1,2,'lowpass');voz(o,t+.08,1.2,60,.22,.1,2.2);rui(o,t+1.2,.2,150,1,2,'lowpass')},
 susto:()=>{const o=sal(null,.55,1),t=N();for(const f of[311,329,466,494,739])ton(o,t,2.2,f,f*1.03,.2,'sawtooth',.02);ton(o,t,1.8,70,30,1.2)},
 latido:v=>{const o=sal(null,.9*v,.1),t=N();ton(o,t,.13,62,38,1);ton(o,t+.19,.13,56,34,.8)},
 bipm:p=>ton(sal(p,.5,.6),N(),.11,940,940,1),
 planom:p=>ton(sal(p,.45,.6),N(),2.8,940,940,1),
 chapa:p=>{const o=sal(p,1.6,1),t=N();rui(o,t,.35,180,.7,2.4,'lowpass');rui(o,t,.2,1700,1.2,.9);ton(o,t,.7,74,30,1.3);for(const f of[211,348,587,912])ton(o,t,1.6,f,f*.97,.11)},
 aporrea:p=>{const o=sal(p,1.2,.9),t=N();for(const d of[0,.17+Math.random()*.08]){rui(o,t+d,.16,230,.8,1.8,'lowpass');ton(o,t+d,.4,96,52,.9);ton(o,t+d,.6,348,340,.08)}},
 metal:p=>{const o=sal(p,1.1,1),t=N();for(let i=0;i<7;i++){const d=i*.09+Math.random()*.12;for(const f of[1240,1893,2710])ton(o,t+d,.5,f*(.8+Math.random()*.5),f*.9,.10);rui(o,t+d,.06,3200,2,.5)}},
 susurro:p=>{const o=sal(p,.7,.8),t=N();for(let i=0;i<6;i++)rui(o,t+i*.22+Math.random()*.06,.2,[1500,2600,1100,3100,1900,2300][i],5,.8,'bandpass',[2200,1700,1600,2100,1300,900][i],.05)},
 roce:p=>{const o=sal(p,.6,1),t=N();rui(o,t,.9,900,.8,.5,'bandpass',350,.3);rui(o,t+1,.6,700,.8,.4,'bandpass',300,.2)},
 lejos:p=>{const o=sal(p,1.4,1);voz(o,N(),2.4,170,.5,.4,1.3)},
 olfa:p=>{const o=sal(p,.6,.5),t=N();for(let i=0;i<3;i++)rui(o,t+i*.24,.15,1700+i*250,1.6,.7,'bandpass',2600,.05)},
 taladro:p=>{const o=sal(p,.55,.6),t=N();ton(o,t,1.1,140,430,.35,'sawtooth',.08);rui(o,t,1.1,3300,1.5,.35,'bandpass',4600,.1)},
 fuga:p=>rui(sal(p,.5,.4),N(),1.5,5200,.6,.5,'bandpass',4600,.4),
 bip:v=>ton(sal(null,.05*v,.3),N(),.09,880,880,1),
 respira:v=>{const o=sal(null,.12*v,.2),t=N();rui(o,t,.8,1300,.8,.6,'bandpass',1900,.35);rui(o,t+1,1,900,.8,.6,'bandpass',500,.3)},
 plano:()=>ton(sal(null,.10,.6),N(),3.5,880,880,1),
 jefe:p=>{const o=sal(p,1.1,1),t=N();voz(o,t,1.7,64,1,.9,.9);voz(o,t+.03,1.6,97,.4,1,1.1)}
};
export function s(n,...a){if(!C||!on||C.state!='running')return;try{F[n](...a)}catch(e){console.warn(n,e)}}
export const tension=v=>{if(am&&C)am.gain.setTargetAtTime(.8+v*1.4,N(),1.2)};

// app o pestaña en segundo plano
export const duerme=x=>{try{C&&(x?C.suspend():C.resume())}catch{}};
