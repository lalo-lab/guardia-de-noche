// Contador anónimo: suma 1 a un número. No manda datos de la partida ni identificadores, y si falla el juego sigue igual.
const NS='guardia-de-noche-lalolab',BASE='https://abacus.jasoncameron.dev/hit/';
const real=['lalo-lab.github.io','guardia.local'].includes(location.hostname),tipo=matchMedia('(pointer:coarse)').matches?'movil':'pc';
const CL='guardia-contado';let ya=[];try{ya=JSON.parse(localStorage.getItem(CL))||[]}catch{}
// cada partida nueva cuenta de nuevo; repetir un tramo tras morir o recargar, no
export function cuenta(q){try{if(q=='empieza')ya=[];if(ya.includes(q))return;ya.push(q);localStorage.setItem(CL,JSON.stringify(ya))}catch{}
  if(window.CUENTA)window.CUENTA(q);if(!real)return;try{fetch(`${BASE}${NS}/${q}-${tipo}`,{mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,cache:'no-store'}).catch(()=>{})}catch{}}
