/* GPS tags on a course (David, Dec 25 2026: "Ross wants to be able to go around and GPS tag each of the tee boxes and where
   the holes are"). Club leaders (club admins and chapter presidents) stand on a tee box or at the flag and tap Tag.
   Loaded by the club app (the tagging screen) and the golf pages (the tags laid over the hole maps).

   The traced hole maps are never changed. lay() hands the golf pages a copy of a hole's map moved to the tagged tee and flag;
   with no tag it hands back the very same map. A course with no map gets a simple one from its tags (one tee and the hole).
   Tags save on the phone first and go to the club server (tools/club/course_tags.py) when there's signal. Nothing here
   touches scores or cards. */
(function(){
'use strict';
const YD=1.0936133,KEY='rngc-course-tags',QKEY='rngc-tag-queue',LAST='rngc-tag-course';
const ls=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const api=()=>{try{const o=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&localStorage.getItem('rngc-club-api');if(o)return o.replace(/\/$/,'')}catch(e){}return 'https://raidernationgolfclub.com/api/club'};
const tok=()=>{try{return localStorage.getItem('rngc-auth-token')||''}catch(e){return''}};
const okId=id=>/^(chimera|[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}|x[0-9a-f]{10})$/.test(id||'');
const teeName=t=>String(t||'').replace(/ · W$/,''),slug=t=>teeName(t).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,30).replace(/-+$/,'')||'tee';

/* ---------- the tags: what the server has, with this phone's unsent ones on top ---------- */
let ITEMS=ls(KEY,{}),VER=0,MEMO=new Map();
const queue=()=>{const q=ls(QKEY,[]);return Array.isArray(q)?q:[]};
function spots(id,n){const s=Object.assign({},((ITEMS||{})[id]||{})[n]);for(const q of queue())if(q.course===id&&q.hole===+n&&(!s[q.spot]||s[q.spot][2]<=q.t))s[q.spot]=[q.lat,q.lng,q.t];return s}
function bump(){VER++;MEMO.clear()}
function setItems(j){const was=JSON.stringify(ITEMS);ITEMS=j||{};put(KEY,ITEMS);if(JSON.stringify(ITEMS)!==was)bump()}
function reload(){ITEMS=ls(KEY,{});bump()}
function load(){return fetch(api()+'/courses/tags',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.items&&typeof j.items==='object')setItems(j.items)}).catch(()=>{})}
addEventListener('storage',e=>{if(e.key===KEY||e.key===QKEY)reload()});

/* ---------- geometry: a hole map's own meters (tee at 0,0) and the ground ---------- */
const K=la=>[111320*Math.cos(la*Math.PI/180),110540];
const meters=(a,b)=>{const[kx,ky]=K(a[0]);return Math.hypot((b[1]-a[1])*kx,(b[0]-a[0])*ky)};
function loc(m,ll){const[ta,tn]=m.tc,[kx,ky]=K(ta),gx=(m.gc[1]-tn)*kx,gy=(m.gc[0]-ta)*ky,phi=Math.atan2(-m.greenAt[1],m.greenAt[0])-Math.atan2(gy,gx),c=Math.cos(phi),s=Math.sin(phi),x=(ll[1]-tn)*kx,y=(ll[0]-ta)*ky;
  return[x*c-y*s,-(x*s+y*c)]}
const inside=(p,poly)=>{let r=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const[a,b]=poly[i],[e,f]=poly[j];if((b>p[1])!==(f>p[1])&&p[0]<(e-a)*(p[1]-b)/(f-b)+a)r=!r}return r};
const f1=v=>Math.round(v*10)/10,move=(d,ox,oy)=>d.replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g,(_,x,y)=>f1(x-ox)+' '+f1(y-oy));
const ring=(x,y,r)=>'M'+Array.from({length:14},(_,i)=>{const a=i/14*2*Math.PI;return f1(x+r*Math.cos(a))+' '+f1(y+r*Math.sin(a))}).join('L')+'Z';
/* a course nobody mapped: the tagged tee and flag make a plain map. The green is drawn 24 yards across, a guess */
function plain(tee,pin,ty){const D=meters(tee,pin);if(D<25||D>800)return null;const[kx,ky]=K(pin[0]),g=Array.from({length:14},(_,i)=>{const a=i/14*2*Math.PI;return[pin[0]+11*Math.sin(a)/ky,pin[1]+11*Math.cos(a)/kx]});
  return{vb:[-40,f1(-D-24),80,f1(D+36)],shapes:[['tee',ring(0,0,4.5)],['green',ring(0,-D,11)]],line:`0,0 0,${f1(-D)}`,greenAt:[0,f1(-D)],yd:ty||Math.round(D*YD),depth:24,dog:null,hz:[],g,gc:[pin[0],pin[1]],tc:[tee[0],tee[1]],hand:true,tagged:true}}
