/* Clubhouse board (David, Dec 9-11 2026: "seeing players using the app when it's not an event ... some kind of live club
   board of members playing and using the app"). Home, signed-in members only, above the club feed:
   - Out now: members who switched on "Clubhouse board" in a casual round, with course, holes played and score to par.
   - Today: rounds finished today, and birdies or better from today's shared rounds.
   - Need a game: tee times with open spots; tap I'm in (tap again to leave). Post your own from here.
   The club server (/clubhouse/*) checks every rule again. Square corners only (David, Nov 19). */
(function(){
const CLUB_API='https://raidernationgolfclub.com/api/club';
const api=()=>{try{const o=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&localStorage.getItem('rngc-club-api');if(o)return o.replace(/\/$/,'')}catch(e){}return CLUB_API};
const tok=()=>{try{return localStorage.getItem('rngc-auth-token')||''}catch(e){return ''}};
const call=(path,body)=>fetch(api()+path,{method:body?'POST':'GET',cache:'no-store',
  headers:Object.assign(tok()?{Authorization:'Bearer '+tok()}:{},body?{'Content-Type':'application/json'}:{}),body:body?JSON.stringify(body):undefined})
  .then(async r=>{const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.error||'The club server had a problem.'),{status:r.status});return j});
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=m=>{if(typeof toast==='function')toast(m)};
const errMsg=x=>x.status===401?'Your sign-in ran out. Sign in again.':x.status===429?'That\'s a lot at once. Give it a few minutes.':x.status?x.message:'We can\'t reach the club server. Check your signal and try again.';
const av=x=>typeof avOf==='function'?avOf({name:x.name,pid:x.pid,photo:x.photo}):`<span class="av">${esc((x.name||'?')[0])}</span>`;
const ago=t=>{const s=Math.max(0,(Date.now()-t)/1000);if(s<60)return 'just now';if(s<3600)return Math.floor(s/60)+'m ago';return Math.floor(s/3600)+'h ago'};
const rel=n=>n===0?'E':n>0?'+'+n:String(n);
const SHOT={birdie:'Birdie',eagle:'Eagle',albatross:'Albatross',ace:'Hole in one'};
const teeTxt=ms=>{const d=new Date(ms),n=new Date(),tm=d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
  const same=(a,b)=>a.toDateString()===b.toDateString(),tmr=new Date(n.getTime()+864e5);
  return (same(d,n)?'Today':same(d,tmr)?'Tomorrow':d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}))+' '+tm};
const onHome=()=>typeof S!=='undefined'&&S.tab==='home'&&(!S.hpage||S.hpage==='overview');
const typing=()=>{const a=document.activeElement;return !!(a&&a.closest&&a.closest('#chForm'))};

let B=null,TAB='out',LAST=0,BUSY=false,ERR='';
function rerender(){try{if(typeof renderHome!=='function'||!onHome()||typing())return;renderHome()}catch(e){}}
function load(){if(!tok()||BUSY)return Promise.resolve();BUSY=true;LAST=Date.now();
  return call('/clubhouse').then(j=>{B=j;ERR=''}).catch(x=>{ERR=errMsg(x)}).finally(()=>{BUSY=false;rerender()})}

/* today's live club event sits at the top of Out now (David, Dec 19 2026: "Can today also show in the clubhouse?") */
const liveEv=()=>{try{return window.RNGCLIVE&&RNGCLIVE.ev&&RNGCLIVE.ev()}catch(e){return null}};
const evLink=e=>(location.pathname.startsWith('/scorecard')?'../':'')+'scorecard/'+(e.id!=='nov14'?'?ev='+encodeURIComponent(e.id):'')+'#/board';
const EVG={};let LVCHK=0;
function evLoad(){const e=liveEv();if(!e||EVG[e.id]!==undefined)return;EVG[e.id]=null;
  call('/event/board',{ev:e.id}).then(j=>{const t=(j.field&&j.field.teams)||[];EVG[e.id]={groups:t.length,players:t.reduce((a,x)=>a+(x.players||[]).length,0)};rerender()}).catch(()=>{delete EVG[e.id]})}
