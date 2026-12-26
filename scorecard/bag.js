/* My bag (Ross, Dec 1 2026: "add My Bag and give option for 14 clubs and distances with option for special shots like
   knock down shot for optional different distance for same club ... then during round play allow option to select
   clubs and shots for tracking, eventually having app recommend clubs based on average distance").

   My golf > My bag: up to 14 clubs, each with shots (Full, Knock-down, any shot you name) and the yards you hit them.
   Mark my ball asks which club and shot; after 3 marks a shot's yards are your real average. The hole screen suggests
   the club for the yards you have left. Everything stays on this phone with My golf. Loads after balls.js. */
(function(){
'use strict';
const MAXC=14,LEARN=3,LAST=10;
const START=[['Driver',230,0],['3 wood',210,0],['5 wood',195,0],['Hybrid',185,0],['5 iron',170,0],['6 iron',160,0],['7 iron',150,0],
  ['8 iron',140,0],['9 iron',130,0],['Pitching wedge',120,0],['Gap wedge',105,0],['Sand wedge',90,0],['Lob wedge',70,0],['Putter',0,1]];
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const H=s=>esc(String(s));
const bag=()=>G.bag||null;
const ready=()=>!!(bag()&&bag().clubs.length);
function fresh(){return{clubs:START.map(([n,y,putt])=>({id:uid(),name:n,putt:!!putt,shots:putt?[]:[{id:'full',name:'Full',yd:y},{id:'kd',name:'Knock-down',yd:y?Math.round(y*.88):0}]}))}}
const club=id=>ready()?bag().clubs.find(c=>c.id===id):null;
/* real yards: last 10 marks of that club and shot, once there are 3 */
function marks(cid,sid){return(G.balls||[]).filter(b=>b.club==='bag:'+cid&&(b.bshot||'full')===sid&&b.d>0)}
function real(cid,sid){const m=marks(cid,sid).slice(-LAST);return m.length>=LEARN?{yd:Math.round(m.reduce((a,b)=>a+b.d,0)/m.length),n:marks(cid,sid).length}:null}
const yards=(c,s)=>{const r=real(c.id,s.id);return r?r.yd:(+s.yd||0)};
const label=(c,s)=>c.name+(s&&s.id!=='full'?', '+s.name.toLowerCase():'');

/* the club for a distance: the shot whose yards are closest; past the longest club, the longest and what it leaves */
function suggest(left){if(!ready()||!(left>0))return null;const all=[];
  for(const c of bag().clubs)if(!c.putt)for(const s of c.shots){const y=yards(c,s);if(y>0)all.push({c,s,y,learned:!!real(c.id,s.id)})}
  if(!all.length)return null;all.sort((a,b)=>b.y-a.y);
  if(left>all[0].y+10){const t=all.find(x=>x.s.id==='full')||all[0];return Object.assign({leaves:left-t.y},t)}
  let best=all[0];for(const x of all){const d=Math.abs(x.y-left),bd=Math.abs(best.y-left);if(d<bd||(d===bd&&x.s.id==='full'))best=x}
  return best}
function tipHTML(left){const t=suggest(left);if(!t)return'';
  return `<i class="ph-bold ph-golf"></i> <b>${H(label(t.c,t.s))}</b> · ${t.y}${t.leaves?` · leaves ${t.leaves}`:''}${t.learned?'':' <span class="muted">your yards</span>'}`}

/* ---------- My golf > My bag ----------
   One row a club in the club's look (David, Dec 25 2026: "I think you can make the my bag button better. My bag area."):
   short name in the disc, how far you hit it, a bar so the gaps show. Tap a club to change anything about it. */
const full=c=>c.shots.find(s=>s.id==='full')||c.shots[0];
const abbr=c=>{const n=c.name.trim(),m=n.match(/^(\d+)\s*-?\s*(wood|w|hybrid|h|iron|i)\b/i);if(m)return m[1]+({w:'W',h:'H',i:'i'})[m[2][0].toLowerCase()];
  if(/^\d+/.test(n))return n.match(/^\d+/)[0]+'°';const w=n.split(/\s+/);return (w.length>1?w[0][0]+w[1][0]:w[0].length<=3?w[0]:{driver:'DR',hybrid:'HY',putter:'PT'}[n.toLowerCase()]||w[0].slice(0,2)).toUpperCase()};
/* what the golf page says under My bag */
const line=()=>ready()?bag().clubs.length+' clubs':'Set your yards';
function gaps(){const L=bag().clubs.filter(c=>!c.putt).map(c=>({c,y:yards(c,full(c))})).filter(x=>x.y>0).sort((a,b)=>b.y-a.y);let g=null;
  for(let i=1;i<L.length;i++){const d=L[i-1].y-L[i].y;if(!g||d>g.d)g={d,a:L[i-1].c,b:L[i].c}}return{L,g}}
function screen(){const b=bag();$('#app').className='wrap gmpg';
  if(!b){$('#app').innerHTML=trBar('My bag','Your clubs and yards',trBack('#/me'))+`
    <div class="gmlist gmplay" style="margin-top:14px">${gmLine('button','id="bagNew"','ph-golf','Set up my bag','Starts with 14 standard clubs')}</div>
    ${gmHead('What it does')}<div class="gmlist">${gmLine('div','','ph-chart-bar','Knows your yards','Type how far you hit each club','')}${gmLine('div','','ph-map-pin','Learns as you play','Mark 3 balls and your real average takes over','')}${gmLine('div','','ph-target','Picks your club','The hole screen says what to hit','')}</div>`;
    $('#bagNew').onclick=()=>{G.bag=fresh();gsave();screen()};scrollTo(0,0);return}
  const n=b.clubs.length,{L,g}=gaps(),mx=L.length?L[0].y:1;
  $('#app').innerHTML=trBar('My bag',n+' of '+MAXC+' clubs',trBack('#/me'))+`
   ${L.length>1?`<section class="card gmyou"><h2>Your range</h2><div class="gmst"><div><b>${L[0].y}</b><span>Longest</span></div><div><b>${L[L.length-1].y}</b><span>Shortest</span></div><div><b>${g.d}</b><span>Biggest gap</span></div></div>
    <p>${H(g.a.name)} to ${H(g.b.name).toLowerCase()} is your biggest gap.</p></section>`:''}
   ${gmHead('Your clubs')}
   <div class="gmlist">${b.clubs.map(c=>{const f=c.putt?null:full(c),y=f?yards(c,f):0,r=f&&real(c.id,f.id),more=c.putt?[]:c.shots.filter(s=>s!==f&&yards(c,s)>0);
     return `<button class="card gm bagrow" data-club="${c.id}"><span class="gmav gmsc">${H(abbr(c))}</span><span><b>${H(c.name)}</b>${more.length?`<small>${more.slice(0,2).map(s=>H(s.name)+' '+yards(c,s)).join(', ')}</small>`:''}${y?`<i class="bagbar"><i style="width:${Math.round(y/mx*100)}%"${r?' class="on"':''}></i></i>`:''}</span><span class="gmnum${r?' on':''}">${c.putt?'':y||'<small>add</small>'}${y?`<small>${r?'real yds':'yards'}</small>`:''}</span></button>`}).join('')}
   ${n<MAXC?`<div class="gmplay">${gmLine('button','id="bagAdd"','ph-plus','Add a club',(MAXC-n)+' more fit in the bag')}</div>`:''}</div>
   <p class="gmnone" style="margin-top:14px">Green yards are your real average, from the balls you mark on the course.</p>
   <button class="linkbtn" id="bagReset" style="margin:6px auto 28px;display:block;min-height:44px">Start over with the standard bag</button>`;
  document.querySelectorAll('[data-club]').forEach(x=>x.onclick=()=>edit(x.dataset.club));
  const add=$('#bagAdd');if(add)add.onclick=()=>{if(b.clubs.length>=MAXC)return;const c={id:uid(),name:'New club',putt:false,shots:[{id:'full',name:'Full',yd:0},{id:'kd',name:'Knock-down',yd:0}]};
    const pi=b.clubs.findIndex(x=>x.putt);pi>=0?b.clubs.splice(pi,0,c):b.clubs.push(c);gsave();screen();edit(c.id,true)};
  $('#bagReset').onclick=()=>{if(!confirm('Start over with the standard bag? Your ball marks stay.'))return;G.bag=fresh();gsave();screen()}}

/* one club: name, yards for each shot, move it, take it out. Everything saves as you type. */
function edit(id,isNew){const c=club(id),b=bag();if(!c)return;const i=b.clubs.indexOf(c),shotOf=v=>c.shots.find(s=>s.id===v);
  const redraw=()=>{const y=$('#sheet').scrollTop;edit(id);$('#sheet').scrollTop=y};
  $('#sheet').innerHTML=`<div class="grab"></div><h2 style="font-size:26px">${isNew?'New club':H(c.name)}</h2>
   <label class="inl"><span>Club</span><input class="field" id="bgName" value="${H(c.name)}" maxlength="24" autocomplete="off"></label>
   ${c.putt?'<p class="muted" style="margin:12px 0 0">No yards needed for a putter.</p>':c.shots.map(s=>{const r=real(c.id,s.id),own=s.id!=='full'&&s.id!=='kd';return `<div class="bagshot">
     ${own?`<input class="field" data-sname="${s.id}" value="${H(s.name)}" maxlength="18" aria-label="Shot name">`:`<b>${H(s.name)}</b>`}
     <span class="bagstep"><button class="ib" data-sstep="${s.id}|-5" aria-label="5 yards less"><i class="ph-bold ph-minus"></i></button><input class="field" data-syd="${s.id}" inputmode="numeric" pattern="[0-9]*" value="${s.yd||''}" placeholder="yds" aria-label="${H(s.name)} yards"><button class="ib" data-sstep="${s.id}|5" aria-label="5 yards more"><i class="ph-bold ph-plus"></i></button></span>
     ${r?`<small class="under">Your real average is ${r.yd}, from ${r.n} balls. Tips use it.</small>`:''}
     ${s.id==='full'?'':`<button class="linkbtn" data-sdel="${s.id}">Remove ${own?'this shot':H(s.name).toLowerCase()}</button>`}</div>`}).join('')+(c.shots.length<6?`<button class="linkbtn" id="bgShot" style="min-height:44px;margin:4px 0 0">Add a shot, like punch or 3/4</button>`:'')}
   <button class="btn block" style="margin-top:14px" id="closeSheet">Done</button>
   <div class="row2" style="margin-top:8px"><button class="btn ghost" id="bgUp" ${i>0?'':'disabled'}><i class="ph-bold ph-arrow-up"></i> Move up</button><button class="btn ghost" id="bgDel"><i class="ph-bold ph-trash"></i> Take out</button></div>`;
  trOpen();const done=()=>{const y=scrollY;$('#scrim').onclick=closeSheet;closeSheet();screen();scrollTo(0,y)};$('#closeSheet').onclick=done;$('#scrim').onclick=done;
  const set=(sid,v)=>{const s=shotOf(sid);if(!s)return;v=Math.round(+v);s.yd=v>0&&v<450?v:0;gsave();const x=document.querySelector(`#sheet [data-syd="${sid}"]`);if(x)x.value=s.yd||''};
  $('#bgName').onchange=e=>{const v=e.target.value.replace(/[<>"`]/g,'').trim();if(v){c.name=v.slice(0,24);gsave()}else e.target.value=c.name};
  document.querySelectorAll('#sheet [data-syd]').forEach(x=>x.onchange=()=>set(x.dataset.syd,x.value));
  document.querySelectorAll('#sheet [data-sstep]').forEach(x=>x.onclick=()=>{const[sid,d]=x.dataset.sstep.split('|'),s=shotOf(sid);if(s)set(sid,Math.max(0,(+s.yd||(+d>0?95:5))+ +d))});
  document.querySelectorAll('#sheet [data-sname]').forEach(x=>x.onchange=()=>{const s=shotOf(x.dataset.sname),v=x.value.replace(/[<>"`]/g,'').trim();if(s&&v){s.name=v.slice(0,18);gsave()}else if(s)x.value=s.name});
  document.querySelectorAll('#sheet [data-sdel]').forEach(x=>x.onclick=()=>{c.shots=c.shots.filter(y=>y.id!==x.dataset.sdel);gsave();redraw()});
  const sh=$('#bgShot');if(sh)sh.onclick=()=>{c.shots.push({id:'s'+uid(),name:'Punch',yd:0});gsave();redraw();const l=document.querySelectorAll('#sheet [data-sname]');if(l.length){l[l.length-1].focus();l[l.length-1].select()}};
  $('#bgUp').onclick=()=>{const k=b.clubs.indexOf(c);if(k>0){[b.clubs[k-1],b.clubs[k]]=[b.clubs[k],b.clubs[k-1]];gsave();redraw()}};
  $('#bgDel').onclick=()=>{if(!confirm('Take '+c.name+' out of your bag? Its ball marks stay.'))return;b.clubs=b.clubs.filter(y=>y!==c);gsave();done()};
  if(isNew){$('#bgName').focus();$('#bgName').select()}}

/* My golf link, next to Where my ball goes */
function link(){const b=bag();return `<a class="card bkopen" href="#/bag"><i class="ph-bold ph-golf"></i><span><b>My bag</b><small>${b?b.clubs.length+' clubs · tap to set your yards':'Your 14 clubs, knock-downs and real yards'}</small></span><i class="ph-bold ph-caret-right"></i></a>`}

/* Mark my ball: the club chips and shot chips (balls.js calls these when a bag is set up) */
function chips(b){if(!ready())return null;const cid=(b.club||'').startsWith('bag:')?b.club.slice(4):null,c=club(cid);
  let h=`<div class="bkchips">${bag().clubs.filter(x=>!x.putt).map(x=>`<button class="chip2" data-bagpick="${x.id}" aria-pressed="${x.id===cid}">${H(x.name)}</button>`).join('')}</div>`;
  if(c&&c.shots.length>1)h+=`<div class="lbl" style="margin-top:10px">Shot</div><div class="bkchips">${c.shots.map(s=>`<button class="chip2" data-bagshot="${s.id}" aria-pressed="${(b.bshot||'full')===s.id}">${H(s.name)}</button>`).join('')}</div>`;
  return h}
function pick(b,el){if(el.dataset.bagpick){const k='bag:'+el.dataset.bagpick;if(b.club===k){b.club=null;b.bshot=null}else{b.club=k;b.bshot='full'}return true}
  if(el.dataset.bagshot){b.bshot=el.dataset.bagshot;return true}return false}
function name(key,sid){if(!(key||'').startsWith('bag:'))return null;const c=club(key.slice(4));if(!c)return 'Old club';const s=c.shots.find(x=>x.id===(sid||'full'));return label(c,s)}
/* Where my ball goes: yards by bag club and shot */
function rows(){if(!ready())return[];const out=[];
  for(const c of bag().clubs)for(const s of c.shots){const m=marks(c.id,s.id);if(!m.length)continue;const a=m.slice(-LAST);
    out.push({l:label(c,s),n:m.length,d:a.reduce((x,y)=>x+y.d,0)/a.length,off:a.reduce((x,y)=>x+y.off,0)/a.length,sp:0})}
  return out}

window.RNGCBAG={ready,line,suggest,tipHTML,chips,pick,name,rows,link,screen};
window.trBag=screen;

const st=document.createElement('style');st.textContent=`
.bagrow b{font-size:20px}.bagbar{display:block;height:4px;margin-top:8px;border-radius:2px;background:rgba(255,255,255,.08);overflow:hidden}.bagbar i{display:block;height:100%;border-radius:2px;background:var(--silver-2)}.bagbar i.on{background:var(--under,#62c184)}
body.sun .bagbar{background:rgba(0,0,0,.1)}
.bagshot{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;align-items:center;padding:12px 0;border-top:1px solid var(--line);margin-top:12px}.bagshot+.bagshot{margin-top:0}.bagshot b{font-size:17px}.bagshot small,.bagshot .linkbtn{grid-column:1/-1;justify-self:start;font-size:14px}.bagshot .linkbtn{min-height:36px;margin:0}
.bagstep{display:grid;grid-template-columns:48px 76px 48px;gap:6px}.bagstep .field{min-height:48px;margin:0;padding:0;font:800 24px/1 var(--display);text-align:center}.bagstep .ib{width:48px;height:48px}
.ytip{margin-top:6px;font-size:15px;display:flex;gap:6px;align-items:center;flex-wrap:wrap}.ytip:empty{display:none}
`;document.head.appendChild(st);
if(/^#\/(bag|hole|me)?(\/|$)/.test(location.hash)&&typeof route==='function')route();
})();