function lay(m,id,n,tee,ty){if(!okId(id))return m;const s=spots(id,n),pin=s.hole,t=s['tee:'+slug(tee)];
  if(!pin&&!t&&!Object.keys(s).length)return m;
  if(!m||!m.tc){if(m||!pin)return m;   /* no map yet: the tag of your tee, else the longest one */
    const any=t||Object.keys(s).filter(k=>k!=='hole').map(k=>s[k]).sort((a,b)=>meters(b,pin)-meters(a,pin))[0];
    const x=any&&plain(any,pin,ty);if(x)x.tagHole=pin[2];return x||m}
  if(!pin&&!t)return m;
  const o=t?loc(m,t):[0,0],p0=pin?loc(m,pin):m.greenAt,G=[f1(p0[0]-o[0]),f1(p0[1]-o[1])],D=Math.hypot(G[0],G[1]);if(D<25)return m;
  const mid=m.line.split(' ').map(p=>p.split(',').map(Number)).slice(1,-1).map(p=>[f1(p[0]-o[0]),f1(p[1]-o[1])]).filter(p=>{const a=Math.hypot(p[0],p[1]),b=Math.hypot(p[0]-G[0],p[1]-G[1]);return a>15&&b>15&&b<D&&a<D});
  const pts=[[0,0],...mid,G],x0=Math.min(m.vb[0]-o[0],G[0]-14,-8),y0=Math.min(m.vb[1]-o[1],G[1]-14),x1=Math.max(m.vb[0]+m.vb[2]-o[0],G[0]+14,8),y1=Math.max(m.vb[1]+m.vb[3]-o[1],10);
  let len=0;for(let i=1;i<pts.length;i++)len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
  let g=m.g;if(pin&&m.g&&m.g.length&&!inside(pin,m.g)){const a=pin[0]-m.gc[0],b=pin[1]-m.gc[1];g=m.g.map(q=>[q[0]+a,q[1]+b])}   /* tagged off the traced green: the green goes with the flag */
  return Object.assign({},m,{vb:[f1(x0),f1(y0),f1(x1-x0),f1(y1-y0)],shapes:m.shapes.map(([k,d])=>[k,move(d,o[0],o[1])]),line:pts.map(p=>p.join(',')).join(' '),greenAt:G,g,
    gc:pin?[pin[0],pin[1]]:m.gc,tc:t?[t[0],t[1]]:m.tc,yd:t?(ty||Math.round(len*YD)):m.yd,off:[o[0],o[1]],tagHole:pin?pin[2]:0})}
/* what the golf pages ask for: this hole's map with the tags on it, worked out once */
function map(m,id,n,tee,ty){const k=[id,n,tee,ty].join('|'),h=MEMO.get(k);if(h&&h.m===m&&h.v===VER)return h.r;let r=m;try{r=lay(m,id,n,tee,ty)}catch(e){r=m}MEMO.set(k,{m,v:VER,r});return r}
const day=t=>new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric'});
window.RNGCTAGS={map,lay,load,reload,okId,day,spots};
load();document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')load()});

/* ---------- sending: in order, once each; kept on the phone until the server has it ---------- */
let SENDING=null;
const post=(path,b)=>fetch(api()+path,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok()},body:JSON.stringify(b)}).then(async r=>{const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.error||''),{status:r.status});return j});
const merge=j=>{if(j&&j.course&&j.item){const x=Object.assign({},ITEMS);x[j.course]=j.item;setItems(x)}};
function flush(){if(SENDING)return SENDING;if(!queue().length||!tok())return Promise.resolve('');
  return SENDING=(async()=>{let err='';while(queue().length){const q=queue()[0];
      try{merge(await post('/admin/course-tag',q))}catch(e){if(e.status!==400&&e.status!==403){err=e.status===401?'Sign in again to send your tags.':'net';break}err=e.message||'That tag did not save.'}   /* 400 and 403 never will: drop it and say why */
      put(QKEY,queue().filter(x=>x.cid!==q.cid));bump()}
    return err})().finally(()=>{SENDING=null})}
if(window.top===window){addEventListener('online',flush);setTimeout(flush,4000)}