function evRow(){const e=liveEv();if(!e)return '';const g=EVG[e.id];
  return `<a class="chrow chev" href="${evLink(e)}"><span class="chico ev">LIVE</span><div class="chw"><b>${esc(e.name)}</b><span>${esc(e.where||'')}${g?' · '+g.groups+' groups, '+g.players+' players':''}</span></div><small class="chat">Leaderboard</small></a>`}
function outHTML(){const L=B.out||[];
  return evRow()+(L.length?L.map(p=>`<div class="chrow">${av(p)}<div class="chw"><b>${esc(p.name)}${p.mine?' <small>(you)</small>':''}</b><span>${esc(p.course)} · ${p.thru?'Hole '+p.hole:'Teeing off'}</span></div>
    <div class="chsc"><b class="${p.toPar<0?'under':''}">${p.thru?rel(p.toPar):'-'}</b><small>thru ${p.thru}</small></div></div>`).join('')
    :(liveEv()?'':`<p class="chnone">Nobody's on the board right now. Start a round and switch on Clubhouse board to be the first.</p>`))+
   `<div class="chacts"><button class="btn" data-chstart><i class="ph-bold ph-golf"></i> Start a round</button></div>`}
function todayHTML(){const L=B.today||[];
  return L.length?L.map(x=>x.t==='done'
    ?`<div class="chrow">${av(x)}<div class="chw"><b>${esc(x.name)} finished: ${x.gross} (${rel(x.toPar)})</b><span>${esc(x.course)} · ${x.thru} holes</span></div><small class="chat">${ago(x.at)}</small></div>`
    :`<div class="chrow"><span class="chico ${x.kind}">${x.kind==='birdie'?'BRD':x.kind==='ace'?'ACE':'EGL'}</span><div class="chw"><b>${SHOT[x.kind]||'Birdie'} on ${x.hole}</b><span>${esc(x.name)} · ${esc(x.course)} · par ${x.par}</span></div><small class="chat">${ago(x.at)}</small></div>`).join('')
    :`<p class="chnone">Nothing yet today. Finished rounds and birdies from shared rounds land here.</p>`}
function gamesHTML(){const L=B.games||[];
  return (L.length?L.map(g=>`<div class="chgame"><div class="chgh"><div class="chw"><b>${esc(g.course)}</b><span>${esc(teeTxt(g.tee))} · posted by ${esc(g.name)}${g.mine?' (you)':''}</span></div>
      <b class="chneed">${g.open?'NEED '+g.open:'FULL'}</b>${g.mine||typeof moreBtn!=='function'?'':moreBtn('teetime',g.id,g.pid,g.name)}</div>
      ${g.note?`<p class="chnote">${esc(g.note)}</p>`:''}
      ${g.in.length?`<p class="chnote">In: ${g.in.map(esc).join(', ')}</p>`:''}
      <div class="chacts">${g.mine?'':`<button class="btn ${g.me?'ghost':''}" data-chjoin="${g.id}" ${!g.me&&!g.open?'disabled':''}>${g.me?'You\'re in · tap to leave':g.open?'I\'m in':'Group is full'}</button>`}
       ${g.can?`<button class="btn ghost small" data-choff="${g.id}">Take down</button>`:''}</div></div>`).join('')
    :`<p class="chnone">No open tee times. Post yours and members can jump in.</p>`)+
   `<div class="chacts"><button class="btn ghost" data-chpost><i class="ph-bold ph-plus"></i> Post a tee time</button></div>`}

