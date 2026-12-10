import {readFileSync} from 'node:fs';import {JSDOM,VirtualConsole} from 'jsdom';
const html=readFileSync('/home/claude/trader_v4.html','utf8').replace('window.__trader={','window.__trader={srvSync,senSync,renderSen,renderLV,go,SS:()=>S,');
const errs=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>errs.push(String(e.message).slice(0,160)));
const files={'state.enc.json':'/tmp/pil2/out2/state.enc.json','senales.enc.json':'/tmp/pil2/out2/senales.enc.json'};let asked=[];
const st={cap0:10000,cash:10000,pos:[],closed:[],eq:[],log:[],gh:'diazsantamariaivan-lgtm/trader-datos',srv:true,srvKey:'clave-de-prueba-123',srvAt:0};
const dom=new JSDOM(html,{url:'https://x.github.io/trader-datos/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){const ctx=new Proxy(function(){},{get:(t,k)=>k==='measureText'?(()=>({width:10})):(()=>ctx),set:()=>true,apply:()=>ctx});w.HTMLCanvasElement.prototype.getContext=()=>ctx;
 w.fetch=async u=>{u=String(u);for(const k in files)if(u.includes('/bot/'+k)){asked.push(k);const t=readFileSync(files[k],'utf8');return{ok:true,status:200,json:async()=>JSON.parse(t),text:async()=>t};}return{ok:false,status:404,json:async()=>({}),text:async()=>''};};
 w.localStorage.setItem('traderamano.v4',JSON.stringify(st));w.localStorage.setItem('tm.key','clave-de-prueba-123');}});
await new Promise(r=>setTimeout(r,1500));const w=dom.window,T=w.__trader,S=T.SS();let bad=0;const ok=(c,m)=>{console.log(c?'✔':'✘',m);if(!c)bad++;};
S.srv=true;S.srvKey='clave-de-prueba-123';S.gh='diazsantamariaivan-lgtm/trader-datos';S.srvAt=0;
await T.srvSync();
ok(asked.includes('senales.enc.json')&&!!S.sen,'1 el móvil descarga y descifra la cartera de señales del piloto ('+(S.sen?S.sen.pos.length+' abiertas':'sin datos')+')');
ok(S.sen&&S.sen.pos.every(p=>p.s&&p.entry>0&&p.costEur>0),'2 las posiciones llegan con valor, precio y coste');
S.sen.closed=[{s:'AAA',nm:'Alfa',entry:10,exit:11,pnl:90,pct:9,why:'objetivo',days:6,close:Date.now()-864e5,nw:2},{s:'BBB',nm:'Beta',entry:10,exit:9.5,pnl:-48,pct:-4.8,why:'stop',days:3,close:Date.now()-2*864e5,nw:null}];S.sen.nClosed=2;
T.go('lab');T.renderLV();const t=w.document.getElementById('senBox').textContent.replace(/\s+/g,' ');
ok(/Cartera de señales del piloto/.test(t)&&/Valor total/.test(t)&&/Abiertas \(3\)/.test(t)&&/Cerradas \(2\)/.test(t),'3 aparece el apartado en Lab con abiertas y cerradas');
ok(/Alfa/.test(t)&&/\+9,0 %/.test(t)&&/Beta/.test(t)&&/−4,8 %/.test(t)&&/noticias \+2/.test(t)&&/50 % con ganancia/.test(t),'4 las cerradas muestran resultado, motivo, noticias y % de acierto');
ok(w.document.getElementById('lvBox').textContent.length>20,'5 el laboratorio sigue debajo');
// sin enlace con el piloto: no aparece
S.srv=false;T.renderSen();ok(w.document.getElementById('senBox').innerHTML==='','6 sin piloto conectado no aparece nada');
// piloto sin datos aun
S.srv=true;S.sen=null;T.renderSen();ok(/Todavía no hay datos/.test(w.document.getElementById('senBox').textContent),'7 si aún no existe, avisa sin errores');
files['senales.enc.json']='/nonexistent';S.srvAt=0;let e2=null;try{await T.srvSync();}catch(e){e2=e;}ok(!e2,'8 si el fichero de señales no existe en GitHub, la sincronización no falla');
console.log('errores',errs.slice(0,3));console.log(bad?'FALLOS '+bad:'SEÑALES VISTA OK');process.exit(0);