/* ===================== the tagging screen (club app only) ===================== */
if(window.top!==window||!document.getElementById('golfFrame'))return;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const leader=()=>{try{const m=typeof S!=='undefined'&&S&&S.authMe;return !!(m&&tok()&&(m.role==='admin'||(m.leads||[]).length))}catch(e){return false}};
const css=`#rgTag{position:fixed;inset:0;z-index:9300;background:var(--bg,#0a0b0d);color:var(--text,#eef0f3);display:flex;flex-direction:column;font-family:var(--body,Barlow,system-ui,sans-serif)}
#rgTag[hidden]{display:none}
#rgTag button{font:inherit;color:inherit;cursor:pointer;border-radius:4px;border:1px solid var(--line,#2a2f37);background:var(--bg-2,#111317)}
#rgTag button:focus-visible{outline:2px solid #fff;outline-offset:2px}
#rgTag button[disabled]{opacity:.55}
#rgTag .hd{display:flex;align-items:center;gap:10px;padding:max(12px,env(safe-area-inset-top)) 12px 12px 16px;border-bottom:1px solid var(--line,#2a2f37)}
#rgTag .hd h2{flex:1;min-width:0;margin:0;font:800 21px/1.1 var(--display,'Barlow Condensed',sans-serif);text-transform:uppercase;letter-spacing:.03em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#rgTag .sq{width:52px;height:52px;flex:none;font-size:22px;display:grid;place-items:center}
#rgTag .hb{display:flex;align-items:center;justify-content:space-between;padding:12px 12px 0}
#rgTag .hb div{text-align:center}#rgTag .hb b{display:block;font:800 34px/1 var(--display,'Barlow Condensed',sans-serif);text-transform:uppercase}
#rgTag .hb span{font-size:15px;color:var(--muted,#9aa3ae)}
#rgTag .bd{flex:1;min-height:0;overflow:auto;display:grid;grid-template-columns:minmax(0,1fr);gap:12px;padding:12px;align-content:start;-webkit-overflow-scrolling:touch}
#rgTag .bd.m{grid-template-columns:104px minmax(0,1fr);align-content:stretch}
#rgTag .mp{border:1px solid var(--line,#2a2f37);border-radius:4px;background:#16201a;overflow:hidden;min-height:260px}#rgTag .mp svg{width:100%;height:100%;display:block}
#rgTag .rows{display:grid;gap:10px;align-content:start}
#rgTag .rw{display:flex;align-items:center;gap:8px;min-height:68px;padding:8px 8px 8px 12px;border:1px solid var(--line,#2a2f37);border-radius:4px}
#rgTag .rw.on{border-color:#4fae6a}
#rgTag .rw i.c{width:14px;height:26px;flex:none;border-radius:2px;border:1px solid rgba(255,255,255,.35);display:grid;place-items:center;font-size:15px}
#rgTag .rw div{flex:1;min-width:0}#rgTag .rw b{display:block;font-size:18px;line-height:1.15;overflow-wrap:anywhere}#rgTag .rw small{display:block;font-size:14px;line-height:1.25;color:var(--muted,#9aa3ae)}#rgTag .rw.on small{color:#8fd6a3}
#rgTag .tg{min-width:74px;min-height:52px;padding:0 10px;font-weight:800;font-size:17px;background:var(--silver,#d5dae1);border-color:var(--silver,#d5dae1);color:#0a0b0d}
#rgTag .rw.on .tg{background:none;color:inherit;border-color:var(--line,#2a2f37);min-width:64px;font-size:15px}
#rgTag .un{width:44px;height:52px;flex:none;font-size:18px}
#rgTag .ft{border-top:1px solid var(--line,#2a2f37);padding:10px 12px max(12px,env(safe-area-inset-bottom))}
#rgTag .ms{min-height:42px;margin:0 0 8px;font-size:16px;line-height:1.3;display:flex;align-items:center;justify-content:center;text-align:center}
#rgTag .ms.good{color:#8fd6a3}#rgTag .ms.bad{color:#ffb1a6}
#rgTag .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}#rgTag .go{width:100%;min-height:54px;font-weight:800;font-size:18px}
#rgTag .go.y{background:var(--silver,#d5dae1);border-color:var(--silver,#d5dae1);color:#0a0b0d}
#rgTag.gd .hb{gap:14px}#rgTag.gd .hb>div:first-child{text-align:left}#rgTag .pr{flex:1;max-width:190px;text-align:right!important}#rgTag .pr i{display:block;height:8px;margin-top:6px;background:var(--line,#2a2f37)}#rgTag .pr u{display:block;height:8px;background:#4fae6a}
#rgTag .bd.g{grid-template-rows:minmax(0,1fr) auto;align-content:stretch;overflow:hidden}#rgTag .bd.g .mp{min-height:0}
#rgTag .now{display:flex;align-items:center;gap:12px}#rgTag .now i.c{width:18px;height:34px;flex:none;border-radius:2px;border:1px solid rgba(255,255,255,.35);display:grid;place-items:center;font-size:22px}#rgTag .now div{flex:1;min-width:0}#rgTag .now b{display:block;font-size:22px;line-height:1.15}#rgTag .now span{font-size:16px;color:var(--muted,#9aa3ae)}
#rgTag .chg{min-height:48px;padding:0 14px;font-size:16px;font-weight:700}#rgTag .go.big{min-height:76px;font-size:23px}
#rgTag .tp{width:100%;text-align:left}#rgTag .tp[aria-pressed=true]{border-color:var(--silver,#d5dae1)}#rgTag .tp em{font-style:normal;font-size:22px;width:28px;text-align:center}
#rgTag .fin{padding:22px 4px}#rgTag .fin b{font-size:26px}#rgTag .fin p{font-size:17px;color:var(--muted,#9aa3ae);margin:8px 0 16px}#rgTag .miss{display:grid;grid-template-columns:1fr 1fr;gap:8px}#rgTag .miss button{min-height:50px;font-size:16px}
@media (min-width:700px){#rgTag>div{width:100%;max-width:640px;margin:0 auto;box-sizing:border-box}#rgTag .bd.m{grid-template-columns:200px minmax(0,1fr)}}`;
const COL={black:'#111',blue:'#2f6fd0',white:'#f4f5f7',gold:'#d9ab35',yellow:'#e6cf3f',red:'#c83c3c',green:'#3b8f52',silver:'#aeb5bf',copper:'#b87343',orange:'#dd7a2b',purple:'#7b57b8',maroon:'#7c2734',teal:'#2c9a94',gray:'#7d848e',grey:'#7d848e',pink:'#e08aa8',brown:'#80573a',tan:'#c9b08a'};
const swatch=n=>{const w=teeName(n).toLowerCase();const k=Object.keys(COL).find(k=>w.includes(k));return k?COL[k]:'#7d848e'};
let box=null,ID='',C=null,H=1,WATCH=null,FX=[],BUSY='',ASK=null,NOTE=null,GPSERR='',TIMER=null,BACK=null,POKE=null,GD=null;
const holes=()=>C&&C.n9?9:18,rawMap=()=>C&&C.maps&&C.maps[H]||null;
const list=()=>{const seen=new Set(),o=[];for(const t of C.tees||[]){const k='tee:'+slug(t.name);if(seen.has(k))continue;seen.add(k);const y=(t.y||[])[H-1];o.push({k,name:teeName(t.name)+' tee',sub:y?y+' yds':'',c:swatch(t.name)})}o.push({k:'hole',name:'The hole',sub:'Stand at the flag',flag:true});return o};
const when=t=>{const d=new Date(t);return d.toDateString()===new Date().toDateString()?d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}):day(t)};
const fresh=ms=>FX.filter(f=>Date.now()-f.at<ms);
function gpsLine(){if(GPSERR)return[GPSERR,'bad'];const f=fresh(12000).sort((a,b)=>a.acc-b.acc)[0];if(!f)return['Finding you...',''];
  return f.acc>25?['GPS is weak here. Give it a moment.','bad']:['Stand on the spot, then tap Tag. GPS is within '+Math.max(1,Math.round(f.acc*YD))+' yds.','']}