function peek(){if(!tok())return '';if(!BUSY&&(!B||Date.now()-LAST>60000))setTimeout(load,0);
  const n=B?(B.out||[]).length:0,lv=liveEv();if(lv)evLoad();else if(!LVCHK){LVCHK=1;[3000,8000].forEach(t=>setTimeout(()=>{if(liveEv())rerender()},t))}
  const tabs=[['out','Out now'],['today','Today'],['game','Need a game']].map(([k,l])=>`<button role="tab" aria-selected="${TAB===k}" class="${TAB===k?'on':''}" data-chtab="${k}">${l}</button>`).join('');
  const body=!B?(ERR?`<p class="chnone">${esc(ERR)}</p>`:`<p class="chnone">Loading the board...</p>`):TAB==='today'?todayHTML():TAB==='game'?gamesHTML():outHTML();
  return `<section class="ch" aria-label="Clubhouse"><div class="chtop"><h2 class="chtag" style="margin:0">Clubhouse</h2>
    <span class="chlive">${lv?`<i></i>Event live${n?' · '+n+' out now':''}`:n?`<i></i>${n} out now`:'Nobody out yet'}</span></div>
    <div class="chtabs" role="tablist" aria-label="Clubhouse views">${tabs}</div><div class="card chbody">${body}</div></section>`}

function openPost(){if(!tok()){say('Sign in to post a tee time.');return}
  const d=new Date(Date.now()+36e5);d.setMinutes(Math.ceil(d.getMinutes()/10)*10,0,0);
  const loc=x=>new Date(x.getTime()-x.getTimezoneOffset()*6e4).toISOString().slice(0,16);
  openSheet(`<form id="chForm" class="ch"><h3 style="margin:0">Post a tee time</h3><p class="meta" style="margin:2px 0 10px">Members see it on the Clubhouse board and tap I'm in.</p>
   <label class="chlbl" for="chCo">Course</label><input class="field" id="chCo" maxlength="60" placeholder="Course name" autocomplete="off" required>
   <label class="chlbl" for="chT">Tee time</label><input class="field" id="chT" type="datetime-local" value="${loc(d)}" min="${loc(new Date())}" max="${loc(new Date(Date.now()+13*864e5))}" required>
   <label class="chlbl" for="chN">Open spots</label><select class="field" id="chN"><option value="1">1 player</option><option value="2" selected>2 players</option><option value="3">3 players</option></select>
   <label class="chlbl" for="chNote">Note (optional)</label><input class="field" id="chNote" maxlength="140" placeholder="Walking, cart${window.RNGCBETS?', side game':''}..." autocomplete="off">
   <button class="btn" type="submit" style="width:100%;margin-top:12px">Post it</button>
   <p class="meta" id="chErr" role="alert" style="min-height:1.2em;margin-top:6px"></p></form>`);
  const f=document.getElementById('chForm'),err=document.getElementById('chErr');
  f.onsubmit=e=>{e.preventDefault();const tee=new Date(document.getElementById('chT').value).getTime();
    if(!tee){err.textContent='Pick a tee time.';return}const btn=f.querySelector('button[type=submit]');btn.disabled=true;err.textContent='Posting...';
    call('/clubhouse/game',{course:document.getElementById('chCo').value,tee,need:+document.getElementById('chN').value,note:document.getElementById('chNote').value})
      .then(()=>{if(typeof closeSheet==='function')closeSheet();TAB='game';say('Tee time posted');return load()})
      .catch(x=>{err.textContent=errMsg(x);btn.disabled=false})}}

document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;let b;
  if((b=t.closest('[data-chtab]'))){e.preventDefault();TAB=b.dataset.chtab;rerender();if(Date.now()-LAST>20000)load();return}
  if(t.closest('[data-chstart]')){e.preventDefault();if(typeof setTab==='function')setTab('golf');return}
  if(t.closest('[data-chpost]')){e.preventDefault();openPost();return}
  if((b=t.closest('[data-chjoin]'))){e.preventDefault();b.disabled=true;
    call('/clubhouse/join',{id:+b.dataset.chjoin}).then(r=>{say(r.in?'You\'re in. Say hi to the group.':'You\'re out of that tee time.');return load()}).catch(x=>{say(errMsg(x));b.disabled=false});return}
  if((b=t.closest('[data-choff]'))){e.preventDefault();if(!confirm('Take this tee time down? It leaves the board for everyone.'))return;
    call('/clubhouse/game-off',{id:+b.dataset.choff}).then(()=>{say('Taken down');return load()}).catch(x=>say(errMsg(x)));return}});

