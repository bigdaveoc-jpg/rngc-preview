/* RNGC guest pass (David, Nov 11 2026): players from other clubs at a club event scan a QR code and get the whole
   golf tracking system (scorecard, live leaderboard, side games, rounds and stats) on event day and for 72 hours after
   the event. Then the pass expires and the golf tab offers an upgrade. The upgrade price is not set yet (price study).

   Loads after the main script. Pieces:
   - leaders: "Guest pass QR" on an event card -> a QR code and a typed code for that event
   - guests: open the link (?pass=EVENT-CODE) -> name and club -> golf tab opens
   - golf tab: a bar with the time left; after expiry, the upgrade screen instead of "members only"
   The club server should issue and check passes (/admin/pass and /pass/redeem). Until it answers, PREVIEW mode makes
   the code on the phone, which anyone reading this file could copy, so it is only for the preview site. */
(function(){
'use strict';
const PASS_KEY='rngc-guest-pass',WANT_KEY='rngc-golf-upgrade-interest';
const AFTER_MS=72*3600e3;
/* PREVIEW makes codes on the phone; it turns off on its own once bucks.js has the club server address (CLUB_API) */
const PREVIEW=!(typeof window!=='undefined'&&window.RNGCBUCKS&&window.RNGCBUCKS.api());
const club=(path,body)=>window.RNGCBUCKS.club(path,body);
const TZ='America/Los_Angeles';   /* club events are in California and Nevada */

/* ---------- time window (pure, tested) ---------- */
function tzOffsetMs(ms){            /* how far Pacific time is from UTC at that moment */
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:TZ,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(new Date(ms)).map(x=>[x.type,x.value]));
  return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second)-Math.floor(ms/1000)*1000;
}
function zoned(date,h,m,s){         /* a Pacific wall-clock time on that date, as epoch ms */
  const [y,mo,d]=date.split('-').map(Number),guess=Date.UTC(y,mo-1,d,h,m,s);
  return guess-tzOffsetMs(guess-tzOffsetMs(guess));
}
function windowFor(date){const start=zoned(date,0,0,0),dayEnd=zoned(date,23,59,59)+999;return {start,dayEnd,exp:dayEnd+AFTER_MS}}
function status(p,now){
  if(!p||!p.start||!p.exp)return 'none';
  if(now<p.start)return 'early';
  if(now<=p.dayEnd)return 'event';
  if(now<p.exp)return 'after';
  return 'expired';
}
const isOpen=st=>st==='event'||st==='after';
function leftText(ms){
  if(ms<=0)return 'ended';
  const h=Math.floor(ms/3600e3),d=Math.floor(h/24),m=Math.floor(ms%3600e3/6e4);
  return d?`${d} day${d>1?'s':''} ${h%24} hr`:h?`${h} hr ${m} min`:`${Math.max(1,m)} min`;
}
function previewCode(ev){let x=2166136261;for(const c of 'rngc-pass:'+ev){x^=c.charCodeAt(0);x=Math.imul(x,16777619)}
  const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';x>>>=0;for(let i=0;i<6;i++){s+=A[x%32];x=Math.floor(x/32)||(x^0x9e3779b9)>>>0}return s}
function parsePass(q){const m=/^([a-z0-9]{2,24})-([A-Z2-9]{6,12})$/i.exec(String(q||'').trim());return m?{ev:m[1].toLowerCase(),code:m[2].toUpperCase()}:null}

window.RNGCPASS={windowFor,status,leftText,previewCode,parsePass,AFTER_MS,findName,rosterOf,
  get(){try{return JSON.parse(localStorage.getItem(PASS_KEY)||'null')}catch(e){return null}},
  active(){return isOpen(status(this.get(),Date.now()))}};
if(typeof document==='undefined'||typeof S==='undefined')return;   /* tests stop here */

/* ---------- app glue ---------- */
const P=window.RNGCPASS;
const evById=id=>(typeof EVENTS!=='undefined'?EVENTS:[]).find(e=>e.id===id);
const isLeader=()=>!!(S.authMe&&(S.authMe.role==='admin'||(S.authMe.leads||[]).length))||!!S.demo;
const fmt=ms=>new Date(ms).toLocaleString('en-US',{timeZone:TZ,weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const savePass=p=>{try{localStorage.setItem(PASS_KEY,JSON.stringify(p))}catch(e){}};
/* collab events (David, Nov 26 2026, Fat Friday with Legends Golf Club): a scan first asks "which club are you with?"
   with both logos, then the name finder seats them on their group. A partner club's guests get their own club view:
   their logo on Profile, golf and events, no Raiders football games tab. Logos are cut from the event flyer. */
const HOME_CLUB={key:'rngc',name:'Raider Nation Golf Club',logo:'assets/clubs/rngc-fatfriday.png'};
/* Legends parked Dec 5 2026 (David): no partner-club pick or Legends look. Un-park = move the entry back into PARTNERS. */
const PARKED_PARTNERS=[{key:'legends',name:'Legends Golf Club',logo:'assets/clubs/legends-gc.png',re:/\blegends\b/i}];
const PARTNERS=[];
const partnerOf=e=>e?PARTNERS.find(x=>x.re.test(e.name||''))||null:null;
function guestClub(){if(authTok())return null;const p=P.get();if(!p||!isOpen(status(p,Date.now())))return null;return PARTNERS.find(x=>x.name===p.club)||null}
P.guestClub=guestClub;
function clubView(){const g=guestClub();document.body.classList.toggle('gp-partner',!!g);
  if(g&&window.RNGCTHEME&&!RNGCTHEME.cur()&&RNGCTHEME.clubs[g.key])RNGCTHEME.set(g.key)}   /* a partner guest gets their club's whole look */
function clubPick(evId,code){const e=evById(evId),partner=partnerOf(e);
  openSheet(`<h3 style="margin:0">Which club are you with?</h3><p class="sub" style="margin:4px 0 12px">${esc(e.name)}</p>
   <div class="gpclubs">${[partner,HOME_CLUB].map(c=>`<button type="button" class="gpclub" data-gpclub="${c.key}" aria-label="${esc(c.name)}"><img src="${c.logo}" alt="${esc(c.name)}"></button>`).join('')}</div>
   <p class="meta" style="text-align:center;margin:12px 0 0">Raider Nation member? <button class="linkbtn" data-signin style="margin:0">Sign in</button></p>`);
  document.querySelectorAll('[data-gpclub]').forEach(b=>b.addEventListener('click',()=>{const c=b.dataset.gpclub===HOME_CLUB.key?HOME_CLUB:partner;nameSheet(evId,code,c)}))}
/* a guest's Profile: their club, their group, their event */
function guestProfileHTML(){if(authTok())return '';const p=P.get();if(!p||!isOpen(status(p,Date.now())))return '';
  const c=PARTNERS.find(x=>x.name===p.club)||(p.club===HOME_CLUB.name?HOME_CLUB:null),e=evById(p.ev);
  let grp='';try{const f=JSON.parse(localStorage.getItem('rngc-field:'+p.ev)||'null'),me=rosterOf(f).find(x=>x.id===p.pid);
    if(me)grp=`<div class="card gpmine" style="grid-template-columns:auto 1fr"><i class="ph-fill ph-flag-pennant"></i><div><b>${esc(grpName(me.team))}, starts on hole ${me.start}</b><span>${me.mates.length?'With '+esc(me.mates.join(', ')):'Your group'}</span></div></div>`}catch(x){}
  return `<div class="gpprof">${c?`<img src="${c.logo}" alt="${esc(c.name)}">`:''}<h3>${esc(p.name||'Guest')}</h3><p class="meta">${esc(c?c.name:(p.club||'Guest'))} · guest of Raider Nation Golf Club</p></div>
   ${e?`<div class="card" style="padding:12px 14px"><b style="font-family:var(--display);font-size:20px;text-transform:uppercase">${esc(e.name)}</b><div class="meta">${esc(e.where||'')}</div></div>`:''}${grp}
   <button class="btn full" data-gpcard><i class="ph-bold ph-golf"></i> My scorecard</button>
   <button class="btn ghost full" data-gpboard><i class="ph-bold ph-ranking"></i> Leaderboard</button>
   ${c&&c!==HOME_CLUB?clockCard(p)+moreCard(p):''}
   ${typeof isStandalone==='function'&&isStandalone()?'':'<button class="btn ghost full" data-getapp><i class="ph-bold ph-device-mobile"></i> Put the app on your phone</button>'}
   <button class="btn ghost full" id="gpSi">Raider Nation member? Sign in</button><button class="btn ghost full" id="gpCloseP">Close</button>`}
/* a themed club's Home (David, Nov 26: the whole app in the other club's look): their logo, their guest's event,
   group, scorecard and leaderboard; none of Raider Nation's chapters, football, join or sponsor blocks */
/* the 72 hours (David, Nov 26: "remember it's only a 72 hour access"): event day, then 72 hours, then it ends */
const clockText=p=>{const st=status(p,Date.now());
  return st==='event'?'Event day, then 72 hours. Ends '+fmt(p.exp):st==='after'?leftText(p.exp-Date.now())+' left. Ends '+fmt(p.exp):st==='expired'?'Ended '+fmt(p.exp):''};
const clockCard=p=>{const st=status(p,Date.now());if(st==='none'||st==='early')return '';
  return `<div class="card clubev gpclock${st==='expired'?' over':''}"><i class="ph-fill ph-timer"></i><div><b>${st==='expired'?'Your 72 hours are up':'Your access: 72 hours'}</b><span>${esc(clockText(p))}</span></div></div>`};
const LEAD_KEY='rngc-lead-sent:';
const leadSent=p=>{try{return !!(p&&localStorage.getItem(LEAD_KEY+p.id))}catch(e){return false}};
const moreCard=p=>`<button type="button" class="card gpmorecard" data-gpmore><i class="ph-fill ph-sparkle"></i><span><b>${leadSent(p)?'Thanks, we got it':'Interested in more?'}</b><small>${leadSent(p)?'We\'ll be in touch. Tap to send more.':'Keep your golf, or get this app for your own club.'}</small></span><i class="ph-bold ph-caret-right"></i></button>`;
/* a themed club's Home (David, Nov 26: the whole app in the other club's look): their logo, their guest's event,
   group, scorecard and leaderboard, the 72-hour clock and Interested in more; none of Raider Nation's chapters,
   football, join or sponsor blocks */
window.rngcClubHome=()=>{const T=window.RNGCTHEME&&RNGCTHEME.cur();if(!T)return '';
  const p=authTok()?null:P.get(),st=p?status(p,Date.now()):'none',open=isOpen(st),over=st==='expired';
  const today=new Date().toISOString().slice(0,10),evs=(typeof EVENTS!=='undefined'?EVENTS:[]);
  const e=((open||over)&&evById(p.ev))||evs.filter(x=>(x.date||'')>=today&&(partnerOf(x)||{}).key===T.key).sort((a,b)=>a.date<b.date?-1:1)[0]||null;
  const f=e&&e.date&&typeof fmtDate==='function'?fmtDate(e.date):null,first=(open||over)&&p.name?String(p.name).split(' ')[0]:'';
  let grp='';if(open)try{const fl=JSON.parse(localStorage.getItem('rngc-field:'+p.ev)||'null'),me=rosterOf(fl).find(x=>x.id===p.pid);
    if(me)grp=`<div class="card gpmine" style="grid-template-columns:auto 1fr"><i class="ph-fill ph-flag-pennant"></i><div><b>${esc(grpName(me.team))}, starts on hole ${me.start}</b><span>${me.mates.length?'With '+esc(me.mates.join(', ')):'Your group'}</span></div></div>`}catch(x){}
  return `<div class="rise clubhome">
   <div class="clubhero"><img src="${RNGCTHEME.logo()}" alt="${esc(T.name)}">
    <h1>${first?(over?'Thanks for playing, ':'Welcome, ')+esc(first):'Welcome to '+esc(T.short)}</h1>
    <p>${f?f.dow+', '+f.m+' '+f.d+' · ':''}${esc(T.name)}</p></div>
   ${e?`<div class="card clubev"><i class="ph-fill ph-golf"></i><div><b>${esc(e.name)}</b><span>${esc(e.where||'')}</span></div></div>`:''}${grp}
   ${p&&(open||over)?clockCard(p):''}
   ${open?`<button class="btn full" data-gpcard><i class="ph-bold ph-golf"></i> My scorecard</button>
   <button class="btn ghost full" data-gpboard><i class="ph-bold ph-ranking"></i> Leaderboard</button>`
   :over?'':`<div class="card clubev"><i class="ph-fill ph-qr-code"></i><div><b>Scan your event QR code</b><span>It puts you on your team and opens your scorecard.</span></div></div>`}
   ${p&&(open||over)?moreCard(p):''}
   ${typeof isStandalone==='function'&&isStandalone()?'':'<button class="btn ghost full" data-getapp><i class="ph-bold ph-device-mobile"></i> Put the app on your phone</button>'}
   <p class="clubfoot">${esc(T.name)} · played with Raider Nation Golf Club · Powered by ATG</p></div>`};

/* Interested in more? (David, Nov 26 2026: "an interested in more page on the invites to other clubs as they use this;
   remember it's only a 72 hour access"). Guests from a partner club say what they want next; it goes to the club
   server (/pass/lead) and the club admins get a phone alert. Works after the 72 hours too. */
const MORE_OPTS=[['keep','Keep my golf','Scorecard, rounds and stats after the 72 hours'],
  ['club','This app for my club','Your logo, colors, events and live scoring'],
  ['events','More events with Raider Nation','Get invited to the next one'],
  ['join','Join Raider Nation Golf Club','Chapters, club events and the Raider Cup']];
function moreHTML(){const p=P.get()||{},T=window.RNGCTHEME&&RNGCTHEME.cur(),c=PARTNERS.find(x=>x.name===p.club);
  const clubName=(c&&c.name)||(T&&T.name)||p.club||'';
  return `<div class="gpmore"><h3>Interested in more?</h3>
   <p class="sub">${p.exp?esc(status(p,Date.now())==='expired'?'Your 72 hours ended '+fmt(p.exp)+'. Your rounds are still saved on this phone.':'Your guest access lasts 72 hours after the event. It ends '+fmt(p.exp)+'.'):'Guest access lasts 72 hours after the event.'}</p>
   <form id="gpMoreF" novalidate>
    <div class="lbl">What would you like?</div>
    <div class="gpopts">${MORE_OPTS.map(([k,t,d])=>`<label class="gpopt"><input type="checkbox" name="w" value="${k}"><span><b>${t}</b><small>${d}</small></span></label>`).join('')}</div>
    <div class="lbl">How do we reach you?</div>
    <input class="field" id="gmName" placeholder="Your name" autocomplete="name" value="${esc(p.name||'')}" maxlength="60">
    <input class="field" id="gmClub" placeholder="Your club" autocomplete="organization" value="${esc(clubName)}" maxlength="80">
    <select class="field" id="gmRole" aria-label="Your role"><option value="">Your role at the club</option><option>Member</option><option>Board or organizer</option><option>Owner or manager</option></select>
    <input class="field" id="gmPhone" type="tel" placeholder="Phone" autocomplete="tel" maxlength="30">
    <input class="field" id="gmEmail" type="email" placeholder="Email" autocomplete="email" maxlength="120">
    <textarea class="field" id="gmNote" rows="3" placeholder="Anything else? Like how many members your club has." maxlength="600"></textarea>
    <p class="gperr" id="gmErr" role="alert"></p>
    <button class="btn full" type="submit"><i class="ph-bold ph-paper-plane-tilt"></i> Send</button>
    <p class="meta gpfine">Phone or email is enough. We only use it to follow up with you.</p>
   </form></div>`}
window.rngcMore=()=>{openSheet(moreHTML());
  const f=$('#gpMoreF'),err=$('#gmErr');
  f.addEventListener('submit',async ev=>{ev.preventDefault();err.textContent='';
    const p=P.get()||{},wants=[...f.querySelectorAll('input[name=w]:checked')].map(x=>x.value),v=id=>$('#'+id).value.trim();
    const body={pass:p.token||'',wants,name:v('gmName'),club:v('gmClub'),role:v('gmRole'),phone:v('gmPhone'),email:v('gmEmail'),note:v('gmNote')};
    if(!wants.length){err.textContent='Pick at least one.';return}
    if(!body.phone&&!body.email){err.textContent='Add a phone number or an email so we can reach you.';return}
    if(body.email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email)){err.textContent='That email doesn\'t look right.';return}
    const btn=f.querySelector('button[type=submit]');btn.disabled=true;
    try{if(!PREVIEW)await club('/pass/lead',body);
      try{localStorage.setItem(LEAD_KEY+(p.id||'x'),String(Date.now()))}catch(x){}
      $('#sheet').querySelector('.gpmore').innerHTML=`<div class="gpdone"><i class="ph-fill ph-check-circle"></i><h3>Thanks${body.name?', '+esc(body.name.split(' ')[0]):''}</h3><p class="sub">We got it and we'll be in touch soon.</p><button class="btn full" type="button" id="gmClose">Done</button></div>`;
      $('#gmClose').addEventListener('click',closeSheet);if(typeof renderHome==='function')renderHome()}
    catch(x){err.textContent=x.message||'Could not send. Try again in a minute.';btn.disabled=false}})};
document.addEventListener('click',e=>{if(e.target.closest('[data-gpmore]')){e.preventDefault();window.rngcMore()}});
window.rngcGuestProfile=()=>{const h=guestProfileHTML();if(!h)return false;openSheet(h);
  $('#gpCloseP').addEventListener('click',closeSheet);$('#gpSi').addEventListener('click',()=>{closeSheet();setTimeout(openSignIn,330)});return true};

(function(){const s=document.createElement('style');s.textContent=`
#v-golf.gp{display:flex;flex-direction:column}
#v-golf.gp iframe{flex:1;height:auto;min-height:0}
.gpbar{display:flex;align-items:center;gap:10px;justify-content:space-between;padding:8px 16px;background:var(--panel);border-bottom:1px solid var(--line);font-size:14px}
.gpbar b{font-weight:700}.gpbar span{color:var(--muted)}
.gpbar .btn{min-height:36px;padding:0 14px;font-size:14px;flex:none}
.gpup .opt{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:center;padding:14px;margin-top:10px;text-align:left}
.gpup .opt b{display:block;font-family:var(--display);font-size:20px;text-transform:uppercase}
.gpup .opt small{color:var(--muted);font-size:13px}
.gpup .opt .pr{font-family:var(--display);font-weight:800;font-size:22px;text-align:right;white-space:nowrap}
.gpup .opt .pr small{display:block;font-family:var(--body);font-weight:600;font-size:11px}
.gpcode{text-align:center;font:700 26px/1.2 ui-monospace,monospace;letter-spacing:.12em;margin:0}
.gphits{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.gphit{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;min-height:48px;padding:10px 14px;border-radius:12px;border:1px solid var(--line);background:var(--panel);color:var(--text);font:inherit;text-align:left;cursor:pointer}
.gphit b{font-weight:700;font-size:16px}.gphit span{color:var(--muted);font-size:13px;white-space:nowrap}
.gpmine{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;padding:12px 14px;margin-top:10px;border:1px solid var(--silver)}
.gpmine>i{font-size:26px;color:#62c184}.gpmine b{display:block;font-size:16px}.gpmine span{display:block;color:var(--muted);font-size:13px}
.gpqr{position:relative;background:#fff;padding:14px;border-radius:12px;max-width:300px;margin:0 auto;box-shadow:0 0 0 3px var(--silver),0 10px 30px rgba(0,0,0,.45)}
.gpqr svg{display:block;width:100%;height:auto}
.gpqr .gplogo{position:absolute;left:50%;top:50%;width:22%;aspect-ratio:1;transform:translate(-50%,-50%);background:#fff;border-radius:10px;padding:4px;box-sizing:content-box;display:flex}
.gpqr .gplogo img{width:100%;height:100%;display:block}
.gpqr.gpload{aspect-ratio:1;display:flex;align-items:center;justify-content:center;color:#555;font-size:14px}
.gphome{padding:16px;margin:0 0 16px;border:1px solid var(--silver);text-align:center;background:radial-gradient(120% 80% at 50% 0,rgba(var(--silver-rgb,213,218,225),.14),transparent 60%),var(--panel)}
.gphome .tag{display:inline-flex;align-items:center;gap:6px;font:700 13px/1 var(--display);letter-spacing:.08em;text-transform:uppercase;color:var(--bg);background:var(--silver);padding:6px 10px;border-radius:4px}
.gpclubs{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.gpclub{display:flex;align-items:center;justify-content:center;padding:10px 6px;min-height:120px;border:0;border-radius:6px;background:none;cursor:pointer;transition:transform .15s ease}
.gpclub:hover{transform:scale(1.04)}.gpclub:active{transform:scale(.97)}.gpclub:focus-visible{outline:2px solid var(--silver);outline-offset:2px}
.gpclub img{width:100%;max-height:140px;object-fit:contain;display:block}
.gplogohd{display:block;width:70%;max-width:240px;max-height:110px;margin:0 auto 12px;object-fit:contain}
.gpprof{text-align:center;margin:0 0 12px}.gpprof img{display:block;width:75%;max-width:260px;max-height:130px;margin:0 auto 10px;object-fit:contain}
.gpprof h3{margin:0}.gpprof .meta{margin:4px 0 0}
body.gp-partner .tab[data-tab="games"],body.gp-partner .subnav[data-for="games"],body.gp-partner .tab[data-tab="members"],body.gp-partner .subnav[data-for="members"]{display:none}
.clubhome{display:flex;flex-direction:column;gap:10px;padding-top:14px}
.clubhero{text-align:center;padding:22px 16px 18px;border:1px solid var(--line);border-radius:6px;background:radial-gradient(110% 90% at 50% 0,rgba(var(--silver-rgb,213,218,225),.16),transparent 65%),var(--panel)}
.clubhero img{display:block;width:82%;max-width:320px;margin:0 auto 14px}
.clubhero h1{font-family:var(--display);font-size:30px;text-transform:uppercase;letter-spacing:.03em;margin:0;line-height:1.05}
.clubhero p{color:var(--muted);margin:6px 0 0}
.clubev{display:grid;grid-template-columns:auto 1fr;gap:12px;align-items:center;padding:12px 14px}
.clubev>i{font-size:26px;color:var(--silver)}.clubev b{display:block;font-size:16px}.clubev span{display:block;color:var(--muted);font-size:13px}
.gpclock>i{color:var(--silver)}.gpclock.over>i{color:#c0262d}
.gpmorecard{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;width:100%;padding:14px;text-align:left;border:1px solid var(--silver);color:var(--text);cursor:pointer}
.gpmorecard>i:first-child{font-size:26px;color:var(--silver)}.gpmorecard b{display:block;font-size:17px}.gpmorecard small{display:block;color:var(--muted);font-size:13px}
.gpmore h3{margin:0}.gpmore .sub{margin:4px 0 6px}.gpmore .lbl{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:14px 0 8px}
.gpopts{display:grid;gap:8px}
.gpopt{display:grid;grid-template-columns:22px 1fr;gap:12px;align-items:start;padding:12px 14px;border:1px solid var(--line);border-radius:6px;background:var(--panel);cursor:pointer}
.gpopt input{width:20px;height:20px;margin-top:2px;accent-color:var(--silver)}.gpopt b{display:block;font-size:15px}.gpopt small{display:block;color:var(--muted);font-size:13px}
.gpopt:has(input:checked){border-color:var(--silver);box-shadow:inset 0 0 0 1px var(--silver)}
.gpmore .field{display:block;width:100%;margin-top:8px;min-height:46px;padding:10px 12px;border-radius:6px;border:1px solid var(--line);background:var(--panel)}
.gpmore textarea.field{min-height:76px;resize:vertical}.gpmore .btn{margin-top:12px}
.gperr{color:#e5484d;font-size:14px;min-height:1.2em;margin:8px 0 0}.gpfine{text-align:center;margin:8px 0 4px}
.gpdone{text-align:center;padding:12px 0}.gpdone>i{font-size:46px;color:var(--silver)}.gpdone h3{margin:6px 0 2px}
.clubfoot{text-align:center;color:var(--muted);font-size:12px;margin:8px 0 18px}
.gphome h3{font-family:var(--display);font-size:24px;text-transform:uppercase;margin:10px 0 2px}
.gphome .meta{margin:0 0 14px}
.gphome .gpqr{max-width:260px}
.gphome .gpcode{margin:14px 0 12px;font-size:22px}
.gphome .acts{display:flex;gap:8px}
.gphome .acts .btn{flex:1}
.rl-guest{margin:12px 0 0;border-radius:12px;border-color:var(--line)}
`;document.head.appendChild(s)})();

/* leaders: QR for an event */
async function issue(ev){
  if(!PREVIEW){const r=await club('/admin/pass',{ev});return r.code}
  return previewCode(ev);
}
/* one code per event, made once and kept for this visit */
const qrCache={};
async function passData(ev){
  if(qrCache[ev])return qrCache[ev];
  const [code,qr]=await Promise.all([issue(ev),loadQR()]);
  const link=location.origin+location.pathname+'?pass='+ev+'-'+code;
  const q=qr(0,'H');q.addData(link);q.make();   /* H: the club mark in the middle still scans */
  return qrCache[ev]={code,link,svg:q.createSvgTag({cellSize:6,margin:0,scalable:true})};
}
const qrBox=d=>`<div class="gpqr">${d.svg}<span class="gplogo"><img src="assets/app/icon-192.png?v=ross1" alt=""></span></div>`;
async function showPassQR(ev){
  const e=evById(ev);if(!e)return;
  try{const d=await passData(ev),w=windowFor(e.date);
    openSheet(`<h3 style="margin:0;text-align:center">Guest golf pass</h3>
     <p class="meta" style="text-align:center;margin:6px 0 12px">${esc(e.name)}. Guests scan with the phone camera and tap the link.</p>
     ${qrBox(d)}
     <p class="meta" style="text-align:center;margin:14px 0 4px">No camera? Open the club app and type this pass code:</p>
     <p class="gpcode">${esc(ev.toUpperCase()+'-'+d.code)}</p>
     <p class="meta" style="text-align:center;margin:10px 0 0">Full golf tracking from ${esc(fmt(w.start))} until ${esc(fmt(w.exp))} (event day plus 72 hours).${PREVIEW?' Preview code: the live code comes from the club server.':''}</p>
     <div class="acts" style="display:flex;gap:8px;margin-top:14px"><button class="btn ghost" style="flex:1" data-gpshare="${esc(d.link)}"><i class="ph-bold ph-share-network"></i> Share link</button></div>`);
  }catch(err){toast(err.message||'Could not make the pass')}
}
/* event day: the guest pass QR sits at the top of the leaders' Home screen (David, Nov 14 2026: "on the day of put the
   qr code on Ross's home screen"). Leaders only, only on the event's own day in Pacific time. */
const todayPT=()=>new Date().toLocaleDateString('en-CA',{timeZone:TZ});
window.passHomeCard=function(){
  if(!isLeader())return '';
  const t=todayPT(),e=(typeof EVENTS!=='undefined'?EVENTS:[]).find(x=>x.date===t&&!x.status&&(typeof SCORECARD_EVENTS==='undefined'||SCORECARD_EVENTS.includes(x.id)));
  if(!e)return '';
  const d=qrCache[e.id];
  if(!d)setTimeout(()=>passData(e.id).then(()=>{const b=document.getElementById('gphome');if(b)b.outerHTML=window.passHomeCard()})
    .catch(err=>{const b=document.querySelector('#gphome .gpqr');if(b)b.textContent=err.message||'Could not make the pass. Pull down to try again.'}),0);
  return `<div class="card gphome rise" id="gphome"><span class="tag"><i class="ph-fill ph-qr-code"></i> Today &middot; Guest golf pass</span>
   <h3>${esc(e.name)}</h3><p class="meta">Guests scan with the phone camera. Live scorecard, side games and stats, today plus 72 hours.</p>
   ${d?qrBox(d):'<div class="gpqr gpload">Making the code...</div>'}
   <p class="gpcode">${d?esc(e.id.toUpperCase()+'-'+d.code):'&nbsp;'}</p>
   <div class="acts"><button class="btn" data-gpshare="${d?esc(d.link):''}"${d?'':' disabled'}><i class="ph-bold ph-share-network"></i> Share link</button><button class="btn ghost" data-gpqr="${esc(e.id)}"><i class="ph-bold ph-arrows-out"></i> Full screen</button></div></div>`;
};
/* guest QR inside the LIVE banner on Home (David, Dec 19 2026: "When the event is live we need to have the guest qr code
   on the live area on the home screen", then "Open the guest qr app to anyone for 72 hours"). Everyone sees the event's
   guest pass while the event is live, signed in or not; the club server only hands the code out while it is live. */
const liveQR={};
window.passLiveBox=function(ev){
  const d=liveQR[ev];
  if(!d&&!liveQR[ev+':busy']){liveQR[ev+':busy']=1;
    const base=window.RNGCBUCKS&&window.RNGCBUCKS.api&&window.RNGCBUCKS.api();
    const get=base?fetch(base+'/pass/live',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({ev})})
      .then(async r=>{const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Could not make the guest code.');return j.code})
      :Promise.resolve(previewCode(ev));
    Promise.all([get,loadQR()]).then(([code,qr])=>{const link=location.origin+location.pathname+'?pass='+ev+'-'+code,q=qr(0,'H');q.addData(link);q.make();
      liveQR[ev]=qrCache[ev]={code,link,svg:q.createSvgTag({cellSize:6,margin:0,scalable:true})};const b=document.getElementById('rlGuest');if(b)b.outerHTML=window.passLiveBox(ev)})
      .catch(err=>{delete liveQR[ev+':busy'];const b=document.querySelector('#rlGuest .gpqr');if(b)b.textContent=err.message||'Could not make the guest code. Pull down to try again.'})}
  return `<div class="gphome rl-guest" id="rlGuest"><span class="tag"><i class="ph-fill ph-qr-code"></i> Guest QR</span>
   <p class="meta">Guests scan with the phone camera to play today: live scorecard, side games and stats for 72 hours.</p>
   ${d?qrBox(d):'<div class="gpqr gpload">Making the code...</div>'}
   ${d?`<p class="gpcode">${esc(ev.toUpperCase()+'-'+d.code)}</p>`:''}
   <div class="acts"><button class="btn" type="button" data-gpshare="${d?esc(d.link):''}"${d?'':' disabled'}><i class="ph-bold ph-share-network"></i> Share link</button><button class="btn ghost" type="button" data-gpqr="${esc(ev)}"${d?'':' disabled'}><i class="ph-bold ph-arrows-out"></i> Full screen</button></div></div>`;
};
window.passBtn=e=>isLeader()&&!isPast(e.date)?`<button class="btn small ghost" data-gpqr="${esc(e.id)}"><i class="ph-bold ph-qr-code"></i> Guest pass QR</button>`:'';

/* guests: open the link */
async function redeem(ev,code,name,clubName){
  const e=evById(ev);if(!e)throw new Error('That pass is for an event we can\'t find.');
  if(!PREVIEW){const r=await club('/pass/redeem',{ev,code,name,club:clubName});return r.pass}
  if(code!==previewCode(ev))throw new Error('That pass code doesn\'t match this event.');
  return Object.assign({ev,name,club:clubName,ename:e.name,date:e.date,at:Date.now()},windowFor(e.date));
}
/* guests: find your name on the event's groups (David, Nov 14 2026: "they either create a profile or enter their name
   then it matches to the player on the roster"). Type a few letters, tap your name, golf opens on your group's card
   with your name on this phone. Not on the list: the name you typed becomes your guest profile. */
function normName(t){return String(t||'').toLowerCase().replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim()}
function rosterOf(f){const out=[];for(const t of (f&&f.teams)||[])for(const p of t.players||[])out.push({id:p.id,name:p.name,team:t.id,start:t.start,mates:(t.players||[]).filter(x=>x.id!==p.id).map(x=>x.name)});return out}
function findName(list,q){const qt=normName(q).split(' ').filter(Boolean);if(!qt.length||normName(q).length<2)return [];
  return list.filter(p=>{const nt=normName(p.name).split(' ');return qt.every(w=>nt.some(n=>n.startsWith(w)||(n.length>=3&&w.startsWith(n))))}).slice(0,6)}   /* "Arturo" finds Art, "Robert" finds Rob (Fat Friday names, Dec 1 2026) */
const grpName=id=>'Group '+String(id||'').slice(1);
function openRedeem(pp){nameSheet(pp.ev,pp.code)}
function nameSheet(evId,code,picked){
  const pp={ev:evId,code:code||''},e=evById(pp.ev);
  if(!e){toast('That pass is for an event we can\'t find.');return}
  const w=windowFor(e.date),st=status(w,Date.now());
  if(st==='expired'){showUpgrade({ename:e.name,exp:w.exp});return}
  if(!picked&&partnerOf(e)){clubPick(evId,code);return}
  const opp=picked?picked.name:(/vs (?:the )?(.+)$/i.exec(e.name)||[])[1]||'';
  let field=null,roster=[],pick=null;
  openSheet(`${picked?`<img class="gplogohd" src="${picked.logo}" alt="${esc(picked.name)}">`:''}<h3 style="margin:0">Welcome to the course</h3><p class="sub" style="margin:4px 0 10px">${esc(e.name)} - ${esc(e.where)}</p>
   <label class="meta" for="gpName" style="display:block;margin:0 0 6px">Find your name</label>
   <input class="field" id="gpName" maxlength="24" autocomplete="name" placeholder="Start typing your name">
   <div id="gpHits" class="gphits"></div>
   <div id="gpMine"></div>
   <div id="gpNew" class="meta" style="margin:10px 0 0;display:none">Not on the list? No problem. Tap Start golfing and we'll make your guest profile with that name.</div>
   ${picked?`<input type="hidden" id="gpClub" value="${esc(opp)}"><button type="button" class="linkbtn" id="gpReclub" style="margin:10px 0 0">Not with ${esc(picked.name)}? Change club</button>`:`<label class="meta" for="gpClub" style="display:block;margin:12px 0 6px">Your club</label><input class="field" id="gpClub" maxlength="40" value="${esc(opp)}">`}
   <div class="acts" style="margin-top:14px"><button class="btn full" id="gpGo" style="width:100%"><i class="ph-bold ph-golf"></i> ${st==='early'?'Save my pass':'Start golfing'}</button></div>
   <p class="meta" style="text-align:center;margin:10px 0 0">Free: live scorecard, leaderboard, skins, side games and your stats. Club member? <button class="linkbtn" data-signin style="margin:0">Sign in</button></p>`);
  const inp=$('#gpName'),hits=$('#gpHits'),mine=$('#gpMine'),nw=$('#gpNew');
  const showPick=()=>{if(!pick){mine.innerHTML='';return}
    mine.innerHTML=`<div class="card gpmine"><i class="ph-fill ph-check-circle"></i><div><b>${esc(pick.name)}</b><span>${esc(grpName(pick.team))}, starts on hole ${pick.start}${pick.mates.length?' with '+esc(pick.mates.map(n=>n.split(' ')[0]).join(', ')):''}</span></div><button class="linkbtn" id="gpUnpick" style="margin:0">Not me</button></div>`;
    $('#gpUnpick').onclick=()=>{pick=null;inp.value='';showPick();draw();inp.focus()}};
  const draw=()=>{if(pick){hits.innerHTML='';nw.style.display='none';return}
    const q=inp.value,m=findName(roster,q);
    hits.innerHTML=m.map(p=>`<button type="button" class="gphit" data-pid="${esc(p.id)}"><b>${esc(p.name)}</b><span>${esc(grpName(p.team))} &middot; hole ${p.start}</span></button>`).join('');
    nw.style.display=roster.length&&normName(q).length>=3&&!m.length?'block':'none'};
  inp.addEventListener('input',draw);
  const rc=$('#gpReclub');if(rc)rc.addEventListener('click',()=>clubPick(evId,code));
  hits.addEventListener('click',ev2=>{const b=ev2.target.closest('[data-pid]');if(!b)return;pick=roster.find(p=>p.id===b.dataset.pid)||null;if(pick)inp.value=pick.name.slice(0,24);showPick();draw()});
  if(!PREVIEW)club('/pass/roster',{ev:pp.ev,code:pp.code}).then(r=>{field=r.field;roster=rosterOf(field);draw()}).catch(()=>{});
  $('#gpGo').addEventListener('click',async()=>{
    const typed=inp.value.trim(),clubName=$('#gpClub').value.trim();
    if(!pick&&typed){const ex=roster.filter(p=>normName(p.name)===normName(typed));if(ex.length===1){pick=ex[0];showPick()}}
    const name=pick?pick.name.slice(0,24):typed;
    if(!name){toast('Add your name for the scorecard');inp.focus();return}
    const b=$('#gpGo');b.disabled=true;
    try{const p=await redeem(pp.ev,pp.code,name,clubName);saveGolfName(name);if(pick){p.pid=pick.id;p.team=pick.team}if(clubName)p.club=clubName;savePass(p);if(clubName&&window.RNGCTHEME){const pc=PARTNERS.find(x=>x.name===clubName);RNGCTHEME.set(pc&&RNGCTHEME.clubs[pc.key]?pc.key:null);if(typeof renderHome==='function')renderHome()}
      if(pick)seatOnCard(pp.ev,pick,field);
      closeSheet();syncGolf();
      if(status(p,Date.now())==='early')toast('Pass saved. It opens on '+fmt(p.start));
      else{toast(pick?'You\'re in '+grpName(pick.team)+', '+name.split(' ')[0]+'. Golf is open.':'Welcome, '+name.split(' ')[0]+'. Golf is open.');S.golfv='event';setTab('golf');S.golfv='me'}}
    catch(err){b.disabled=false;toast(err.message)}});
}
/* golf is members only (David, Dec 3 2026). A guest gets in with an event QR code or a member's guest link; a name
   alone no longer opens it. The name is still kept on the phone for the scorecard. */
const NAME_KEY='rngc-golf-name';
function golfName(){try{const n=localStorage.getItem(NAME_KEY);if(n)return n;const g=JSON.parse(localStorage.getItem('rngc-golf-v1')||'null');if(g&&g.setup&&g.me&&g.me.name&&g.me.name!=='You')return g.me.name}catch(e){}return ''}
function saveGolfName(n){try{localStorage.setItem(NAME_KEY,n);const g=JSON.parse(localStorage.getItem('rngc-golf-v1')||'{}');g.me=g.me||{};g.me.name=n;if(g.me.hcp==null)g.me.hcp=18;g.setup=true;localStorage.setItem('rngc-golf-v1',JSON.stringify(g))}catch(e){}}
/* put the guest on their group's card on this phone: the event scorecard reads its saved state when it opens */
function seatOnCard(ev,pick,field){try{
  const K=ev==='nov14'?'rngc-scorecard-ev3':'rngc-scorecard-ev3:'+ev,st=JSON.parse(localStorage.getItem(K)||'{}');   /* each app-made event has its own card (Nov 26 2026) */
  if(ev!=='nov14')localStorage.setItem('rngc-sc-ev',ev);
  if(st.event&&st.event!==ev)return;
  st.event=ev;st.team=pick.team;st.me=pick.id;st.named=pick.team;localStorage.setItem(K,JSON.stringify(st));
  if(field)localStorage.setItem('rngc-field:'+ev,JSON.stringify(field));
}catch(e){}}

/* upgrade screen: shown when the pass has ended */
function upgradeHTML(p){
  const want=(()=>{try{return localStorage.getItem(WANT_KEY)}catch(e){return null}})();
  return `<div class="card gate rise gpup" style="text-align:left"><h3>Your guest pass ended</h3>
   <p>${p&&p.ename?esc(p.ename)+'. ':''}${p&&p.exp?'Access ended '+esc(fmt(p.exp))+'. ':''}Your rounds and stats are still saved on this phone. Pick a plan and they're right where you left them.</p>
   <button class="card opt" data-gpwant><span><b>Golf subscription</b><small>The full golf tracking system: scorecard, GPS course data, side games, leaderboards, rounds and stats.</small></span><span class="pr">${want?'<i class="ph-bold ph-check"></i>':'Soon'}<small>${want?'On the list':'Price coming'}</small></span></button>
   <button class="card opt" data-gpjoin><span><b>Club membership</b><small>Golf plus events, the Raiders game map, ticket exchange and the member chat. Chapter plans add an official GHIN handicap.</small></span><span class="pr">$75<small>a year and up</small></span></button>
   <div class="acts"><button class="btn ghost" data-signin><i class="ph-bold ph-sign-in"></i> I'm already a member</button></div></div>`;
}
function showUpgrade(p){openSheet(upgradeHTML(p))}
const _showGate=window.showGate;
window.showGate=function(t){
  _showGate(t);
  const p=P.get();
  if((t==='golf'||t==='courses')&&p&&status(p,Date.now())==='expired')$('#v-gate').innerHTML=upgradeHTML(p);
  if(t==='golf'&&(!p||status(p,Date.now())==='none')){const c=document.querySelector('#v-gate .gate');if(c)c.insertAdjacentHTML('beforeend',`<p class="meta" style="margin:16px 0 0">Playing a club event as a guest? Scan the event QR code, or type its code here.</p><form class="gpform" style="margin-top:14px;display:flex;gap:8px"><input class="field" id="gpCode" placeholder="Guest pass code" autocapitalize="characters" style="flex:1" aria-label="Guest pass code"><button class="btn ghost">Use</button></form>`)}
  if(t==='golf'&&p&&status(p,Date.now())==='early')$('#v-gate').innerHTML=`<div class="card gate rise"><i class="ph-fill ph-calendar-check"></i><h3>Your pass opens ${esc(fmt(p.start))}</h3><p>${esc(p.ename)}. Come back on event day; golf opens on its own.</p></div>`;
};

/* golf tab: time-left bar for guests */
function syncGolf(){
  clubView();
  const v=$('#v-golf');if(!v)return;
  const p=P.get(),st=status(p,Date.now()),guest=!authTok()&&isOpen(st);   /* golf is members only again (Dec 3 2026): guests see their time left */
  v.classList.toggle('gp',guest);
  let bar=v.querySelector('.gpbar');
  if(!guest){if(bar)bar.remove();return}
  if(!bar){bar=document.createElement('div');bar.className='gpbar';v.insertBefore(bar,v.firstChild)}
  bar.innerHTML=`<div><b>Guest pass</b> <span>${st==='event'?'event day, then 72 hours':esc(leftText(p.exp-Date.now()))+' left'}</span></div><button class="btn small ghost" data-gpup>Keep it</button>`;
}
setInterval(syncGolf,60e3);

document.addEventListener('submit',e=>{if(!e.target.classList.contains('gpform'))return;e.preventDefault();
  if(!window.rngcTryPassCode($('#gpCode').value))toast('That code is not a guest pass for a club event.')});
document.addEventListener('click',e=>{
  const q=e.target.closest('[data-gpqr]');if(q){showPassQR(q.dataset.gpqr);return}
  if(e.target.closest('[data-gpcard]')||e.target.closest('[data-gpboard]')){closeSheet();S.golfv=e.target.closest('[data-gpboard]')?'board':'event';setTab('golf');S.golfv='me';return}
  const sh=e.target.closest('[data-gpshare]');if(sh){const text='Guest golf pass for '+(evById((parsePass(sh.dataset.gpshare.split('pass=')[1])||{}).ev)||{name:'the event'}).name+': '+sh.dataset.gpshare;
    if(navigator.share)navigator.share({text}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(sh.dataset.gpshare).then(()=>toast('Link copied')).catch(()=>toast('Your phone blocked the copy. Use Full screen and let them scan it.'));return}
  if(e.target.closest('[data-gpup]')){showUpgrade(Object.assign({},P.get(),{exp:null,ename:null}));const h=$('#sheet h3');if(h)h.textContent='Keep golf after your pass';return}
  if(e.target.closest('[data-gpwant]')){try{localStorage.setItem(WANT_KEY,String(Date.now()))}catch(err){}
    /* the club server gets this list once it has the endpoint; nothing is charged */
    if(!PREVIEW){const gp=P.get()||{};club('/pass/interest',{pass:gp.token||'',ev:gp.ev||''}).catch(()=>{})}
    toast('You\'re on the list. We\'ll tell you the price first.');if($('#sheet').classList.contains('on'))closeSheet();if(gateOn&&S.tab==='golf')setTab('golf');return}
  if(e.target.closest('[data-gpjoin]')){closeSheet();S.joinSent=null;S.hpage='join';setTab('home');return}
});

/* member guest links (David, Nov 13 2026): a member golfing with a non-member sends one link (?guest=CODE, plus &join=LIVE
   when it comes from a live round). Each person who opens it gets 72 hours of golf from that moment: Golf tab only, every
   other tab stays locked. No cap on passes, for the most exposure. */
function openGuestClaim(code,join){
  const goGolf=()=>{setTab('golf');if(join){const fr=$('#golfFrame');if(fr)fr.src='scorecard/?join='+encodeURIComponent(join)+'#/me'}};
  if(authTok()){if(join)goGolf();else toast('You\'re a member, golf is already open.');return}
  const p0=P.get();if(p0&&isOpen(status(p0,Date.now()))){goGolf();return}
  club('/pass/look',{code}).then(r=>{
    openSheet(`<h3 style="margin:0">${esc(r.by)} gave you 72 hours of golf</h3><p class="sub" style="margin:4px 0 10px">Raider Nation Golf Club guest pass. No card, no sign-up.</p>
     <div class="card" style="padding:12px 14px;font-size:14px;color:var(--muted)">The live scorecard${join?' for today\'s round':''}, side games like skins and Nassau, GPS course info, your rounds and stats. Good for 72 hours from now.</div>
     <label class="meta" for="gpName" style="display:block;margin:12px 0 6px">Your name</label><input class="field" id="gpName" maxlength="24" autocomplete="name">
     <div class="acts" style="margin-top:14px"><button class="btn full" id="gpGo" style="width:100%"><i class="ph-bold ph-golf"></i> Start golfing</button></div>
     <p class="meta" style="text-align:center;margin:10px 0 0">Already a member? <button class="linkbtn" data-signin style="margin:0">Sign in</button></p>`);
    $('#gpGo').addEventListener('click',async()=>{const name=$('#gpName').value.trim();if(name.length<2){toast('Add your name for the scorecard');return}
      const b=$('#gpGo');b.disabled=true;
      try{const r2=await club('/pass/claim',{code,name});savePass(r2.pass);closeSheet();syncGolf();toast('Welcome, '+name.split(' ')[0]+'. Golf is open for 72 hours.');goGolf()}
      catch(err){b.disabled=false;toast(err.message)}});
  }).catch(err=>toast(err.message));
}
{const gq=new URLSearchParams(location.search),gc=gq.get('guest'),gj=(gq.get('join')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);
  if(gc){history.replaceState(null,'',location.pathname+location.hash);setTimeout(()=>openGuestClaim(gc,gj),400)}}

/* a typed pass code works from the sign-in "setup code" path too: EVENT-CODE */
window.rngcTryPassCode=t=>{const pp=parsePass(t);if(pp&&evById(pp.ev)){openRedeem(pp);return true}return false};

/* open from the QR link */
const q=new URLSearchParams(location.search).get('pass');
if(q){const pp=parsePass(q);history.replaceState(null,'',location.pathname+location.hash);
  if(pp)setTimeout(()=>openRedeem(pp),300);else toast('That pass link is not complete.')}
/* server mode: a pass must carry the server's signature and still be good, or it is dropped */
if(!PREVIEW){const gp=P.get();if(gp){const drop=()=>{try{localStorage.removeItem(PASS_KEY)}catch(e){}syncGolf();if(S.tab==='golf')setTab('golf')};
  if(!gp.token)drop();else club('/pass/check',{pass:gp.token}).then(r=>{if(!r.ok||r.status==='invalid')drop()}).catch(()=>{})}}
/* the golf Events page asks for the QR from inside the golf screen (David, Nov 14 2026: "where did the QR code go, so Ross can just share that") */
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.data&&e.data.gpqr&&isLeader())showPassQR(String(e.data.gpqr))});
syncGolf();
const _setTab=window.setTab;window.setTab=function(t){
  _setTab(t);syncGolf()};
})();