function picture(){const m=rawMap();if(!m||!m.tc)return'';const fill={fairway:'#3f7a4c',green:'#6fbf7a',tee:'#57935f',bunker:'#e4d6ac',water:'#3f78b5'},r=Math.max(m.vb[2]*1.4,m.vb[3])/46,s=spots(ID,H);let d='';
  for(const x of list()){const t=s[x.k];if(!t)continue;const[a,b]=loc(m,t);d+=x.flag?`<path d="M${f1(a)} ${f1(b)}v${f1(-r*3.2)}l${f1(r*2)} ${f1(r*.8)}l${f1(-r*2)} ${f1(r*.8)}" fill="#e25c5c" stroke="#0a0b0d" stroke-width="${f1(r*.3)}"/>`:`<circle cx="${f1(a)}" cy="${f1(b)}" r="${f1(r)}" fill="${x.c}" stroke="#fff" stroke-width="${f1(r*.4)}"/>`}
  const f=fresh(12000).slice(-1)[0];if(f){const[a,b]=loc(m,[f.lat,f.lng]);if(a>m.vb[0]-60&&a<m.vb[0]+m.vb[2]+60&&b>m.vb[1]-60&&b<m.vb[1]+m.vb[3]+60)d+=`<circle cx="${f1(a)}" cy="${f1(b)}" r="${f1(r*1.1)}" fill="#3d8bff" stroke="#fff" stroke-width="${f1(r*.5)}"/>`}
  return `<svg viewBox="${m.vb.join(' ')}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Map of hole ${H} with your tags">${m.shapes.map(([k,p])=>`<path d="${p}" fill="${fill[k]}" fill-rule="evenodd"/>`).join('')}${d}</svg>`}
/* ---------- the guided walk (David, Dec 25 2026: "it'll walk him hole by hole, and he just tags ... then once he's done, he hits complete"):
   one spot at a time, one big button, and the next spot comes up by itself. Tees are tagged once; flags move, so a flag counts for the day. */
