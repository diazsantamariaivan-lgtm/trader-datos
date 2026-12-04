import {readFileSync} from 'node:fs';import {JSDOM,VirtualConsole} from 'jsdom';
const html=readFileSync('/home/claude/trader_v4.html','utf8').replace('window.__trader={','window.__trader={shMv,lvMovAll,lvMovCsv,lvMovHTML,LV,renderLV,SS:()=>S,shDefs,go,');
const errs=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>errs.push(String(e.message).slice(0,160)));
const S0=JSON.parse(readFileSync('/tmp/pil2/S_dec.json'));
// ventas de ejemplo en una cartera
const k0=Object.keys(S0.shadow)[0];S0.shadow[k0].mv.push(['2026-12-05','NVDA','V',2.5,300.4,-3.2],['2026-12-06','AMD','V',1,200,12.5]);
let dl=null;
const dom=new JSDOM(html,{url:'https://x.github.io/trader-datos/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){const ctx=new Proxy(function(){},{get:(t,k)=>k==='measureText'?(()=>({width:10})):(()=>ctx),set:()=>true,apply:()=>ctx});w.HTMLCanvasElement.prototype.getContext=()=>ctx;w.fetch=async()=>({ok:false,status:404,json:async()=>({}),text:async()=>''});w.localStorage.setItem('traderamano.v4',JSON.stringify(S0));w.URL.createObjectURL=b=>{dl=b;return 'blob:x';};w.URL.revokeObjectURL=()=>{};}});
await new Promise(r=>setTimeout(r,1200));const w=dom.window,T=w.__trader,S=T.SS();let bad=0;const ok=(c,m)=>{console.log(c?'✔':'✘',m);if(!c)bad++;};
ok(Object.keys(S.shadow).length===100,'1 las 100 carteras cargadas');
// cap
const sh={};for(let i=0;i<130;i++)T.shMv(sh,'2026-12-04','X'+i,'C',1,10,null);ok(sh.mv.length===100&&sh.mv[99][1]==='X129','2 se guardan solo los últimos 100');
T.go('lab');T.renderLV();const el=w.document.getElementById('lvBox');
ok(/Movimientos del laboratorio/.test(el.textContent)&&/2662 anotados/.test(el.textContent),'3 aparece el apartado con 2662 movimientos ('+(el.textContent.match(/\((\d+) anotados\)/)||[])[1]+')');
const first=el.querySelector('#lvMx')?1:0;ok(first===1,'4 hay botón Excel');
ok(/Venta/.test(el.textContent)&&/−3,2 %/.test(el.textContent)&&/\+12,5 %/.test(el.textContent),'5 las ventas muestran el resultado %');
// orden: lo mas reciente primero
const all=T.lvMovAll(Object.keys(S.shadow).map(id=>({d:T.shDefs().find(d=>d.id===id),sh:S.shadow[id]})).filter(x=>x.d));ok(all[0].m[0]==='2026-12-06','6 el más reciente (06/12) va primero');
// filtro por cartera
const sel=w.document.getElementById('lvM');sel.value=k0;sel.dispatchEvent(new w.Event('change',{bubbles:true}));
ok(!/Todas/.test(w.document.querySelector('#lvM option:checked').textContent)&&T.LV.mvF===k0,'7 filtro por una cartera');
// ver mas
T.LV.mvF='all';T.LV.mvN=30;T.renderLV();const rows1=w.document.querySelectorAll('#lvBox .row').length;w.document.querySelector('[data-lvmore]').click();const rows2=w.document.querySelectorAll('#lvBox .row').length;ok(rows2>rows1,'8 «Ver más» amplía la lista ('+rows1+'→'+rows2+')');
// excel
w.document.getElementById('lvMx').click();await new Promise(r=>setTimeout(r,200));
const txt=dl?await new Promise(r=>{const fr=new w.FileReader();fr.onload=()=>r(fr.result);fr.readAsText(dl);}):'';
const lines=txt.split(/\r?\n/);console.log('  cabecera:',JSON.stringify(lines[0]),'lineas',lines.length);
ok(lines.length===2663&&/Cartera;Fecha;Valor;Operación/.test(lines[0]),'9 Excel: cabecera y 2662 filas ('+(lines.length-1)+')');
ok(lines.some(l=>/;06\/12\/2026;AMD;Venta;1;200;12,5/.test(l)),'10 Excel con coma decimal y fecha dd/mm/aaaa');
// el aprendizaje y el resto del lab siguen igual
ok(/carteras/.test(el.textContent)&&/En conjunto/.test(el.textContent),'11 resumen y listado siguen ahí');
console.log('errores',errs.slice(0,3));console.log(bad?'FALLOS '+bad:'MOVIMIENTOS LAB OK');process.exit(0);
