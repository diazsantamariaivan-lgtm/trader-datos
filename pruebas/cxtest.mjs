import {readFileSync} from 'node:fs';import {JSDOM,VirtualConsole} from 'jsdom';
const html=readFileSync('/home/claude/trader_v4.html','utf8').replace('window.__trader={','window.__trader={renderCx,cxSnap,newsCnt,SS:()=>S,');
const errs=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>errs.push(String(e.message).slice(0,160)));
const mk=(u,man,pnl,cx)=>({s:'X'+u,entry:10,exit:11,shares:1,cur:'EUR',pnl,pct:pnl,why:pnl>0?'objetivo':'stop',days:3,open:1,close:2,manual:man,u,gross:pnl,cx});
const base={n:9.5,fs:7,ro:20,rg:'ok',an:0.5,rs:1,er:20,dv:1};
const st={cap0:10000,cash:10000,pos:[],closed:[mk('a',1,5,{...base,nw:2}),mk('b',1,-3,{...base,nw:-1}),mk('c',0,4,{...base,nw:1}),mk('d',0,-2,{...base,nw:0,er:5}),mk('e',1,3,{...base,nw:null}),mk('f',1,2,undefined)],eq:[],log:[]};
const dom=new JSDOM(html,{url:'https://x.github.io/trader-datos/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){const ctx=new Proxy(function(){},{get:(t,k)=>k==='measureText'?(()=>({width:10})):(()=>ctx),set:()=>true,apply:()=>ctx});w.HTMLCanvasElement.prototype.getContext=()=>ctx;w.fetch=async()=>({ok:false,status:404,json:async()=>({}),text:async()=>''});w.localStorage.setItem('traderamano.v4',JSON.stringify(st));}});
await new Promise(r=>setTimeout(r,1200));const w=dom.window,T=w.__trader;let bad=0;const ok=(c,m)=>{console.log(c?'✔':'✘',m);if(!c)bad++;};
T.SS().closed=st.closed;T.renderCx();const t=w.document.getElementById('cxBox').textContent;
ok(/Noticias favorables \(48 h\)/.test(t)&&/Resultados a más de 14 días/.test(t),'1 aparecen los dos filtros nuevos');
ok(/✔ 100 % acierta · \+4,5 % medio · 2 op\./.test(t.replace(/\s+/g,' ').replace(/Noticias[^✔]*/,m=>m)),'2 noticias favorables: 2 operaciones (a, c), +4,5 % medio, 100 % acierto (cuentan manuales y del piloto)');
ok(/Resultados a más de 14 días[\s\S]*?✘[^✔]*?1 op\./.test(t),'3 resultados cerca: 1 operación');
ok(!/ 6 op\./.test(t),'4 la operación sin datos (cx) no cuenta');
const r={s:'ZZZ',p:10,atr:0.3,f:[1,0,1,0,1],cur:'EUR'};let c;try{c=T.cxSnap(r,9);}catch(e){c=null;}
ok(c&&'nw' in c,'5 cxSnap guarda las noticias (nw='+(c&&c.nw)+')');
console.log('errores',errs.slice(0,3));console.log(bad?'FALLOS '+bad:'FILTROS OK');process.exit(0);