const teeKeys=()=>list().filter(x=>!x.flag),FLAGDAY=16*36e5;
const steps=()=>{const o=[];for(let h=1;h<=holes();h++){for(const k of GD.tees)o.push([h,k]);o.push([h,'hole'])}return o};
const stepDone=([h,k])=>{const t=spots(ID,h)[k];return !!t&&(k!=='hole'||Date.now()-t[2]<FLAGDAY)};
const skipped=([h,k])=>GD.skip.has(h+k);
function toStep(from){const S=steps(),n=S.length;for(let j=0;j<n;j++){const i=(from+j)%n;if(!stepDone(S[i])&&!skipped(S[i])){GD.i=i;GD.end=false;H=S[i][0];return}}GD.end=true}
function guideDraw(){const S=steps(),hb=box.querySelector('.hb'),bd=box.querySelector('.bd'),done=S.filter(stepDone).length;box.classList.add('gd');
  if(GD.end){const miss=S.filter(x=>!stepDone(x));hb.innerHTML='';bd.className='bd';
    bd.innerHTML=`<div class="fin"><b>${miss.length?done+' of '+S.length+' spots tagged':'All '+holes()+' holes tagged'}</b><p>${miss.length?'Skipped spots keep the old map. Tap one to tag it.':'The hole maps and yards use them now.'}</p>${miss.length?`<div class="miss">${miss.map(([h,k])=>`<button type="button" data-tgs="${h}|${k}">Hole ${h}, ${k==='hole'?'flag':esc((list().find(y=>y.k===k)||{name:'tee'}).name.toLowerCase())}</button>`).join('')}</div>`:''}</div>`;return foot()}
  const [h,k]=S[GD.i],x=list().find(y=>y.k===k)||{name:'Tee',c:'#888'},pic=picture();H=h;
  hb.innerHTML=`<div><b>Hole ${h}</b><span>Par ${esc((C.par||[])[h-1]||'')}${x.sub&&!x.flag?' · '+esc(x.sub):''}</span></div><div class="pr"><span>${done} of ${S.length}</span><i><u style="width:${Math.round(done/S.length*100)}%"></u></i></div>`;
  bd.className='bd g';bd.innerHTML=(pic?`<div class="mp">${pic}</div>`:'')+`<div class="now"><i class="c${x.flag?' ph-fill ph-flag-pennant':''}" style="${x.flag?'border:0;color:#e25c5c':'background:'+x.c}"></i><div><b>${x.flag?'The flag':esc(x.name)}</b><span>${x.flag?'Stand at the hole':'Stand on the tee box'}</span></div>${x.flag?'':'<button type="button" class="chg" data-tgtees>Change</button>'}</div>`;foot()}
function guideFoot(fb){if(GD.pick){fb.innerHTML='<button type="button" class="go y" data-tgpick>Use these tees</button>';return}
  if(GD.end){fb.innerHTML='<button type="button" class="go y" data-tgx>Complete</button>';return}
  const [,k]=steps()[GD.i],b=!!BUSY;fb.innerHTML=`<button type="button" class="go y big" data-tgt="${k}" ${b?'disabled':''}>${b?'Hold still...':k==='hole'?'Tag the flag':'Tag the tee'}</button><div class="two" style="margin-top:10px"><button type="button" class="go" data-tgun ${GD.hist.length&&!b?'':'disabled'}>Undo last</button><button type="button" class="go" data-tgskip ${b?'disabled':''}>Skip</button></div>`}
function pickTees(){GD.pick=new Set(GD.tees);const f=()=>{box.querySelector('.bd').className='bd';box.querySelector('.bd').innerHTML=`<div class="rows"><p style="margin:0">Which tees are you tagging?</p>${teeKeys().map(x=>`<button type="button" class="rw tp" data-tgp="${x.k}" aria-pressed="${GD.pick.has(x.k)}"><i class="c" style="background:${x.c}"></i><div><b>${esc(x.name)}</b></div><em>${GD.pick.has(x.k)?'✓':''}</em></button>`).join('')}</div>`;foot()};GD.pf=f;f()}
function draw(){if(!box||!C)return;if(GD){if(GD.pick)return GD.pf();return guideDraw()}box.classList.remove('gd');const s=spots(ID,H),pic=picture(),L=list(),wait=new Set(queue().filter(q=>q.course===ID&&q.hole===H).map(q=>q.spot));
  box.querySelector('.hb').innerHTML=`<button type="button" class="sq" data-tgh="-1" ${H>1?'':'disabled'} aria-label="Previous hole"><i class="ph-bold ph-caret-left"></i></button><div><b>Hole ${H}</b><span>Par ${esc((C.par||[])[H-1]||'')}</span></div><button type="button" class="sq" data-tgh="1" ${H<holes()?'':'disabled'} aria-label="Next hole"><i class="ph-bold ph-caret-right"></i></button>`;
  const bd=box.querySelector('.bd');bd.className='bd'+(pic?' m':'');
  bd.innerHTML=(pic?`<div class="mp">${pic}</div>`:'')+`<div class="rows">${L.map(x=>{const t=s[x.k],on=!!t,b=BUSY===x.k;return `<div class="rw${on?' on':''}"><i class="c${x.flag?' ph-fill ph-flag-pennant':''}" style="${x.flag?'border:0;width:18px;color:#e25c5c':'background:'+x.c}"></i><div><b>${esc(x.name)}</b><small>${b?'Hold still...':on?(wait.has(x.k)?'On this phone, ':'Tagged ')+when(t[2]):esc(x.sub)}</small></div>${on&&!b?`<button type="button" class="un" data-tgu="${x.k}" ${BUSY?'disabled':''} aria-label="Undo the ${esc(x.name)} tag"><i class="ph-bold ph-arrow-counter-clockwise"></i></button>`:''}<button type="button" class="tg" data-tgt="${x.k}" ${BUSY?'disabled':''} aria-label="${on?'Tag again: ':'Tag '}${esc(x.name)}">${b?'...':on?'Again':'Tag'}</button></div>`}).join('')}</div>`;
  foot()}