const css=`.ch{margin:14px 0 6px}
.ch .chbody{padding:0;overflow:hidden;margin-top:12px}
.ch .chtop{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px}
.ch .chtag{font:700 22px/1 var(--display,'Barlow Condensed'),sans-serif;letter-spacing:.02em;text-transform:uppercase}
.ch .chlive{display:flex;align-items:center;gap:7px;font-size:14px;font-weight:600;color:var(--ok,#8fd19e)}
.ch .chlive i{display:block;width:9px;height:9px;border-radius:50%;background:var(--nxc,#62c184);animation:chpulse 1.8s infinite}
@keyframes chpulse{0%{box-shadow:0 0 0 0 rgba(98,193,132,.6)}70%{box-shadow:0 0 0 8px rgba(98,193,132,0)}100%{box-shadow:0 0 0 0 rgba(98,193,132,0)}}
@media (prefers-reduced-motion:reduce){.ch .chlive i{animation:none}}
.ch .chtabs{display:flex;gap:24px;border-bottom:1px solid var(--line)}
.ch .chtabs button{min-height:44px;margin-bottom:-1px;padding:0 1px;border:0;border-bottom:3px solid transparent;background:transparent;color:var(--muted);font:700 17px 'Barlow Condensed',sans-serif;letter-spacing:.06em;text-transform:uppercase;cursor:pointer}
.ch .chtabs button.on{color:var(--text);border-bottom-color:var(--silver,#d5dae1)}
.ch .chrow:last-child{border-bottom:0}
.ch .chrow{display:grid;grid-template-columns:44px 1fr auto;gap:12px;align-items:center;padding:11px 14px;border-bottom:1px solid var(--line)}
.ch .chrow .av{width:44px;height:44px}
.ch .chw{display:flex;flex-direction:column;min-width:0}
.ch .chw b{font:700 20px/1.05 var(--display,'Barlow Condensed'),sans-serif;letter-spacing:.02em;text-transform:uppercase;overflow-wrap:anywhere}.ch .chw b small{color:var(--muted);font:500 14px var(--body);letter-spacing:0;text-transform:none}
.ch .chw span{margin-top:2px;font-size:14px;color:var(--muted)}
.ch .chsc{text-align:right}.ch .chsc b{display:block;font:800 26px/1 'Big Shoulders Display',var(--display),sans-serif}
.ch .chsc b.under{color:var(--ok,#8fd19e)}.ch .chsc small,.ch .chat{font-size:12px;color:var(--muted)}
.ch .chico{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:800 13px 'Barlow Condensed',sans-serif;background:var(--silver,#d5dae1);color:#0a0b0d}
.ch .chico.eagle,.ch .chico.albatross,.ch .chico.ace{background:var(--ok,#8fd19e)}
.ch .chico.ev{background:#C8161F;color:#fff}.ch a.chev{color:inherit;text-decoration:none}
.ch .chnone{margin:0;padding:14px 14px 0;color:var(--muted);font-size:15px;line-height:1.45}
.ch .chacts{display:flex;gap:8px;padding:12px 14px;flex-wrap:wrap}.ch .chacts .btn{flex:1;min-height:46px}
.ch .chacts .btn.small{flex:none}
.ch .chgame{border-bottom:1px solid var(--line)}.ch .chgame .chacts{padding-top:4px}
.ch .chgh{display:flex;justify-content:space-between;gap:10px;padding:12px 14px 0}
.ch .chgh .morebtn{margin-left:0}
.ch .chneed{margin-left:auto;font:700 15px 'Barlow Condensed',sans-serif;color:var(--warn,#e8a33a);white-space:nowrap}
.ch .chnote{margin:6px 14px 0;font-size:14px;color:var(--muted)}
#chForm .chlbl{display:block;font-size:13px;color:var(--muted);margin:10px 0 4px}#chForm .field{width:100%}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&onHome()&&Date.now()-LAST>30000)load()});
if(typeof window.signedIn==='function'){const orig=window.signedIn;window.signedIn=function(){const r=orig.apply(this,arguments);B=null;setTimeout(load,600);return r}}
setInterval(()=>{if(document.visibilityState==='visible'&&onHome())load()},60000);
window.RNGCCLUBHOUSE={today:()=>B&&B.today||[],peek,load,openPost};
})();
