/* Hole maps without a round (David, Dec 25 2026: "I just logged into the app and I don't see it. I can't see the map on the course").
   The course page shows all the holes as small maps; a tap opens that hole full screen (scorecard/holes.html: photo, yards per tee, 3D).
   The event card gets a Hole maps button when its course has maps. Reads course files only; nothing here touches rounds or scores. */
(function(){
const okId=id=>/^(chimera|[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12})$/.test(id||''),FILL={fairway:'#3f7a4c',green:'#8fd99b',tee:'#6fae78',bunker:'#e4d6ac',water:'#3f78b5'};
const MAPS={},WAIT={};   /* id -> {hole: map}, or null when the course has none */
const get=id=>MAPS[id]!==undefined?Promise.resolve(MAPS[id]):WAIT[id]||(WAIT[id]=(id==='chimera'?new Promise((ok,no)=>{const s=document.createElement('script');s.src='scorecard/holes-chimera.js?v=28';s.onload=()=>ok(window.HOLEMAPS||null);s.onerror=no;document.head.appendChild(s)})
  :fetch('scorecard/courses/c/'+id+'.json').then(r=>{if(r.status===404)return null;if(!r.ok)throw 0;return r.json()}).then(d=>d&&d.app&&d.app.maps||null)).then(m=>MAPS[id]=m&&Object.keys(m).length?m:null).finally(()=>{delete WAIT[id]}));
const css=`.hvgrid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
.hvgrid button{display:flex;flex-direction:column;align-items:stretch;gap:4px;padding:6px 4px;border:1px solid var(--line);border-radius:4px;background:var(--panel);color:var(--text);cursor:pointer;min-width:0}
.hvgrid svg{width:100%;height:84px;display:block}.hvgrid b{font:800 18px/1 var(--display);text-align:center}
.hvwait{min-height:120px}
#hvBox[hidden]{display:none}#hvBox{position:fixed;inset:0;z-index:9200;background:#0a0b0d}#hvBox iframe{width:100%;height:100%;border:0;display:block}`;
{const s=document.createElement('style');s.textContent=css;document.head.appendChild(s)}
const small=m=>`<svg viewBox="${m.vb.map(Number).join(' ')}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${m.shapes.map(([k,d])=>`<path d="${String(d).replace(/[^MLZ\d .,-]/g,'')}" fill="${FILL[k]||'#555'}" fill-rule="evenodd"/>`).join('')}</svg>`;
function grid(id){if(!okId(id))return'';const m=MAPS[id];if(m===null)return'';
  if(!m){get(id).then(fill,()=>{});return`<div data-hvgrid="${id}"></div>`}
  return`<div data-hvgrid="${id}">${inner(id,m)}</div>`}
const inner=(id,m)=>`<div class="clbl">Hole maps, tap to open</div><div class="hvgrid">${Object.keys(m).map(Number).sort((a,b)=>a-b).map(n=>`<button type="button" data-hvopen="${id}" data-hvhole="${n}" aria-label="Open the map of hole ${n}">${small(m[n])}<b>${n}</b></button>`).join('')}</div>`;
function fill(){document.querySelectorAll('[data-hvgrid]').forEach(e=>{const m=MAPS[e.dataset.hvgrid];if(m&&!e.firstChild)e.innerHTML=inner(e.dataset.hvgrid,m)})}
/* event card: only when we know the course has maps. Upcoming events' courses are looked up once, quietly */
const btn=(id,cls='ghost')=>okId(id)&&MAPS[id]?`<button type="button" class="btn small ${cls}" data-hvopen="${id}" data-hvhole="1"><i class="ph-bold ph-map-trifold"></i> Hole maps</button>`:'';
const TRIED={};function warm(){
  try{const ids=[...new Set(EVENTS.filter(e=>!e.status&&!isPast(e.date)&&okId(e.course)&&new Date(e.date)-Date.now()<14*864e5).map(e=>e.course))].filter(id=>MAPS[id]===undefined&&!WAIT[id]&&Date.now()-(TRIED[id]||0)>20000);
    ids.forEach(id=>{TRIED[id]=Date.now();get(id).then(m=>{if(m&&S.tab==='events'&&!document.querySelector('#sheet.on'))renderEvents()},()=>{})})}catch(e){}}
let box=null;
function open(id,n){if(!okId(id))return;if(!box){box=document.createElement('div');box.id='hvBox';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Hole maps');document.body.appendChild(box)}
  box.hidden=false;box.innerHTML='<iframe title="Hole maps"></iframe>';box.firstChild.src='scorecard/holes.html?c='+encodeURIComponent(id)+'&h='+(+n||1);if(typeof popOn==='function')popOn(box,close)}
function close(){if(!box||box.hidden)return;box.hidden=true;box.innerHTML='';if(typeof popOff==='function')popOff(box)}
addEventListener('message',e=>{if(e.origin===location.origin&&e.data&&e.data.rngc==='holes-close'&&box&&box.firstChild&&e.source===box.firstChild.contentWindow)close()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-hvopen]');if(b)open(b.dataset.hvopen,b.dataset.hvhole)});
window.RNGCHOLES={grid,btn,warm,open,close};
setTimeout(warm,2500);
})();