function foot(){if(!box||!C)return;const g=gpsLine(),m=ASK?[ASK.txt,'bad']:NOTE||g,ms=box.querySelector('.ms');ms.className='ms '+(m[1]||'');if(ms.textContent!==m[0])ms.textContent=m[0];
  if(GD&&!ASK){if(GD.pick||GD.end)ms.textContent='';guideFoot(box.querySelector('.fb'));return}
  box.querySelector('.fb').innerHTML=ASK?`<div class="two"><button type="button" class="go" data-tgno>Cancel</button><button type="button" class="go y" data-tgyes>Save it here</button></div>`
    :`<button type="button" class="go ${list().every(x=>spots(ID,H)[x.k])?'y':''}" data-tgnext>${H<holes()?'Next hole':'Done'}</button>`}
const good=t=>Object.assign([t,'good'],{at:Date.now()});
const say=(t,c)=>{NOTE=t?[t,c||'']:null;foot()};
/* a phone standing still can stop sending readings, so besides the watch it is asked again: every 4 seconds, and every second while a spot is being read */
function got(p){if(WATCH==null)return;GPSERR='';if(NOTE&&NOTE[1]==='good'&&Date.now()-NOTE.at>6000)NOTE=null;FX.push({lat:p.coords.latitude,lng:p.coords.longitude,acc:p.coords.accuracy||99,at:Date.now()});if(FX.length>40)FX.shift();if(!NOTE&&!ASK)foot();const mp=box&&!box.hidden&&box.querySelector('.mp');if(mp)mp.innerHTML=picture()}
const poke=()=>{if(WATCH!=null)navigator.geolocation.getCurrentPosition(got,()=>{},{enableHighAccuracy:true,maximumAge:0,timeout:8000})};
function watch(){stop();GPSERR='';if(!('geolocation'in navigator)){GPSERR='This phone has no GPS in the browser.';return}
  POKE=setInterval(poke,4000);WATCH=navigator.geolocation.watchPosition(got,
    e=>{GPSERR=e.code===1?'Location is off. Turn it on for this site in your phone settings.':'No GPS signal yet. Step into the open.';foot()},{enableHighAccuracy:true,maximumAge:0,timeout:20000})}
function stop(){clearInterval(POKE);if(WATCH!=null){try{navigator.geolocation.clearWatch(WATCH)}catch(e){}WATCH=null}}
/* one spot: about 4 seconds of readings, the sharp ones counting most */
const read=()=>new Promise((ok,no)=>{const from=Date.now()-1500,t0=Date.now();let last=0;const iv=setInterval(()=>{if(Date.now()-last>1000){last=Date.now();poke()}const xs=FX.filter(f=>f.at>=from&&f.acc<=25),el=Date.now()-t0;
    if(GPSERR){clearInterval(iv);return no(new Error(GPSERR))}
    if(el>=4000&&xs.length){clearInterval(iv);const best=Math.min(...xs.map(f=>f.acc)),use=xs.filter(f=>f.acc<=best*1.6+1);let w=0,a=0,b=0;for(const f of use){const k=1/Math.max(1,f.acc)**2;w+=k;a+=f.lat*k;b+=f.lng*k}return ok({lat:+(a/w).toFixed(7),lng:+(b/w).toFixed(7),acc:f1(best)})}
    if(el>6000){const f=FX[FX.length-1];if(f&&f.acc<=25&&f.at>t0-8000){clearInterval(iv);return ok({lat:+f.lat.toFixed(7),lng:+f.lng.toFixed(7),acc:f1(f.acc)})}}   /* still, and no newer reading: the last one stands */
    if(el>12000){clearInterval(iv);no(new Error('GPS is too weak here. Wait a moment and tap again.'))}},250)});
