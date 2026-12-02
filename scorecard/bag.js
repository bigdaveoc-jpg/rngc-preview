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

/* ---------- My golf > My bag ---------- */
function screen(){const b=bag();$('#app').className='wrap';
  if(!b){$('#app').innerHTML=trBar('My bag','Your clubs and yards',trBack('#/me'))+`
    <section class="card tcard" style="padding:16px"><p style="margin:0 0 12px">Set up your 14 clubs and how far you hit each one. Add a knock-down or any other shot with its own yards.</p>
    <p class="muted" style="margin:0 0 14px;font-size:14px">When you mark your ball, tap the club and shot. After 3 marks your real average takes over, and the hole screen tells you what to hit.</p>
    <button class="btn block" id="bagNew"><i class="ph-bold ph-plus"></i> Start with a standard bag</button></section>`;
    $('#bagNew').onclick=()=>{G.bag=fresh();gsave();screen()};scrollTo(0,0);return}
  const n=b.clubs.length;
  $('#app').innerHTML=trBar('My bag',n+' of '+MAXC+' clubs',trBack('#/me'))+`
   <p class="muted" style="margin:4px 2px 10px;font-size:14px">Type your yards. Once you mark 3 balls with a shot, your real average shows in green and the tips use it.</p>
   ${b.clubs.map((c,i)=>`<section class="card bagc" data-bc="${c.id}">
     <div class="bagh"><input class="field bagn" data-cname="${c.id}" value="${H(c.name)}" maxlength="24" aria-label="Club ${i+1} name">
       <button class="ib" data-cup="${c.id}" aria-label="Move ${H(c.name)} up" ${i?'':'disabled'}><i class="ph-bold ph-arrow-up"></i></button>
       <button class="ib" data-cdel="${c.id}" aria-label="Remove ${H(c.name)}"><i class="ph-bold ph-trash"></i></button></div>
     ${c.putt?'<p class="muted" style="margin:6px 2px 0;font-size:14px">Putter: no yards needed.</p>':c.shots.map(s=>{const r=real(c.id,s.id);return `<div class="bags">
       ${s.id==='full'||s.id==='kd'?`<span class="bagsn">${H(s.name)}</span>`:`<input class="field bagsi" data-sname="${c.id}|${s.id}" value="${H(s.name)}" maxlength="18" aria-label="Shot name">`}
       <input class="field bagy" data-syd="${c.id}|${s.id}" inputmode="numeric" pattern="[0-9]*" value="${s.yd||''}" placeholder="yds" aria-label="${H(c.name)} ${H(s.name)} yards">
       <span class="bagr${r?' on':''}">${r?r.yd+' real · '+r.n:'&nbsp;'}</span>
       ${s.id==='full'?'<span class="bagx"></span>':`<button class="ib bagx" data-sdel="${c.id}|${s.id}" aria-label="Remove ${H(s.name)}"><i class="ph-bold ph-x"></i></button>`}</div>`}).join('')}
     ${c.putt?'':`<button class="linkbtn" data-sadd="${c.id}" style="margin:6px 0 0"><i class="ph-bold ph-plus"></i> Add a shot, like punch or 3/4</button>`}</section>`).join('')}
   ${n<MAXC?`<button class="btn ghost block" id="bagAdd" style="margin-top:12px"><i class="ph-bold ph-plus"></i> Add a club</button>`:'<p class="muted" style="text-align:center;font-size:14px">14 clubs is the most the rules allow.</p>'}
   <button class="linkbtn" id="bagReset" style="margin:14px auto 0;display:block">Start over with the standard bag</button>`;
  const at=v=>v.split('|'),shotOf=v=>{const[ci,si]=at(v),c=club(ci);return[c,c&&c.shots.find(s=>s.id===si)]};
  document.querySelectorAll('[data-cname]').forEach(x=>x.onchange=()=>{const c=club(x.dataset.cname),v=x.value.replace(/[<>"`]/g,'').trim();if(c&&v){c.name=v.slice(0,24);gsave()}else x.value=c?c.name:''});
  document.querySelectorAll('[data-syd]').forEach(x=>x.onchange=()=>{const[c,s]=shotOf(x.dataset.syd);if(!s)return;const v=Math.round(+x.value);s.yd=v>0&&v<450?v:0;x.value=s.yd||'';gsave()});
  document.querySelectorAll('[data-sname]').forEach(x=>x.onchange=()=>{const[c,s]=shotOf(x.dataset.sname);const v=x.value.replace(/[<>"`]/g,'').trim();if(s&&v){s.name=v.slice(0,18);gsave()}else if(s)x.value=s.name});
  document.querySelectorAll('[data-sdel]').forEach(x=>x.onclick=()=>{const[c,s]=shotOf(x.dataset.sdel);if(!c)return;c.shots=c.shots.filter(y=>y!==s);gsave();screen()});
  document.querySelectorAll('[data-sadd]').forEach(x=>x.onclick=()=>{const c=club(x.dataset.sadd);if(!c||c.shots.length>=6)return;c.shots.push({id:'s'+uid(),name:'Punch',yd:0});gsave();screen();
    const i=document.querySelectorAll(`[data-bc="${c.id}"] .bagsi`);if(i.length){i[i.length-1].focus();i[i.length-1].select()}});
  document.querySelectorAll('[data-cdel]').forEach(x=>x.onclick=()=>{const c=club(x.dataset.cdel);if(!c||!confirm('Take '+c.name+' out of your bag? Its ball marks stay.'))return;b.clubs=b.clubs.filter(y=>y!==c);gsave();screen()});
  document.querySelectorAll('[data-cup]').forEach(x=>x.onclick=()=>{const i=b.clubs.findIndex(c=>c.id===x.dataset.cup);if(i>0){[b.clubs[i-1],b.clubs[i]]=[b.clubs[i],b.clubs[i-1]];gsave();screen()}});
  const add=$('#bagAdd');if(add)add.onclick=()=>{if(b.clubs.length>=MAXC)return;const c={id:uid(),name:'New club',putt:false,shots:[{id:'full',name:'Full',yd:0},{id:'kd',name:'Knock-down',yd:0}]};
    const pi=b.clubs.findIndex(x=>x.putt);pi>=0?b.clubs.splice(pi,0,c):b.clubs.push(c);gsave();screen();const i=document.querySelector(`[data-cname="${c.id}"]`);if(i){i.focus();i.select()}};
  $('#bagReset').onclick=()=>{if(!confirm('Start over with the standard bag? Your ball marks stay.'))return;G.bag=fresh();gsave();screen()};
  scrollTo(0,0)}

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

window.RNGCBAG={ready,suggest,tipHTML,chips,pick,name,rows,link,screen};
window.trBag=screen;

const st=document.createElement('style');st.textContent=`
.bagc{padding:10px 12px;margin-top:8px}.bagh{display:flex;gap:6px;align-items:center}.bagh .bagn{font-weight:700;min-height:44px}.bagh .ib{min-width:44px;min-height:44px}
.bags{display:grid;grid-template-columns:minmax(0,1fr) 84px 92px 44px;gap:6px;align-items:center;margin-top:6px}
.bagsn{font-size:15px;padding-left:4px}.bagsi,.bagy{min-height:42px}.bagy{text-align:center}
.bagr{font-size:13px;color:var(--muted);text-align:center;line-height:1.2}.bagr.on{color:var(--green,#62c184);font-weight:700}
.bagx{min-width:44px;min-height:42px}.ytip{margin-top:6px;font-size:15px;display:flex;gap:6px;align-items:center;flex-wrap:wrap}.ytip:empty{display:none}
`;document.head.appendChild(st);
if(/^#\/(bag|hole|me)?(\/|$)/.test(location.hash)&&typeof route==='function')route();
})();
