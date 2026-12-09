import {readFileSync} from 'node:fs';import {JSDOM,VirtualConsole} from 'jsdom';
const html=readFileSync('/home/claude/trader_v4.html','utf8').replace('window.__trader={','window.__trader={setChart:f=>{chart=f;},updatePositions,closePos,repVentas,cashCalc,sellManual,dayKey,capTot,SS:()=>S,');
const errs=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>errs.push(String(e.message).slice(0,160)));
const st={cap0:10000,cash:10000,pos:[],closed:[],eq:[],log:[],dep:[],mainManual:true};
const dom=new JSDOM(html,{url:'https://x.github.io/trader-datos/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){const ctx=new Proxy(function(){},{get:(t,k)=>k==='measureText'?(()=>({width:10})):(()=>ctx),set:()=>true,apply:()=>ctx});w.HTMLCanvasElement.prototype.getContext=()=>ctx;w.fetch=async()=>({ok:false,status:404,json:async()=>({}),text:async()=>''});w.localStorage.setItem('traderamano.v4',JSON.stringify(st));}});
await new Promise(r=>setTimeout(r,1200));const w=dom.window,T=w.__trader,S=T.SS();let bad=0;const ok=(c,m)=>{console.log(c?'✔':'✘',m);if(!c)bad++;};
const near=(a,b,e=0.02)=>Math.abs(a-b)<e;
S.mainManual=true;S.cap0=10000;S.cash=10000;S.pos=[];S.closed=[];S.dep=[];S.fx={};S.slip=0.15;S.com=1;
const mk=(id,s,cost,entry,stop,target,extra={})=>({id,s,nm:s,cur:'EUR',shares:cost/entry,entry,stop,target,costEur:cost,openTs:Date.now()-5*864e5,openDay:T.dayKey(Date.now()-5*864e5),days:5,manual:true,...extra});
const buy=p=>{S.cash-=p.costEur+S.com;S.pos.push(p);};
// ---- A. la formula del dinero libre coincide con la cartera sana
buy(mk(1,'AAA',1000,10,9,14));buy(mk(2,'BBB',1500,30,27,38));buy(mk(3,'CCC',800,5,4.5,7));
S.cash+=500;S.dep.push({t:Date.now(),a:500});               // ingreso
const pB=S.pos[1];S.cash+=12.5;pB.dv=12.5;                   // dividendo
T.closePos(S.pos[0],{px:12,why:'manual',days:5});            // venta real con la funcion de la app
ok(near(T.cashCalc(),S.cash),'A1 formula del dinero libre = dinero libre real ('+T.cashCalc().toFixed(2)+' vs '+S.cash.toFixed(2)+')');
// ---- B. nunca se guarda una venta sin precio
const n0=S.closed.length,c0=S.cash;
for(const px of [undefined,NaN,0,null,-3,Infinity]){const r=T.closePos(S.pos[0],{px,why:'manual',days:1});if(r!==false||S.closed.length!==n0||S.cash!==c0){ok(false,'B closePos acepto px='+px);}}
ok(S.closed.length===n0&&S.cash===c0&&S.pos.length===2,'B1 precio vacío / NaN / 0 / null / negativo: no se vende, la posicion sigue y el dinero libre no cambia');
// ---- C. causa raiz: aviso de stop en cartera manual conserva el ultimo precio
const today=T.dayKey(Date.now()),yday=T.dayKey(Date.now()-864e5);
const dts=Math.floor(Date.now()/1000);
T.setChart(async()=>({t:[dts-86400,dts],o:[28,26.5],h:[29,27],l:[27.5,26],c:[28,26.8],meta:{regularMarketPrice:26.8}}));   // BBB cae por debajo de su stop 27
S.pos[0].openDay=T.dayKey(Date.now()-5*864e5);
await T.updatePositions();
const bb=S.pos.find(p=>p.s==='BBB');
ok(bb&&bb.alert==='stop'&&bb.last>0,'C1 BBB toca el stop: avisa y conserva su último precio ('+(bb&&bb.last)+') en vez de borrarlo');
ok(S.pos.some(p=>p.s==='BBB'),'C2 sigue abierta (es tu cartera: decides tú)');
// ---- D. vender a mano
const btn=w.document.createElement('button');btn.textContent='Vender a mercado';w.document.body.appendChild(btn);
const cashB=S.cash;await T.sellManual(2,btn);ok(btn.textContent==='Toca otra vez para confirmar','D0 primer toque pide confirmar');
await T.sellManual(2,btn);
const sold=S.closed[0];
ok(sold.s==='BBB'&&sold.exit>0&&Number.isFinite(sold.pnl)&&Number.isFinite(S.cash),'D1 venta a mano: precio '+sold.exit.toFixed(2)+', resultado '+sold.pnl.toFixed(2)+' €, dinero libre '+S.cash.toFixed(2)+' €');
ok(near(T.cashCalc(),S.cash),'D2 el dinero libre sigue cuadrando tras la venta');
// sin precio por ningun lado: no vende
T.setChart(async()=>{throw new Error('sin red');});
S.pos.push(mk(9,'ZZZ',700,7,6,9));S.cash-=701;delete S.rows;S.rows={};
const cb=S.cash,nc=S.closed.length;const b2=w.document.createElement('button');w.document.body.appendChild(b2);
await T.sellManual(9,b2);await T.sellManual(9,b2);
ok(S.pos.some(p=>p.s==='ZZZ')&&S.closed.length===nc&&S.cash===cb&&/Sin precio/.test(b2.textContent),'D3 sin ningún precio disponible: no vende y lo dice ('+b2.textContent+')');
S.pos.find(p=>p.s==='ZZZ').last=7.5;await T.sellManual(9,b2);await T.sellManual(9,b2);
ok(S.closed[0].s==='ZZZ'&&near(S.closed[0].exit,7.5*(1-0.0015),0.001),'D4 con ultimo precio conocido (7,50) vende a ese precio menos deslizamiento');
// ---- E. reparacion de una cartera ya estropeada por el fallo
const S2={cap0:10000,dep:[{t:Date.now(),a:500}],com:1,slip:0.15};
const bug=JSON.parse(JSON.stringify(S.closed));
// dos ventas guardadas sin precio (JSON convierte NaN en null) + dinero libre perdido
const dam=[{s:'SAN.MC',nm:'Santander',entry:10,exit:null,shares:100,cur:'EUR',pnl:null,pct:null,why:'manual',days:3,open:Date.now()-9e8,close:Date.now()-2e8,manual:true,cd:T.dayKey(Date.now()-2e8),u:'zz1',gross:null},
           {s:'SPCX',nm:'SPCX',entry:20,exit:null,shares:50,cur:'EUR',pnl:null,pct:null,why:'manual',days:2,open:Date.now()-9e8,close:Date.now()-1e8,manual:true,cd:T.dayKey(Date.now()-1e8),u:'zz2',gross:null}];
S.closed=dam.concat(S.closed.filter(c=>c.exit>0));S.cash=null;
const okc=S.closed.filter(c=>c.exit>0);
const t1=Math.floor((Date.now()-2e8)/1000);
T.setChart(async s=>{if(s==='SAN.MC')return{t:[t1-86400,t1,t1+86400],c:[10.4,10.9,11.2],o:[],h:[],l:[],meta:{}};throw new Error('sin datos');});
await T.repVentas();
const san=S.closed.find(c=>c.u==='zz1'),sp=S.closed.find(c=>c.u==='zz2');
ok(Number.isFinite(S.cash)&&near(S.cash,T.cashCalc(),0.01),'E1 dinero libre recalculado: '+S.cash.toFixed(2)+' €');
ok(san.exit>0&&near(san.exit,10.9*(1-0.0015),0.01)&&san.fixPx===1,'E2 SAN: usa el cierre del día de la venta (10,90) → '+san.exit.toFixed(3));
ok(near(sp.exit,20*(1-0.0015),0.01)&&sp.fixPx===2,'E3 SPCX sin datos: a precio de entrada (resultado ≈ solo costes) y marcada como estimada');
ok(Number.isFinite(san.pnl)&&Number.isFinite(sp.pnl)&&Number.isFinite(san.pct),'E4 resultados de las dos ventas ya son números');
ok(!!w.localStorage.getItem('traderamano.v4.pre_repventas'),'E5 se guardó copia previa antes de reparar');
const snap=JSON.stringify(S.closed);await T.repVentas();ok(JSON.stringify(S.closed)===snap,'E6 reparar dos veces no cambia nada más');
// ---- F. cartera sana: no se toca
const cF=S.cash;await T.repVentas();ok(S.cash===cF,'F1 cartera sana: no se toca el dinero libre');
console.log('errores',errs.slice(0,3));console.log(bad?'FALLOS '+bad:'VENTAS A 0 OK');process.exit(0);