function check(k,f){const m=rawMap(),home=m&&m.gc||(C.lat!=null?[C.lat,C.lng]:null);
  if(home){const mi=meters(home,[f.lat,f.lng])/1609.3;if(mi>3)return{stop:`You're ${mi<100?Math.round(mi):Math.round(mi).toLocaleString()} miles from this course. Tag it when you're there.`}}
  if(m&&m.tc){const y=Math.round(meters(k==='hole'?m.gc:m.tc,[f.lat,f.lng])*YD);
    if(k==='hole'?y>60:y>230)return{ask:`That's ${y.toLocaleString()} yds from hole ${H}'s ${k==='hole'?'green':'tees'} on the map. Are you on hole ${H}?`}}
  return{}}
async function tag(k){if(BUSY||ASK)return;const hole=H;BUSY=k;NOTE=null;draw();
  try{const f=await read(),c=check(k,f);BUSY='';if(H!==hole||box.hidden){draw();return}
    if(c.stop){draw();say(c.stop,'bad');return}
    if(c.ask){ASK={txt:c.ask,k,f};draw();return}
    keep(k,f)}
  catch(e){BUSY='';draw();say(e.message,'bad')}}
function keep(k,f){const q=queue(),t=Date.now(),x=list().find(x=>x.k===k);q.push({cid:(t.toString(36)+Math.random().toString(36).slice(2,8)).slice(0,20),course:ID,hole:H,spot:k,lat:f.lat,lng:f.lng,acc:f.acc,t});
  if(!put(QKEY,q)){say('This phone is out of space. The tag did not save.','bad');return}
  bump();if(navigator.vibrate)try{navigator.vibrate(20)}catch(e){}
  NOTE=good((GD?'Hole '+H+', ':'')+(x.flag?'the flag':x.name)+' tagged, within '+Math.max(1,Math.round(f.acc*YD))+' yds.');if(GD){GD.hist.push([H,k,1]);toStep(GD.i+1)}draw();send()}
const send=()=>flush().then(e=>{if(!box||box.hidden)return;if(e&&e!=='net')NOTE=[e,'bad'];else if(e==='net')NOTE=good('Saved on this phone. It sends when you have signal.');draw()});
function undo(k){if(BUSY)return;const q=queue(),i=q.map(x=>x.course===ID&&x.hole===H&&x.spot===k).lastIndexOf(true),nm=list().find(x=>x.k===k).name;
  if(i>=0&&!SENDING){q.splice(i,1);put(QKEY,q);bump();NOTE=[nm+' tag taken off.',''];draw();return}
  BUSY='undo';draw();(SENDING||Promise.resolve()).then(()=>post('/admin/course-tag-undo',{course:ID,hole:H,spot:k})).then(j=>{merge(j);BUSY='';NOTE=[nm+(spots(ID,H)[k]?' is back to the tag before it.':' tag taken off.'),''];draw()})
   .catch(e=>{BUSY='';NOTE=[e.status===401?'Sign in again first.':e.status?e.message||'That did not work. Try again.':'Undo needs signal. Try again in a moment.','bad'];draw()})}
function to(n){H=Math.max(1,Math.min(holes(),n));NOTE=ASK=null;draw();box.querySelector('.bd').scrollTop=0}
async function open(id,hole,from,guide){if(!leader()||!okId(id))return;
  if(!box){const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);box=document.createElement('div');box.id='rgTag';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Tag tees and holes');document.body.appendChild(box);
    box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
      if('tgtees'in d)pickTees();else if(d.tgp){GD.pick.has(d.tgp)?GD.pick.size>1&&GD.pick.delete(d.tgp):GD.pick.add(d.tgp);GD.pf()}
      else if('tgpick'in d){GD.tees=teeKeys().map(x=>x.k).filter(k=>GD.pick.has(k));GD.pick=null;put('rngc-tag-tees',GD.tees);toStep(Math.max(0,steps().findIndex(s=>s[0]===H)));draw()}
      else if(d.tgs){const[h,k]=d.tgs.split('|');GD.skip.delete(h+k);toStep(Math.max(0,steps().findIndex(s=>s[0]===+h&&s[1]===k)));draw()}
      else if('tgskip'in d){const s=steps()[GD.i];GD.skip.add(s[0]+s[1]);GD.hist.push([s[0],s[1],0]);NOTE=null;toStep(GD.i+1);draw()}
      else if('tgun'in d){const[h,k,t]=GD.hist.pop();GD.skip.delete(h+k);H=h;GD.i=Math.max(0,steps().findIndex(s=>s[0]===h&&s[1]===k));GD.end=false;if(t)undo(k);else draw()}
      else if('tgx'in d)close();else if(d.tgh)to(H+ +d.tgh);else if(d.tgt)tag(d.tgt);else if(d.tgu)undo(d.tgu);else if('tgnext'in d){if(H<holes())to(H+1);else close()}
      else if('tgno'in d){ASK=null;draw()}else if('tgyes'in d){const a=ASK;ASK=null;keep(a.k,a.f)}})}
  BACK=from||document.activeElement;ID=id;H=+hole||1;C=null;GD=null;FX=[];ASK=NOTE=null;BUSY='';box.hidden=false;
  box.innerHTML='<div class="hd"><h2>Loading...</h2><button type="button" class="sq" data-tgx aria-label="Close"><i class="ph-bold ph-x"></i></button></div><div class="hb"></div><div class="bd"></div><div class="ft"><p class="ms" role="status" aria-live="polite"></p><div class="fb"></div></div>';
  if(typeof popOn==='function')popOn(box,close);box.querySelector('[data-tgx]').focus();watch();
  let d=await(window.RGCE?RGCE.json(id):fetch('scorecard/courses/c/'+encodeURIComponent(id)+'.json').then(r=>r.json())).catch(()=>null);const was=ls(LAST,null);
  if(d&&d.app&&d.app.par){let mp=d.app.maps||null;if(!mp&&id==='chimera')try{mp=document.getElementById('golfFrame').contentWindow.HOLEMAPS||null}catch(e){}
    C={id,name:d.name||d.app.name,par:d.app.par,tees:(d.app.tees||[]).map(t=>({id:t.id,name:t.name,y:t.y})),maps:mp,n9:!!d.app.n9,lat:d.lat??null,lng:d.lng??null};put(LAST,C)}
  else if(was&&was.id===id)C=was;   /* no signal: the course this phone tagged last */
  if(box.hidden||ID!==id)return;
  if(!C){box.querySelector('h2').textContent='Tag tees and holes';const m=box.querySelector('.ms');m.className='ms bad';m.textContent='This course did not load. Check your signal and open it again.';return}
  box.querySelector('h2').textContent=C.name;
  if(guide){const K=teeKeys(),want=(C.tees||[]).find(t=>t.id&&t.id===guide.tee),last=ls('rngc-tag-tees',[]).filter(k=>K.some(x=>x.k===k)),mid=K[Math.min(K.length-1,K.length>2?2:1)];
    GD={i:0,end:false,skip:new Set(),hist:[],pick:null,tees:want?['tee:'+slug(want.name)]:last.length?last:mid?[mid.k]:[]};toStep(0)}
  else to(H);
  if(guide)draw();load().then(()=>{if(!box.hidden&&!BUSY&&!ASK){if(GD&&!GD.hist.length&&!GD.pick)toStep(0);draw()}});send();
  clearInterval(TIMER);TIMER=setInterval(()=>{if(!NOTE&&!ASK&&!BUSY)foot();if(queue().length&&!SENDING&&navigator.onLine!==false)flush().then(()=>{if(!BUSY&&!box.hidden)draw()})},8000)}
function close(){if(!box||box.hidden)return;box.hidden=true;stop();if(typeof popOff==='function')popOff(box);clearInterval(TIMER);BUSY='';ASK=null;
  try{const w=document.getElementById('golfFrame').contentWindow;if(w&&w.RNGCTAGS){w.RNGCTAGS.reload();if(/^#\/hole\//.test(w.location.hash)&&!w.document.querySelector('#sheet.on,#bigh.on')&&w.rngcRoute)w.rngcRoute()}}catch(e){}
  try{BACK&&BACK.focus&&BACK.focus()}catch(e){}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&box&&!box.hidden)close()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tagcourse]');if(b)open(b.dataset.tagcourse,1,b,{tee:b.dataset.tagtee||''})});
/* how much of a course is done, for the button: a hole counts once its flag and one tee are tagged */
const count=id=>{let n=0;for(let h=1;h<=18;h++){const s=spots(id,h);if(s.hole&&Object.keys(s).length>1)n++}return n};
Object.assign(window.RNGCTAGS,{setup:(e,tee)=>e&&leader()&&okId(e.course)?`<button type="button" class="btn ghost sq" data-tagcourse="${esc(e.course)}" data-tagtee="${esc(tee||'')}" style="width:100%;margin-top:10px"><i class="ph-bold ph-map-pin"></i> Set up GPS${count(e.course)?' · '+count(e.course)+' of 18 holes':''}</button>`:'',open,close,leader,isOpen:()=>!!(box&&!box.hidden),btn:id=>leader()&&okId(id)?`<button class="btn small ghost" data-tagcourse="${esc(id)}"><i class="ph-bold ph-map-pin"></i> Set up GPS</button>`:''});
})();
