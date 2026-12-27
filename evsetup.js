/* Event setup on tiles (David, Nov 26 2026: "re work the entire event set up ... needs to be alot easier", "use the new tile
   menu", "less clicky", "as easy as possible to create, edit, manage and control", "drag and drop players into the teams").
   Spec: docs/superpowers/specs/2026-11-26-event-setup-tiles-design.md. Approved mockup: tile-menus-mockup/event-setup.html.
   One sheet: what's left, event-day box, 4 tiles (Details, Teams, Game, Pay & invite), one pane. Saves as you go.
   The club server checks every rule again (who can edit which event). */
(function(){
'use strict';
const C=()=>window.RNGCCHAPTER,U=()=>window.RNGCUPLOAD;
const call=(p,b)=>C().club(p,b);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=m=>{if(typeof toast==='function')toast(m)};
const evOf=id=>(typeof EVENTS!=='undefined'?EVENTS:[]).find(x=>x.id===id);
const many=(n,w)=>n+' '+w+(n===1?'':'s');
const low=s=>String(s==null?'':s).trim().replace(/\s+/g,' ').toLowerCase();
const mkId=()=>'p'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36);
const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'America/Los_Angeles'});
const TEAM={1:'Singles',2:'Twosomes',3:'Threesomes',4:'Foursomes',5:'5 a team',6:'6 a team'};
const FMT=[['scramble','Scramble'],['bestball','Best ball'],['best2','Best 2'],['shamble','Shamble'],['stroke','Stroke'],['stableford','Stableford']];
const IC={details:'calendar-blank',teams:'users-three',game:'flag-pennant',share:'qr-code'};

/* ---- the course list (same file the Courses tab uses) and a course's pars ---- */
/* Course editor fixes (renames, added courses, hidden doubles, par) come from the same phone copy courseedit.js keeps,
   read fresh on every search so a fix made a minute ago shows up here too (Nov 26: Los Serranos renamed). */
let LIB=null,LIBP=null,RAWLIB=null;const PARS={},TEES={};
const edits=()=>{try{return JSON.parse(localStorage.getItem('rngc-course-edits')||'{}').items||{}}catch(e){return {}}};
const merge=()=>{const E=edits(),out=RAWLIB.filter(c=>!(E[c.id]&&E[c.id].hide)).map(c=>{const e=E[c.id];return e&&e.par?{id:c.id,name:e.name,city:e.city,st:e.state||c.st}:c});
  for(const[id,e]of Object.entries(E))if(e.new&&!e.hide&&e.par)out.push({id,name:e.name,city:e.city,st:e.state});return LIB=out};
const lib=()=>(LIBP=LIBP||fetch('scorecard/courses/index.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{
  const F=j.fields||[],k=n=>F.indexOf(n);RAWLIB=(j.courses||[]).map(c=>({id:c[k('id')],name:c[k('name')],city:c[k('city')],st:c[k('state')]}))}).catch(e=>{LIBP=null;throw e})).then(merge);
const pars=id=>{const e=edits()[id];if(e&&e.par)return Promise.resolve(PARS[id]=e.par.slice());
  return PARS[id]?Promise.resolve(PARS[id]):fetch('scorecard/courses/c/'+encodeURIComponent(id)+'.json').then(r=>r.ok?r.json():null).then(j=>{TEES[id]=((j&&j.app&&j.app.tees)||[]).map(t=>({id:t.id,name:t.name,yds:(t.y||[]).reduce((a,b)=>a+b,0)}));return PARS[id]=(j&&j.app&&j.app.par)||[]}).catch(()=>[])};
const courseName=id=>{const c=LIB&&LIB.find(x=>x.id===id);return c?c.name:''};

/* ---- state for the open sheet ---- */
let ST=null;   /* {id, tile, field:{teams,bench,cfg,start}, cards, here, closed, mv, upl, newev} */
const F=()=>ST.field||(ST.field={teams:[],bench:[],cfg:{}});
const teamsOf=()=>F().teams||(F().teams=[]),benchOf=()=>F().bench||(F().bench=[]);
const np=()=>teamsOf().reduce((a,t)=>a+t.players.length,0);
const nameOf=t=>((ST.cards||{})[t.id]||{}).name||'';

/* ---- saving as you go: one note at the top says Saving / Saved / Didn't save ---- */
const T={};
function note(s,bad){const n=document.getElementById('esSaved');if(n){n.textContent=s;n.classList.toggle('bad',!!bad)}}
/* a refused save says the club server's own reason; "check your signal" is only for no answer at all */
const why=x=>x&&x.status===401?'Your sign-in ran out. Sign in again.':x&&x.status&&x.message?x.message:'Didn\'t save. Check your signal.';
function run(p){note('Saving...');return p.then(j=>{note('✓ Saved');return j},x=>{note(why(x),1);say(why(x));throw x})}
function later(key,fn,ms){clearTimeout(T[key]);note('Saving...');T[key]=setTimeout(()=>{delete T[key];run(fn()).catch(()=>{})},ms==null?700:ms)}
const saveInfo=f=>run(C().saveInfo(ST.id,f)).then(j=>{tilesOnly();return j});
/* teams save one at a time, always the newest version. The answer never replaces the screen's own copy, so typing fast loses nobody */
let SAVING=null,AGAIN=false;
const cleanP=p=>({id:p.id,name:p.name,hcp:p.hcp==null?null:p.hcp});
const saveField=()=>{ST.undo=null;AGAIN=true;if(SAVING)return SAVING;const st=ST;
  return SAVING=run((async()=>{let j=null;while(AGAIN){AGAIN=false;const f=st.field;j=await call('/admin/field',{ev:st.id,teams:(f.teams||[]).map(t=>({id:t.id,start:t.start,players:t.players.map(cleanP)})),bench:(f.bench||[]).map(cleanP)})}return j})())
    .then(j=>{if(ST===st)tilesOnly();return j}).finally(()=>{SAVING=null})};
const saveCfg=()=>run(call('/admin/field',{ev:ST.id,cfg:F().cfg||{}})).then(()=>tilesOnly());

/* ---- the sheet ---- */
function open(id,tile){const e=evOf(id);if(!e)return;
  if(!C().canInfo(e)){say('Club admins and this chapter\'s president change this event.');return}
  ST={id,tile:tile||'details',field:null,cards:{},here:{},closed:null,started:null,live:false,mv:null,upl:null,loaded:false};
  openSheet('<div id="es" class="es"></div>');draw();
  call('/event/board',{ev:id}).then(j=>{if(!ST||ST.id!==id)return;ST.field=j.field||{teams:[],bench:[],cfg:{}};ST.cards=j.cards||{};ST.here=j.here||{};ST.closed=j.closed||null;C().ended(id,j.closed);ST.started=j.started||null;ST.live=!!j.live;ST.loaded=true;goingLoad(id);lastLoad(id);
    if(!tile&&(isDay(e)||!teamsOf().length&&e.course))ST.tile='teams';draw()},()=>{if(ST&&ST.id===id){ST.loaded=true;ST.err=1;draw()}});
  if(e.course)lib().then(()=>tilesOnly()).catch(()=>{})}
const isDay=e=>e&&e.date===today();
function draw(){const box=document.getElementById('es');if(!box||!ST)return;const e=evOf(ST.id);if(!e)return;
  const sh=document.getElementById('sheet'),y=sh?sh.scrollTop:0;
  box.innerHTML=`<div class="es-top"><h3>Event setup</h3><span id="esSaved" class="es-saved" role="status"></span></div>
   <p class="meta es-sub">${esc(e.name)} · ${esc(e.chapter||'')}</p>
   ${dayBox(e)}<nav class="swt es-tiles" id="esTiles" aria-label="Event setup parts">${tiles(e)}</nav>
   <section class="es-pane" id="esPane">${ST.loaded?PANE[ST.tile](e):'<p class="meta" style="padding:14px">Getting the event...</p>'}</section>`;
  if(sh)sh.scrollTop=y}
function tilesOnly(){const e=ST&&evOf(ST.id),t=document.getElementById('esTiles');if(!e||!t)return;t.innerHTML=tiles(e);const s=document.querySelector('#es .es-sub');if(s)s.textContent=e.name+' · '+(e.chapter||'')}
function tiles(e){const n=teamsOf().length,c=e.course;
  const st={details:e.course||!e.date?[e.date?new Date(e.date+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}):'No date',!e.date]:['No course',1],
    teams:ST.loaded?(n?[many(np(),'player')]:['No teams',1]):['...'],
    game:c?[(FMT.find(f=>f[0]===(F().cfg||{}).format)||['','Scramble'])[1]]:['No course',1],
    share:e.zelle||e.url?[e.flyer?'Ready':'No flyer']:['No pay link',1]};
  const L={details:'Details',teams:'Teams',game:'Game',share:'Share'};
  return Object.keys(L).map(k=>`<button type="button" class="swt-tile" data-est="${k}" aria-pressed="${k===ST.tile}"><i class="ph-bold ph-${IC[k]}" aria-hidden="true"></i><span class="swt-n">${L[k]}</span><span class="swt-s${st[k][1]?' warn':''}">${esc(st[k][0])}</span></button>`).join('')}
/* Set up GPS: the guided walk that tags the tee and the flag on each hole (scorecard/coursetags.js), once that's in the app */
const gps=e=>{try{return window.RNGCTAGS&&RNGCTAGS.setup?RNGCTAGS.setup(e,(F().cfg||{}).tee||''):''}catch(x){return ''}};
function dayBox(e){if(!ST.loaded||!isDay(e))return '';const cards=ST.cards||{},scoring=teamsOf().filter(t=>{const c=cards[t.id];return c&&c.scores&&Object.keys(c.scores).length}).length;
  const inn=Object.values(ST.here||{}).reduce((a,t)=>a+Object.keys(t).length,0),closed=!!ST.closed;
  const on=!closed&&(ST.started||ST.live),hm=ms=>new Date(ms).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
  return `<div class="es-day"><div class="es-dayrow"><b class="${closed?'':'live'}">${closed?'Final':on?'● Live'+(ST.started?' since '+hm(ST.started):''):'Today'}</b><span class="meta">${esc(F().start||'')}</span></div>
   ${closed||on?`<p class="meta" style="margin:4px 0 0">${scoring} of ${many(teamsOf().length,'group')} scoring · ${many(inn,'player')} checked in</p>
   <div class="two" style="margin-top:10px">${hasCard(ST.id)?`<a class="btn ghost sq" href="${esc(scLink(ST.id,'board'))}">Leaderboard</a>`:''}
    <button type="button" class="btn ghost sq" data-esend>${closed?'Reopen the event':'End the event'}</button></div>${closed&&canRand()?`<a class="btn full sq" href="${esc(scLink(ST.id,'board/teams'))}" style="width:100%;margin-top:10px"><i class="ph-bold ph-shuffle" aria-hidden="true"></i> ${F().draw?'See the two-man teams':'Randomize two-man teams'}</a>`:''}`
   :`<button type="button" class="btn full sq" data-esgo style="width:100%;margin-top:8px"><i class="ph-bold ph-play" aria-hidden="true"></i> Start the event</button><div id="esGoQ"></div>`}${closed?'':gps(e)}
   <div id="esEndQ"></div></div>`}
/* two-man teams after the round (scorecard/drawteams.js): needs a score for each player, so not a scramble */
const canRand=()=>hasCard(ST.id)&&((F().cfg||{}).format||'scramble')!=='scramble';
const hasCard=id=>typeof SCORECARD_EVENTS!=='undefined'&&SCORECARD_EVENTS.includes(id);
const scLink=(id,h)=>'scorecard/'+(id&&id!=='nov14'?'?ev='+encodeURIComponent(id):'')+'#/'+h;

/* ---- panes ---- */
const PANE={
 details(e){const n=ST.newev;return `<div class="es-pb">${detailFields(e||{},n)}</div>
   ${n?'':`<div class="es-pf"><button type="button" class="linkbtn" data-escancel>${e.status==='cancelled'?'Un-cancel the event':'Cancel the event'}</button></div><div id="esCanQ" class="es-pb" hidden></div>`}`},
 teams(){const t=teamsOf(),b=benchOf();
  if(ST.upl)return uploadPreview();
  const all1=t.every(g=>g.start===1),going=Object.values(ST.cards||{}).some(c=>c&&c.scores&&Object.keys(c.scores).length);
  return `<div class="es-pb es-tm"><div class="es-sum"><b id="esCount">${countLine()}</b>${canDraw()?'':'<button type="button" class="es-sm" data-espaste>Paste a list</button>'}</div>
   ${canDraw()?`<div class="es-g2 es-two"><button type="button" class="es-sm" data-esdraw>Draw teams</button><button type="button" class="es-sm" data-espaste>Paste a list</button></div><div id="esDrawQ" class="es-dq" hidden></div>`:''}
   <div id="esPasteBox" hidden>${dropZone()}</div>
   ${t.length?'':'<p class="meta" id="esTip" style="margin:6px 0 0">Type a name, tap return, type the next one.</p>'}
   ${t.length>1&&!going?`<div class="es-g2" role="group" aria-label="Where the groups start"><button type="button" class="es-sm" data-eswhere="one" aria-pressed="${all1}">All start on hole 1</button><button type="button" class="es-sm" data-eswhere="shotgun" aria-pressed="${!all1}">Shotgun start</button></div>`:''}
   ${t.length>1&&all1&&!ST.closed?(clock(F().start)==null?'<button type="button" class="linkbtn es-tt" data-est="details">Add the first tee time to get a time for each group</button>':`<label class="es-tt">Tee times <select data-esgap aria-label="Minutes between groups"><option value="0">Off</option>${[7,8,9,10,12,15].map(n=>`<option value="${n}" ${n===gapOf()?'selected':''}>${n} min apart</option>`).join('')}</select></label>`):''}
   ${ST.undo?`<div class="es-moving"><span><b>${esc(ST.undo.n)}</b> ${esc(ST.undo.to)}</span><button type="button" class="es-sm" data-esundo>Undo</button></div>`:''}
   ${b.length?`<section class="es-gp" data-drop="bench"><div class="es-gh"><b>Not on a team</b></div>${b.map((p,j)=>rowHTML('b',j,p)).join('')}</section>`:''}
   <div id="esLast">${lastHTML()}</div>
   <div id="esGo">${goingHTML()}</div>
   <div id="esGroups">${t.map((g,i)=>grpHTML(g,i)).join('')}${openSpot()?'':grpHTML(null,t.length)}</div></div>
   ${t.length?`<div class="es-pf">${openSpot()?'<button type="button" class="linkbtn" data-esaddg>Add a group</button>':''}<button type="button" class="linkbtn danger" data-esclear>Clear all</button></div><div id="esClearQ" class="es-pb" hidden></div>`:''}`},
 game(e){if(!e.course)return `<div class="es-pb"><p class="meta">Pick the course in Details first. It's saved with the event for the live scorecard.</p><button type="button" class="btn full sq" data-est="details" style="width:100%;margin-top:10px">Pick the course</button></div>`;
  const c=F().cfg||{},pr=PARS[e.course]||[],ctp=ctpOf(e),ld=c.ld||0;
  if(!PARS[e.course])pars(e.course).then(()=>{if(ST&&ST.tile==='game')draw()});
  const holes=(k,on)=>`<div class="es-holes">${Array.from({length:18},(_,h)=>`<button type="button" class="es-h${pr[h]===3?' par3':''}" data-es${k}="${h+1}" aria-pressed="${on(h+1)}">${h+1}</button>`).join('')}</div>`;
  return `<div class="es-pb"><p class="meta" style="margin:0">${esc(courseName(e.course)||e.where||'Course picked')}</p>
   <div class="es-lbl">Format</div><div class="es-g3">${FMT.map(([k,l])=>`<button type="button" class="es-sm" data-esfmt="${k}" aria-pressed="${(c.format||'scramble')===k}">${l}</button>`).join('')}</div>
   ${TEES[e.course]&&TEES[e.course].length?`<label for="esTee">Tees</label><select class="field" id="esTee" data-estee>${TEES[e.course].map(t=>`<option value="${esc(t.id)}" ${t.id===teeOf(e)?'selected':''}>${esc(t.name)}${t.yds?' · '+t.yds.toLocaleString()+' yds':''}</option>`).join('')}</select>`:''}
   <div class="es-lbl">Handicaps</div><div class="es-g2"><button type="button" class="es-sm" data-eshon="0" aria-pressed="${!c.hcp}">Off</button><button type="button" class="es-sm" data-eshon="1" aria-pressed="${!!c.hcp}">On, net scores</button></div>
   ${c.hcp&&noHcp()?`<p class="meta es-warn">${many(noHcp(),'player')} ${noHcp()===1?'has':'have'} no handicap yet and ${noHcp()===1?'plays':'play'} at 0. Add ${noHcp()===1?'it':'them'} on Teams.</p>`:''}
   <div class="es-lbl">Closest to pin${pr.length?' · dots are par 3s':''}</div>${holes('ctp',h=>ctp.includes(h))}
   <div class="es-lbl">Long drive</div>${holes('ld',h=>ld===h)}
   <div class="es-lbl">Skins</div><div class="es-g3">${['off','gross','net'].map(k=>`<button type="button" class="es-sm" data-essk="${k}" aria-pressed="${(c.skins||'off')===k}">${k==='off'?'Off':k[0].toUpperCase()+k.slice(1)}</button>`).join('')}</div>
   ${hasCard(ST.id)?'':'<p class="meta" style="margin-top:12px">The live scorecard for this course is the next piece we build. Your game is saved for it.</p>'}${gps(e)}</div>`},
 share(e){const pic=(k,label,src)=>`<div><label class="es-pic${src?' on':''}" for="es${k}In">${src?`<img src="${esc(src)}" alt="${label}">`:`<span>Tap to add the ${label==='Flyer'?'flyer':label}</span>`}</label>
     <input type="file" id="es${k}In" accept="image/*" hidden data-espic="${k==='Fly'?'flyer':'zelle'}">${src?`<button type="button" class="linkbtn" data-espicx="${k==='Fly'?'flyer':'zelle'}">Remove</button>`:''}</div>`;
  return `<div class="es-pb"><button type="button" class="btn full sq" data-evshare="${esc(ST.id)}" style="width:100%;margin:0"><i class="ph-bold ph-share-network"></i> Share the event</button>
   <button type="button" class="btn ghost full sq" data-esinv style="width:100%;margin:8px 0 14px"><i class="ph-bold ph-paper-plane-tilt"></i> Message the club</button>
   <div class="es-pics">${pic('Fly','Flyer',e.flyer)}${pic('Zel','Zelle QR',e.zelle)}</div><p class="meta" id="esPicMsg" role="status"></p>
   <label for="esZn">Zelle note, optional</label><input class="field" id="esZn" data-esinfo="zelle_note" maxlength="200" value="${esc(e.zelNote||'')}" placeholder="Put your name in the memo">
   <label for="esU">Sign-up and pay link, optional</label><input class="field" id="esU" data-esinfo="url" type="url" maxlength="300" value="${esc(e.url&&/^(https:|\/)/.test(e.url)?e.url:'')}" placeholder="https://... from the club store">
</div>
   ${typeof isPast==='function'&&!isPast(e.date)?`<div class="es-pf"><button type="button" class="linkbtn" data-gpqr="${esc(ST.id)}">Guest pass QR</button></div>`:''}`}};
const teeOf=e=>{const T=TEES[e.course]||[],k=(F().cfg||{}).tee;if(T.some(t=>t.id===k))return k;
  const men=T.filter(t=>!/ · W$/.test(t.name));return ((men.length?men[Math.ceil((men.length-1)/2)]:T[0])||{}).id};   /* nothing saved yet: the same middle tee the scorecard uses */
const ctpOf=e=>(F().cfg||{}).ctp||(PARS[e.course]||[]).map((p,i)=>p===3?i+1:0).filter(Boolean);   /* and every par 3, as on the scorecard */
const noHcp=()=>teamsOf().reduce((a,t)=>a+t.players.filter(p=>p.hcp==null).length,0);
const ALLOW={scramble:100,bestball:85,best2:85,shamble:85,stroke:95,stableford:95};   /* the same shares the golf pages use */

/* ---- the teams list: one row a player, name and handicap, like a paper sheet ---- */
const size=()=>{const e=evOf(ST.id);return e&&+e.team>=2?Math.min(6,+e.team):4};
const openSpot=()=>teamsOf().some(g=>g.players.length<size());
const countLine=()=>teamsOf().length?many(teamsOf().length,'group')+' · '+many(np(),'player'):'Add the players';
/* Draw teams, a blind draw: everyone on the list, mixed into even groups. The groups keep their holes. Gone once a group has a score */
const pool=()=>teamsOf().flatMap(g=>g.players).concat(benchOf());
const scored=()=>Object.values(ST.cards||{}).some(c=>c&&c.scores&&Object.keys(c.scores).length);
const canDraw=()=>!ST.closed&&!scored()&&pool().length>size();
const mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]/4294967296*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function drawTeams(even){const was={teams:JSON.stringify(teamsOf()),bench:JSON.stringify(benchOf())},all=mix(pool().slice()),G=Math.ceil(all.length/size());
  if(even)all.sort((a,b)=>(a.hcp==null?99:a.hcp)-(b.hcp==null?99:b.hcp));   /* best player of each group first, then back the other way, so the groups come out close */
  const t=teamsOf();t.forEach(g=>{g.players=[]});while(t.length>G)t.pop();while(t.length<G)if(!makeGroup(nextStart()))return;
  all.forEach((p,i)=>{const r=Math.floor(i/G),k=i%G;t[even&&r%2?G-1-k:k].players.push(p)});F().bench=[];ST.mv=null;
  const saved=saveField();ST.undo=Object.assign(was,{n:'Teams drawn',to:''});draw();saved.catch(()=>{})}
/* handicaps: 12, 8.4, or +2 for a plus player (kept as -2) */
const readH=v=>{const s=String(v==null?'':v).trim().replace(',','.');if(!/^[+-]?\d{1,2}(\.\d)?$/.test(s))return null;const n=s[0]==='+'?-parseFloat(s.slice(1)):parseFloat(s);return n>=-10&&n<=54?n||0:null};
const showH=h=>h==null?'':h<0?'+'+(-h):String(h);
const HKEY='rngc-hcp-seen',seen=()=>{try{return JSON.parse(localStorage.getItem(HKEY))||{}}catch(e){return {}}};
const seeH=(n,h)=>{if(h==null)return;try{const o=seen();delete o[low(n)];o[low(n)]=h;const k=Object.keys(o);if(k.length>300)delete o[k[0]];localStorage.setItem(HKEY,JSON.stringify(o))}catch(e){}};
function rowHTML(g,j,p){const on=ST.mv&&ST.mv.g===g&&ST.mv.j===j;
  return `<div class="es-r${on?' sel':''}" data-row="${g}:${j}"><button type="button" class="es-n" style="touch-action:manipulation" data-esp="${g}:${j}" aria-expanded="${!!on}" aria-label="Move or remove ${esc(p.name)}">⋮</button>
   <input class="es-nm" data-esrn="${g}:${j}" maxlength="40" value="${esc(p.name)}" autocomplete="off" enterkeyhint="done" aria-label="Player name"><input class="es-hc" data-eshc="${g}:${j}" inputmode="decimal" maxlength="5" value="${esc(showH(p.hcp))}" placeholder="Hcp" enterkeyhint="done" autocomplete="off" aria-label="Handicap for ${esc(p.name)}"></div>${on?actHTML(g,j):''}`}
function actHTML(g,j){const t=teamsOf();return `<div class="es-act">${t.length>1||g==='b'?`<span>Move to</span>${t.map((x,i)=>i===g?'':`<button type="button" class="es-sm" data-esto="${i}" ${x.players.length>=6?'disabled':''} aria-label="Group ${esc(x.id.slice(1))}">${esc(x.id.slice(1))}</button>`).join('')}`:''}${g==='b'?'':'<button type="button" class="es-sm" data-esto="bench">Off the team</button>'}<button type="button" class="es-sm danger" data-esdel>Remove</button></div>`}
const addHTML=i=>`<div class="es-r new"><span class="es-n" aria-hidden="true">+</span><input class="es-nm" data-esnm="${i}" maxlength="48" placeholder="Player name" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="next" aria-label="Add a player"><input class="es-hc" data-esnh="${i}" inputmode="decimal" maxlength="5" placeholder="Hcp" enterkeyhint="next" autocomplete="off" aria-label="Their handicap, optional"></div>`;
function grpHTML(g,i){const v=!g,start=v?nextStart():g.start,ps=v?[]:g.players;
  return `<section class="es-gp" data-drop="${v?'':i}" data-gi="${i}"><div class="es-gh">${v?`<b>${teamsOf().length?'Next group':'First group'}</b>`:headB(g,i)}${v?'':`<input class="es-tname" data-estn="${i}" maxlength="24" value="${esc(nameOf(g))}" placeholder="Team name" aria-label="Team name, optional">`}
    <label class="es-hl">Hole <select class="es-hole" data-eshole="${i}" aria-label="Starting hole">${Array.from({length:18},(_,h)=>`<option ${h+1===start?'selected':''}>${h+1}</option>`).join('')}</select></label></div>
   ${ps.map((p,j)=>rowHTML(i,j,p)).join('')}${ps.length<size()?addHTML(i):ps.length<6?`<button type="button" class="linkbtn es-xtra" data-esmore="${i}">Add one more</button>`:''}
   ${!v&&!ps.length?`<button type="button" class="linkbtn es-xtra danger" data-esrm="${i}">Remove this group</button>`:''}</section>`}
/* each group's tee time: the first tee plus so many minutes a group, when they all go off one hole */
const clock=s=>{const m=/(\d{1,2})(?::(\d\d))?\s*([ap])\.?m/i.exec(String(s||''));if(!m||+m[1]<1||+m[1]>12||+(m[2]||0)>59)return null;return (+m[1]%12+(m[3].toLowerCase()==='p'?12:0))*60+ +(m[2]||0)};
const gapOf=()=>+((F().cfg||{}).gap||0);
const teeTime=i=>{const c=clock(F().start),t=teamsOf(),n=gapOf();if(c==null||!n||t.some(g=>g.start!==t[0].start))return '';const m=(c+i*n)%1440;return (Math.floor(m/60)%12||12)+':'+String(m%60).padStart(2,'0')+(m<720?' AM':' PM')};
const headB=(g,i)=>{const w=teeTime(i);return `<b>${w||'Group '+esc(g.id.slice(1))}${w?`<small>Group ${esc(g.id.slice(1))}</small>`:''}</b>`};
/* where the next group starts: off hole 1 with the rest, or the next open hole on a shotgun */
function nextStart(){if(ST.vh)return ST.vh;const t=teamsOf(),shot=t.length>1?!t.every(g=>g.start===t[0].start):/shotgun/i.test(F().start||'');
  if(!shot)return t.length?t[0].start:1;let h=1;while(h<18&&t.some(g=>g.start===h))h++;return h}
function makeGroup(h){const t=teamsOf(),used=new Set(t.map(g=>g.id));if(t.length>=40){say('40 groups is the most.');return null}
  for(const L of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')if(!used.has('g'+h+L)){const g={id:'g'+h+L,start:h,players:[]};t.push(g);ST.vh=0;return g}say('Pick another starting hole.');return null}
/* a name was typed: it becomes a row right where it is, and the next spot opens. Nothing on screen is rebuilt, so the keyboard stays up */
function commit(inp,next){const row=inp.closest('.es-r'),sec=inp.closest('.es-gp'),i=+inp.dataset.esnm,hb=row.querySelector('[data-esnh]');
  let name=inp.value.replace(/[<>"`\\]/g,'').replace(/\s+/g,' ').trim(),h=readH(hb.value);const m=/^(.*[a-z.])[\s,]+\(?([+-]?\d{1,2}(?:\.\d)?)\)?$/i.exec(name);
  if(m&&readH(m[2])!=null){name=m[1].replace(/,$/,'').trim();if(h==null)h=readH(m[2])}   /* "Mike Jones 12" */
  name=name.slice(0,40);if(!name)return null;if(h==null)h=knownH(name);
  if(teamsOf().concat({players:benchOf()}).some(g=>g.players.some(p=>low(p.name)===low(name))))say(name+' is in twice now.');
  let g=teamsOf()[i];const fresh=!g;if(fresh){g=makeGroup(+(sec.querySelector('.es-hole')||{}).value||1);if(!g)return null}
  const p={id:mkId(),name,hcp:h};g.players.push(p);seeH(name,h);const j=g.players.length-1;hint(null);
  row.outerHTML=rowHTML(i,j,p);
  if(fresh){sec.dataset.drop=i;sec.querySelector('.es-gh b').outerHTML=`${headB(g,i)}<input class="es-tname" data-estn="${i}" maxlength="24" value="" placeholder="Team name" aria-label="Team name, optional">`}
  if(g.players.length<size())sec.insertAdjacentHTML('beforeend',addHTML(i));
  else if(!openSpot()&&!document.querySelector(`#esGroups [data-gi="${teamsOf().length}"]`))document.getElementById('esGroups').insertAdjacentHTML('beforeend',grpHTML(null,teamsOf().length));
  const tip=document.getElementById('esTip');if(tip)tip.remove();const c=document.getElementById('esCount');if(c)c.textContent=countLine();goingDraw();
  saveField().catch(()=>{});
  if(next){const n=sec.querySelector('[data-esnm]')||document.querySelector('#esGroups [data-esnm]');if(n){n.focus();const r=n.getBoundingClientRect();if(r.bottom>innerHeight*.5)n.closest('.es-gp').scrollIntoView({block:'center'})}}
  return p}
/* handicaps from each player's last event (club server, going.py): one tap fills the empty boxes, and a typed name brings its own */
const lastLoad=id=>call('/admin/event-last-hcps',{ev:id}).then(j=>{if(!ST||ST.id!==id)return;ST.last=j.hcps||{};lastDraw()},()=>{});
const knownH=n=>{const a=seen()[low(n)],b=(ST.last||{})[low(n)];return a!=null?a:b!=null?b:null};
const lastFor=()=>pool().filter(p=>p.hcp==null&&knownH(p.name)!=null);
const lastHTML=()=>{const n=lastFor().length;return n&&!ST.closed?`<button type="button" class="es-sm" data-eslast>Fill in ${many(n,'handicap')} from their last event</button>`:''};
const lastDraw=()=>{const z=document.getElementById('esLast');if(z)z.innerHTML=lastHTML()};
/* who tapped Interested on this event (club server, going.py): a tap puts them in the next open spot, so nobody types those names */
const goingLoad=id=>call('/admin/event-going',{ev:id}).then(j=>{if(!ST||ST.id!==id)return;ST.going=(j.items||[]).map(x=>String(x.name||'').replace(/[<>"`\\]/g,'').trim().slice(0,40)).filter(Boolean);goingDraw()},()=>{});
const goingLeft=()=>{const inn=new Set(teamsOf().flatMap(g=>g.players).concat(benchOf()).map(p=>low(p.name))),seenN=new Set();return (ST.going||[]).filter(n=>!inn.has(low(n))&&!seenN.has(low(n))&&seenN.add(low(n)))};
function goingHTML(){const L=goingLeft();if(!L.length||ST.closed)return '';const show=ST.goAll?L:L.slice(0,8);
  return `<section class="es-gp es-go"><div class="es-gh"><b>Interested · ${L.length}</b>${L.length>1?'<button type="button" class="es-sm" data-esintall>Add all</button>':''}</div><div class="es-g2">${show.map(n=>`<button type="button" class="es-sm" data-esint="${esc(n)}" aria-label="Add ${esc(n)} to a team"><i aria-hidden="true">+</i><span>${esc(n)}</span></button>`).join('')}</div>${L.length>show.length?`<button type="button" class="linkbtn es-xtra" data-esintmore>Show ${L.length-show.length} more</button>`:''}</section>`}
const goingDraw=()=>{const g=document.getElementById('esGo');if(g)g.innerHTML=goingHTML()};
function goingAdd(L){const was={teams:JSON.stringify(teamsOf()),bench:JSON.stringify(benchOf())};let n=0;
  for(const name of L){const g=teamsOf().find(x=>x.players.length<size())||makeGroup(nextStart());if(!g)break;g.players.push({id:mkId(),name,hcp:knownH(name)});n++}
  if(!n)return;const saved=saveField();ST.undo=Object.assign(was,{n:n>1?many(n,'player'):L[0],to:n>1?'are in':'is in'});draw();saved.catch(()=>{})}
/* club members come up as you type, so a tap fills the name in */
function hint(inp){document.querySelectorAll('#es .es-hint').forEach(x=>x.remove());if(!inp)return;const v=low(inp.value);if(v.length<2)return;
  const D=typeof DIR!=='undefined'?DIR:null;if(D&&!D.items&&!ST.dir){ST.dir=1;if(typeof loadDir==='function')loadDir().then(()=>{if(document.activeElement===inp)hint(inp)})}
  const inn=new Set(teamsOf().flatMap(g=>g.players).concat(benchOf()).map(p=>low(p.name))),L=((D&&D.items)||[]).map(m=>m.name||'').filter(n=>n&&!inn.has(low(n))&&low(n)!==v&&low(n).split(' ').some((w,k,a)=>a.slice(k).join(' ').startsWith(v))).slice(0,3);
  if(L.length)inp.closest('.es-r').insertAdjacentHTML('afterend',`<div class="es-hint">${L.map(n=>`<button type="button" data-espick="${esc(n)}">${esc(n)}</button>`).join('')}</div>`)}
function detailFields(e,n){const sel=(k,v)=>+e.team===v;
  const chs=n?(C().mine?C().mine():[]).filter(c=>c!=='Club'):[];
  return `${n&&chs.length>1?`<div class="es-lbl" style="margin-top:0">Chapter</div><div class="es-g3">${chs.map(c=>`<button type="button" class="es-sm" data-esch="${c}" aria-pressed="${ST.newev.chapter===c}">${c}</button>`).join('')}</div>`:''}
   <label for="esN">Event name</label><input class="field" id="esN" data-esinfo="name" required minlength="3" maxlength="70" value="${esc(e.name||'')}" placeholder="RNGC vs ...">
   <div class="two"><div><label for="esD">Date</label><input class="field" id="esD" data-esinfo="date" type="date" value="${esc(e.date||'')}"></div>
    <div><label for="esS">First tee</label><input class="field" id="esS" data-esstart maxlength="40" value="${esc(n?(n.start||''):(F().start||''))}" placeholder="8:00 am"></div></div>
   <label for="esW">Course</label><div class="es-course"><input class="field" id="esW" autocomplete="off" maxlength="90" value="${esc(e.where||'')}" placeholder="Start typing: Los Serranos"><div id="esSug"></div></div>
   <p class="meta${e.course?' es-ok':''}" id="esWhy">${e.course?'✓ '+esc(courseName(e.course)||'On our course list'):'Pick it from the list so the scorecard knows the holes.'}</p>
   ${n?`<button type="button" class="btn full sq" data-esmake style="width:100%;margin-top:6px"><i class="ph-bold ph-plus"></i> Make the event</button><p class="meta" id="esMakeErr" role="alert" style="color:#ffb3b5"></p>`:''}
   <details class="es-more"><summary>Price, team size, rules</summary>
   <div class="two"><div><label for="esP">Price</label><input class="field" id="esP" data-esinfo="price" maxlength="30" value="${esc(e.price||'')}" placeholder="$175 per player"></div>
    <div><label for="esCap">Players max</label><input class="field" id="esCap" data-esinfo="cap" type="number" inputmode="numeric" min="0" max="500" value="${e.cap||''}" placeholder="No limit"></div></div>
   <div class="es-lbl">Team size</div><div class="es-g6">${[1,2,3,4,5,6].map(v=>`<button type="button" class="es-sm" data-essize="${v}" aria-pressed="${sel('team',v)}" aria-label="${TEAM[v]}">${v}</button>`).join('')}</div>
   <label for="esNo">Details</label><textarea class="field" id="esNo" data-esinfo="note" maxlength="600" rows="3" placeholder="Check-in time, what's included">${esc(e.note||'')}</textarea>
   <label for="esR">Rules</label><textarea class="field" id="esR" data-esinfo="rules" maxlength="1500" rows="3" placeholder="Mulligans, gimmes, carts, dress code">${esc(e.rules||'')}</textarea></details>`}

/* ---- teams from a sheet: drop zone, preview, replace ---- */
function dropZone(){return `<div class="es-drop" data-esdropzone><textarea class="field" id="esUpT" rows="5" aria-label="Paste teams and players" placeholder="Group 1: John Smith 12, Mike Jones 8&#10;Group 2: Al Ruiz, Bo Kim&#10;A text or rows from Excel work too"></textarea>
   <div class="es-g2"><button type="button" class="btn sq" data-esread>Read the list</button><label class="btn ghost sq" for="esUpF" style="cursor:pointer">Pick a file</label></div>
  <input type="file" id="esUpF" accept=".xlsx,.xls,.xlsm,.ods,.csv,.txt,.tsv,text/csv,text/plain" hidden>
  <p class="meta" id="esUpMsg" role="status"></p></div>`}
function newTeamsBox(){const u=ST.upl;if(!u)return dropZone();const t=U().place(u.groups,u.mode),w=U().check(t);
  return `<p class="meta es-ok">${many(t.length,'group')} · ${many(t.reduce((a,x)=>a+x.players.length,0),'player')} from ${esc(u.from)}. They save with the event.</p>
   ${w.length?`<p style="color:#ffb3b5">${w.map(esc).join('<br>')}</p>`:''}<button type="button" class="linkbtn" data-esupx>Clear</button>`}
function uploadPreview(){const u=ST.upl,t=U().place(u.groups,u.mode),w=U().check(t),anyHole=u.groups.some(g=>g.hole>=1&&g.hole<=18),had=teamsOf().length;
  return `<div class="es-pb"><div class="es-sum"><b>${many(t.length,'group')} · ${many(t.reduce((a,x)=>a+x.players.length,0),'player')}</b></div>
   ${anyHole?'':`<div class="es-lbl">No starting holes in it. Where do they start?</div><div class="two"><button type="button" class="es-sm" data-esmode="shotgun" aria-pressed="${u.mode==='shotgun'}">Shotgun: 1, 2, 3...</button><button type="button" class="es-sm" data-esmode="one" aria-pressed="${u.mode==='one'}">All on hole 1</button></div>`}
   ${w.length?`<p style="color:#ffb3b5">${w.map(esc).join('<br>')}<br>Fix the sheet and upload it again.</p>`:''}
   ${t.map(g=>`<div class="es-grp"><b class="es-hn">${g.start}${esc(g.id.slice(-1))}</b><div style="min-width:0">${g.name?`<b>${esc(g.name)}</b>`:''}<div class="meta">${g.players.map(n=>esc(n)+((u.hc||{})[low(n)]!=null?' ('+showH(u.hc[low(n)])+')':'')).join(', ')}</div></div></div>`).join('')}
   <button type="button" class="btn full sq" data-esupsave ${w.length?'disabled':''} style="width:100%;margin-top:12px">${had?'Replace all teams':'Save the teams'}</button>
   <button type="button" class="btn ghost full sq" data-esupx style="width:100%;margin-top:8px">Cancel</button></div>`}
function readRows(rows,from){let g=U().read(rows);const m=document.getElementById('esUpMsg');
  if(!g.length){if(m)m.textContent='No player names found in '+from+'. Check it has a column of names, or paste them.';return}
  /* one long list of names with no groups in it: fill the groups in order */
  if(g.length===1&&!g[0].num&&!g[0].hole&&g[0].players.length>size()){const P=g[0].players,n=ST.newev?4:size();g=[];for(let i=0;i<P.length;i+=n)g.push({hole:0,letter:'',num:0,name:'',players:P.slice(i,i+n)})}
  ST.upl={groups:g,from,hc:U().hcps?U().hcps():{},mode:g.some(x=>x.hole>=1&&x.hole<=18)?'file':/shotgun/i.test(F().start||'')?'shotgun':'one'};
  if(ST.newev){const b=document.getElementById('esNewTeams');if(b)b.innerHTML=newTeamsBox()}else draw()}
/* teams from the sheet replace the groups; a name already in the event keeps its player id, so check-ins stay */
function placed(){const u=ST.upl,t=U().place(u.groups,u.mode),byName={};
  const was={};teamsOf().concat({players:benchOf()}).forEach(g=>g.players.forEach(p=>{byName[low(p.name)]=byName[low(p.name)]||p.id;if(p.hcp!=null)was[low(p.name)]=p.hcp}));const hc=n=>{const k=low(n),v=(u.hc||{})[k];const h=v!=null?v:was[k]!=null?was[k]:seen()[k];if(h!=null)seeH(n,h);return h==null?null:h};
  const used=new Set(),teams=t.map(g=>({id:g.id,start:g.start,name:g.name,players:g.players.map(n=>{let id=byName[low(n)];if(!id||used.has(id))id=mkId();while(used.has(id))id=mkId();used.add(id);return {id,name:n,hcp:hc(n)}})}));
  return {teams,bench:benchOf().filter(p=>!used.has(p.id))}}
async function saveTeamsFrom(ev,pl){const j=await call('/admin/field',{ev,teams:pl.teams.map(t=>({id:t.id,start:t.start,players:t.players.map(cleanP)})),bench:pl.bench.map(cleanP)});
  const named=pl.teams.filter(t=>t.name);let left=0;
  for(const t of named){try{const r=await call('/event/name',{ev,team:t.id,name:t.name});if(ST&&ST.id===ev)(ST.cards[t.id]||(ST.cards[t.id]={})).name=r.name}catch(e){left++}}
  return {field:j.field,left}}

/* ---- moving players: drag, or tap then tap a group ---- */
function take(src,j){return src==='b'?benchOf().splice(j,1)[0]:teamsOf()[src].players.splice(j,1)[0]}
function move(src,j,dst){if(String(src)===String(dst)||(src==='b'&&dst==='bench'))return;
  if(dst!=='bench'&&teamsOf()[+dst].players.length>=6){say('That group is full: 6 players at most.');return}
  const was={teams:JSON.stringify(teamsOf()),bench:JSON.stringify(benchOf())};
  const p=take(src,j);if(dst==='bench')benchOf().push(p);else teamsOf()[+dst].players.push(p);ST.mv=null;
  const u=Object.assign(was,{n:p.name,to:dst==='bench'?'is off the team':'moved to group '+teamsOf()[+dst].id.slice(1)});
  const saved=saveField();ST.undo=u;draw();saved.catch(()=>{})}
/* A mouse drags right away. A finger has to hold a name for a third of a second first, so a swipe that starts on a name
   scrolls the list and moves nobody. Every move leaves an Undo line. */
let drag=null,justDragged=false;
function lift(){if(!drag||drag.on)return;clearTimeout(drag.t);drag.on=true;if(ST)ST.mv=null;drag.el.classList.add('dragging');
  const g=document.createElement('div');g.className='es-ghost';g.textContent=((drag.src==='b'?benchOf():(teamsOf()[drag.src]||{players:[]}).players)[drag.j]||{}).name||'';g.style.left=drag.x+'px';g.style.top=drag.y+'px';document.body.appendChild(g);drag.ghost=g}
document.addEventListener('pointerdown',e=>{const c=e.target.closest&&e.target.closest('#es [data-esp]');if(!c||e.button>0)return;if(drag){clearTimeout(drag.t);if(drag.ghost)drag.ghost.remove()}const [a,j]=c.dataset.esp.split(':');
  drag={src:a==='b'?'b':+a,j:+j,el:c,x:e.clientX,y:e.clientY,on:false,ghost:null,over:null,id:e.pointerId,t:e.pointerType==='mouse'?0:setTimeout(lift,330)}});
document.addEventListener('touchmove',e=>{if(drag&&drag.on&&e.cancelable)e.preventDefault()},{passive:false});
document.addEventListener('contextmenu',e=>{if(drag&&drag.t)e.preventDefault()});
document.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;
  if(!drag.on){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<(drag.t?10:6))return;if(drag.t){clearTimeout(drag.t);drag=null;return}lift()}
  e.preventDefault();drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
  const t=document.elementFromPoint(e.clientX,e.clientY),d=t&&t.closest('#es [data-drop]');
  if(drag.over&&drag.over!==d)drag.over.classList.remove('over');if(d){d.classList.add('over');drag.over=d}else drag.over=null;
  const sh=document.getElementById('sheet'),r=sh&&sh.getBoundingClientRect();if(r){if(e.clientY<r.top+60)sh.scrollTop-=14;else if(e.clientY>r.bottom-60)sh.scrollTop+=14}},{passive:false});
document.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;clearTimeout(d.t);if(!d.on)return;justDragged=true;setTimeout(()=>{justDragged=false},60);
  d.ghost.remove();d.el.classList.remove('dragging');if(d.over){d.over.classList.remove('over');if(d.over.dataset.drop!=='')move(d.src,d.j,d.over.dataset.drop)}});
document.addEventListener('pointercancel',()=>{if(drag){clearTimeout(drag.t);if(drag.ghost)drag.ghost.remove();drag.el.classList.remove('dragging')}drag=null});

const cfg0=()=>F().cfg||(F().cfg={});
/* ---- one click handler for the sheet ---- */
document.addEventListener('click',ev=>{const box=document.getElementById('es');if(!box||!box.contains(ev.target)||!ST)return;
  const q=s=>ev.target.closest(s);let b;const e=evOf(ST.id);
  if(justDragged){justDragged=false;return}
  if(!q('.es-r.new')&&!q('.es-hint'))box.querySelectorAll('[data-esnm]').forEach(i=>{if(i.value.trim())commit(i,false)});
  if(b=q('[data-est]')){if(ST.newev)return;ST.tile=b.dataset.est;ST.mv=ST.undo=null;draw();return}
  /* teams */
  if(b=q('[data-esp]')){const [a,j0]=b.dataset.esp.split(':'),g=a==='b'?'b':+a,j=+j0,mv=ST.mv;ST.mv=mv&&mv.g===g&&mv.j===j?null:{g,j};draw();return}
  if(b=q('[data-esto]')){move(ST.mv.g,ST.mv.j,b.dataset.esto);return}
  if(q('[data-esdel]')){const was={teams:JSON.stringify(teamsOf()),bench:JSON.stringify(benchOf())},p=take(ST.mv.g,ST.mv.j);ST.mv=null;const sv=saveField();ST.undo=Object.assign(was,{n:p.name,to:'is out of the event'});draw();sv.catch(()=>{});return}
  if(q('[data-esdraw]')){const all=pool(),h=all.filter(p=>p.hcp!=null).length>all.length/2,z=document.getElementById('esDrawQ');
    if(!h&&!teamsOf().length){drawTeams();return}
    z.hidden=false;z.innerHTML=`<p><b>Mix all ${all.length} players into ${many(Math.ceil(all.length/size()),'group')}?</b></p><div class="two"><button type="button" class="btn sq" data-esdraw2="">${h?'Random':'Mix them'}</button>${h?'<button type="button" class="btn sq" data-esdraw2="1">Even by handicap</button>':'<button type="button" class="btn ghost sq" data-esdrawx>Not now</button>'}</div>`;return}
  if(b=q('[data-esdraw2]')){drawTeams(!!b.dataset.esdraw2);return}
  if(q('[data-esdrawx]')){document.getElementById('esDrawQ').hidden=true;return}
  if(q('[data-eslast]')){const was={teams:JSON.stringify(teamsOf()),bench:JSON.stringify(benchOf())},L=lastFor();L.forEach(p=>{p.hcp=knownH(p.name)});const sv=saveField();ST.undo=Object.assign(was,{n:many(L.length,'handicap'),to:'filled in'});draw();sv.catch(()=>{});return}
  if(b=q('[data-esint]')){goingAdd([b.dataset.esint]);return}
  if(q('[data-esintall]')){goingAdd(goingLeft());return}
  if(q('[data-esintmore]')){ST.goAll=1;goingDraw();return}
  if(b=q('[data-espick]')){const r=b.closest('.es-hint').previousElementSibling,i=r&&r.querySelector('[data-esnm]');if(i){i.value=b.dataset.espick;commit(i,true)}return}
  if(b=q('[data-esmore]')){const k=b.dataset.esmore;b.outerHTML=addHTML(k);const i=box.querySelector(`[data-esnm="${k}"]`);if(i)i.focus();return}
  if(b=q('[data-eswhere]')){const sg=b.dataset.eswhere==='shotgun';teamsOf().forEach((g,i)=>{g.start=sg?i%18+1:1});draw();saveField().catch(()=>{});return}
  if(q('[data-esundo]')){const u=ST.undo;F().teams=JSON.parse(u.teams);F().bench=JSON.parse(u.bench);const saved=saveField();draw();saved.then(()=>say('Undone'),()=>{});return}
  if(b=q('[data-eshon]')){const c=cfg0();c.hcp=b.dataset.eshon==='1';if(c.allow==null)c.allow=ALLOW[c.format||'scramble'];draw();saveCfg().catch(()=>{});return}
  if(b=q('[data-esrm]')){teamsOf().splice(+b.dataset.esrm,1);draw();saveField().catch(()=>{});return}
  if(q('[data-esaddg]')){const L=document.getElementById('esGroups'),n=teamsOf().length;if(!L.querySelector(`[data-gi="${n}"]`))L.insertAdjacentHTML('beforeend',grpHTML(null,n));const i=L.querySelector(`[data-esnm="${n}"]`);if(i)i.focus();return}
  if(q('[data-esclear]')){const z=document.getElementById('esClearQ');z.hidden=false;z.innerHTML=`<p><b>Clear all ${many(teamsOf().length,'group')}?</b> Players go to Not on a team, so nobody is lost.</p><div class="two"><button type="button" class="btn sq" data-esclear2>Clear them</button><button type="button" class="btn ghost sq" data-esclearx>Keep them</button></div>`;return}
  if(q('[data-esclearx]')){document.getElementById('esClearQ').hidden=true;return}
  if(q('[data-esclear2]')){teamsOf().forEach(t=>benchOf().push(...t.players));F().teams=[];draw();saveField().catch(()=>{});return}
  if(q('[data-espaste]')){const p=document.getElementById('esPasteBox');p.hidden=!p.hidden;if(!p.hidden)document.getElementById('esUpT').focus();return}
  if(q('[data-esread]')){const t=document.getElementById('esUpT').value;if(!t.trim()){document.getElementById('esUpMsg').textContent='Paste the names first.';return}readRows(U().csvRows(t),'what you pasted');return}
  if(b=q('[data-esmode]')){ST.upl.mode=b.dataset.esmode;draw();return}
  if(q('[data-esupx]')){ST.upl=null;if(ST.newev){const n=document.getElementById('esNewTeams');if(n)n.innerHTML=newTeamsBox()}else draw();return}
  if(b=q('[data-esupsave]')){b.disabled=true;const pl=placed();note('Saving...');
    saveTeamsFrom(ST.id,pl).then(r=>{ST.field=r.field||ST.field;ST.upl=null;note('✓ Saved');draw();say(r.left?`Teams saved. ${r.left} team name${r.left===1?'':'s'} didn't save.`:`${many(pl.teams.length,'group')} saved`)},
      x=>{b.disabled=false;note(why(x),1);say(why(x))});return}
  /* details */
  if(b=q('[data-essize]')){const v=+b.dataset.essize;if(ST.newev){ST.newev.team=v}else saveInfo({team:v}).catch(()=>{});box.querySelectorAll('[data-essize]').forEach(x=>x.setAttribute('aria-pressed',x===b));return}
  if(b=q('[data-esch]')){ST.newev.chapter=b.dataset.esch;box.querySelectorAll('[data-esch]').forEach(x=>x.setAttribute('aria-pressed',x===b));return}
  if(b=q('[data-escourse]')){clearTimeout(T['info:where']);const c=LIB.find(x=>x.id===b.dataset.escourse),w=c.name+', '+c.city+(c.st?' '+c.st:'');document.getElementById('esW').value=w;document.getElementById('esSug').innerHTML='';
    const why=document.getElementById('esWhy');why.textContent='✓ '+c.name;why.classList.add('es-ok');
    if(ST.newev){ST.newev.where=w;ST.newev.course=c.id}else saveInfo({where:w,course:c.id}).catch(()=>{});return}
  if(q('[data-esplace]')){const w=document.getElementById('esW').value.trim();saveInfo({where:w,course:''}).then(()=>draw()).catch(()=>{});return}
  if(q('[data-escancel]')){const z=document.getElementById('esCanQ'),on=e.status==='cancelled';z.hidden=false;
    z.innerHTML=on?`<button type="button" class="btn sq" data-escan2="0" style="width:100%">Show it to members again</button>`:`<p><b>Cancel ${esc(e.name)}?</b> It comes off everyone's Events page, yours too. Nobody gets a message. You can bring it back in Chapter tools, Your events.${ST.live&&!ST.closed?' It is live now, so end the event first.':''}</p><div class="two"><button type="button" class="btn sq" data-escan2="1">Cancel it</button><button type="button" class="btn ghost sq" data-escanx>Keep it</button></div>`;return}
  if(q('[data-escanx]')){document.getElementById('esCanQ').hidden=true;return}
  if(b=q('[data-escan2]')){saveInfo({cancelled:b.dataset.escan2==='1'}).then(()=>{draw();say(b.dataset.escan2==='1'?'Event cancelled':'Event is back on')}).catch(()=>{});return}
  if(b=q('[data-escopy]')){copyLast(b);return}
  if(q('[data-esmake]')){makeEvent();return}
  /* game */
  const cfg=cfg0;
  if(b=q('[data-esfmt]')){cfg().format=b.dataset.esfmt;cfg().allow=ALLOW[b.dataset.esfmt];draw();saveCfg().catch(()=>{});return}
  if(b=q('[data-essk]')){cfg().skins=b.dataset.essk;draw();saveCfg().catch(()=>{});return}
  if(b=q('[data-esctp]')){const h=+b.dataset.esctp,a=ctpOf(e).slice(),i=a.indexOf(h);i<0?a.push(h):a.splice(i,1);cfg().ctp=a.sort((x,y)=>x-y);draw();saveCfg().catch(()=>{});return}
  if(b=q('[data-esld]')){const h=+b.dataset.esld;cfg().ld=cfg().ld===h?0:h;draw();saveCfg().catch(()=>{});return}
  /* pay & invite */
  if(q('[data-esinv]')){C().invite(ST.id);return}
  if(b=q('[data-espicx]')){const k=b.dataset.espicx;run(call('/admin/event-img',{ev:ST.id,kind:k,img:''})).then(j=>{C().took(ST.id,j.info);draw()}).catch(()=>{});return}
  /* event day */
  if(q('[data-esend]')){const z=document.getElementById('esEndQ'),closed=!!ST.closed;
    z.innerHTML=closed?`<p><b>Reopen the event?</b> Phones can score again.</p><div class="two"><button type="button" class="btn sq" data-esopen2>Reopen it</button><button type="button" class="btn ghost sq" data-esendx>Leave it final</button></div>`:`<p><b>End the event?</b> Scores lock and the board says Final. You can still fix a score or reopen.</p><div class="two"><button type="button" class="btn sq" data-esend2>End it</button><button type="button" class="btn ghost sq" data-esendx>Not yet</button></div>`;return}
  if(q('[data-esopen2]')){endEvent(true);return}
  if(q('[data-esendx]')){document.getElementById('esEndQ').innerHTML='';return}
  /* Start event (David, Nov 26 2026: "for event organizers let's have a start event button") */
  if(q('[data-esgo]')){const z=document.getElementById('esGoQ');if(z)z.innerHTML=`<p><b>Start the event now?</b> Every phone can score and the leaderboard goes live.</p><div class="two"><button type="button" class="btn sq" data-esgo2>Start it</button><button type="button" class="btn ghost sq" data-esgox>Not yet</button></div>`;return}
  if(q('[data-esgox]')){document.getElementById('esGoQ').innerHTML='';return}
  if(q('[data-esgo2]')){startEvent();return}
  if(q('[data-esend2]')){endEvent(false);return}});
function startEvent(){run(call('/admin/event-start',{ev:ST.id})).then(j=>{ST.started=j.started||Date.now();ST.live=!!j.live;ST.closed=j.closed||null;C().ended(ST.id,j.closed);draw();say('The event is live 🏴‍☠️');
    try{if(window.RNGCLIVE&&RNGCLIVE.poll)RNGCLIVE.poll()}catch(x){}}).catch(x=>{const z=document.getElementById('esGoQ');if(z)z.innerHTML=`<p class="meta" style="color:#ff8a8a">${esc(x&&x.message||'Could not reach the club server. Try again.')}</p>`})}
function endEvent(open){run(call('/event/close',open?{ev:ST.id,open:true}:{ev:ST.id})).then(j=>{ST.closed=open?null:(j.closed||Date.now());C().ended(ST.id,ST.closed);draw();say(open?'Event reopened':'Event ended. Scores are final.')}).catch(()=>{})}

/* ---- typing: details save as you go; team names; new players; course search ---- */
document.addEventListener('input',ev=>{const t=ev.target,box=document.getElementById('es');if(!box||!box.contains(t)||!ST)return;
  if(t.dataset.esinfo){const k=t.dataset.esinfo;if(ST.newev){ST.newev[k]=t.value;return}
    if(k==='name'&&t.value.trim().length<3)return;if(k==='date'&&!t.value)return;
    later('info:'+k,()=>C().saveInfo(ST.id,{[k]:k==='cap'?Math.max(0,Math.min(500,parseInt(t.value,10)||0)):(k==='url'?t.value.trim():t.value)}).then(j=>{tilesOnly();return j}));return}
  if(t.hasAttribute('data-escopyp')){ST.newev.copy.bring=t.checked;return}
  if(t.hasAttribute('data-esgap')){F().cfg=Object.assign({},F().cfg,{gap:+t.value});draw();saveCfg().catch(()=>{});return}
  if(t.hasAttribute('data-esstart')){if(ST.newev){ST.newev.start=t.value;return}F().start=t.value;later('start',()=>call('/admin/field',{ev:ST.id,start:t.value}));return}
  if(t.dataset.estn!=null){const g=teamsOf()[+t.dataset.estn];if(!g)return;const v=t.value.trim();if(v&&v.length<2)return;
    later('tn:'+g.id,()=>call('/event/name',{ev:ST.id,team:g.id,name:v}).then(r=>{(ST.cards[g.id]||(ST.cards[g.id]={})).name=r.name;return r}));return}
  if(t.id==='esW'){const v=t.value.trim(),s=document.getElementById('esSug'),why=document.getElementById('esWhy');
    /* a saved course stays saved until another one is picked (or the leader says the place isn't on our list) */
    const e=evOf(ST.id),has=!ST.newev&&e&&e.course;
    if(ST.newev){ST.newev.where=t.value;ST.newev.course=''}else if(!has)later('info:where',()=>C().saveInfo(ST.id,{where:t.value,course:''}).then(j=>{tilesOnly();return j}),900);
    if(has)why.textContent='✓ Still '+(courseName(e.course)||e.where)+' until you pick a new one.';
    else{why.textContent='Pick it from the list so the scorecard knows the holes.';why.classList.remove('es-ok')}
    if(v.length<3){s.innerHTML='';return}
    lib().then(L=>{const w=low(v).split(' ').filter(Boolean),hit=L.filter(c=>{const h=low(c.name+' '+c.city+' '+c.st);return w.every(x=>h.includes(x))}).slice(0,6);
      if(document.getElementById('esW').value.trim()!==v)return;
      s.innerHTML=hit.length?`<div class="es-sug">${hit.map(c=>`<button type="button" data-escourse="${esc(c.id)}">${esc(c.name)} <span class="meta">· ${esc(c.city)}${c.st?', '+esc(c.st):''}</span></button>`).join('')}</div>`:has?'<p class="meta">Not on our course list.</p><button type="button" class="linkbtn" data-esplace>Use it as the place, no live scorecard</button>':'<p class="meta">Not on our course list. It still saves as the place.</p>'}).catch(()=>{s.innerHTML=''})}});
document.addEventListener('input',ev=>{const t=ev.target,box=document.getElementById('es');if(!box||!box.contains(t)||!ST||!t.dataset)return;
  const at=k=>{const [g,j]=t.dataset[k].split(':');return g==='b'?benchOf()[+j]:(teamsOf()[+g]||{players:[]}).players[+j]};
  if(t.dataset.esnm!=null){hint(t);return}
  if(t.dataset.eshc){const p=at('eshc'),h=readH(t.value),bad=t.value.trim()&&h==null;t.setAttribute('aria-invalid',!!bad);if(!p||bad)return;p.hcp=h;seeH(p.name,h);later('row',saveField);return}
  if(t.dataset.esrn){const p=at('esrn'),v=t.value.replace(/[<>"`\\]/g,'').trim();if(p&&v){p.name=v.slice(0,40);later('row',saveField)}}});
document.addEventListener('keydown',ev=>{const t=ev.target;if(!t.dataset||ev.key!=='Enter'||!ST||!t.closest('#es'))return;
  if(t.dataset.esnm!=null){ev.preventDefault();commit(t,true)}
  else if(t.dataset.esnh!=null){ev.preventDefault();commit(t.closest('.es-r').querySelector('[data-esnm]'),true)}
  else if(t.dataset.eshc||t.dataset.esrn){ev.preventDefault();t.blur()}});
/* left the row with a name in it: it still counts. A tap on a suggestion, or on that row's handicap, is not leaving */
document.addEventListener('mousedown',ev=>{if(ev.target.closest&&ev.target.closest('.es-hint'))ev.preventDefault()});
document.addEventListener('focusout',ev=>{const t=ev.target;if(!t.dataset||!ST||t.dataset.esnm==null&&t.dataset.esnh==null)return;const row=t.closest('.es-r');
  setTimeout(()=>{const n=row&&row.isConnected&&row.querySelector('[data-esnm]');if(!n||row.contains(document.activeElement)||!ST)return;if(n.value.trim())commit(n,false);else hint(null)},220)});
document.addEventListener('change',ev=>{const t=ev.target,box=document.getElementById('es');if(!box||!box.contains(t)||!ST)return;
  if(t.hasAttribute('data-estee')){cfg0().tee=t.value;saveCfg().catch(()=>{});return}
  if(t.dataset.eshole!=null){const g=teamsOf()[+t.dataset.eshole];if(!g){ST.vh=+t.value;return}g.start=+t.value;saveField().catch(()=>{});return}
  if(t.id==='esUpF'){const f=t.files&&t.files[0];t.value='';if(!f)return;const m=document.getElementById('esUpMsg');if(m)m.textContent='Reading '+f.name+'...';
    U().fileRows(f).then(r=>readRows(r,f.name),x=>{if(m)m.textContent=x.message||'That file did not read. Try pasting instead.'});return}
  if(t.dataset.espic){const kind=t.dataset.espic,f=t.files&&t.files[0],m=document.getElementById('esPicMsg');t.value='';if(!f)return;m.textContent='Getting the picture ready...';
    (kind==='zelle'?C().shrinkTo(f,1000,.9,'#fff'):C().shrink(f)).then(d=>run(call('/admin/event-img',{ev:ST.id,kind,img:d}))).then(j=>{C().took(ST.id,j.info);draw();say(kind==='flyer'?'Flyer saved':'Zelle code saved')},
      x=>{m.textContent=x.status===413?'That picture is too big. Try another one.':(x.message||'That picture didn\'t save.')})}});

/* ---- New event: one screen. Details, the teams sheet if you have it, Make the event. ---- */
function openNew(){if(!C().canLead()){say('Club admins and chapter presidents make events.');return}
  const chs=(C().mine?C().mine():[]).filter(c=>c!=='Club');
  ST={id:'',newev:{chapter:chs[0]||'',team:4},field:{teams:[],bench:[],cfg:{}},cards:{},upl:null,loaded:true};
  openSheet(`<div id="es" class="es"><div class="es-top"><h3>New event</h3><span id="esSaved" class="es-saved"></span></div><p class="meta es-sub">Members see it once you make it.</p>
    <section class="es-pane"><div class="es-pb" id="esNewF">${copyHTML()}${detailFields({team:4},ST.newev)}</div></section></div>`)}
/* Copy last event: the course, first tee, price, team size, rules and game come over. The date is left for them, and the players only if ticked */
const lastEv=()=>{try{const d=today(),L=EVENTS.filter(e=>C().canInfo(e)&&e.status!=='cancelled').sort((a,b)=>a.date<b.date?1:-1);return L.find(e=>e.date<=d)||L[0]||null}catch(x){return null}};
function copyHTML(){const n=ST.newev,e=lastEv();if(!e)return '';
  if(!n.copy)return `<button type="button" class="btn ghost full sq es-copy" data-escopy><i class="ph-bold ph-copy" aria-hidden="true"></i> Copy ${esc(e.name)}</button>`;
  const k=n.copy.players.length;return `<p class="es-ok" role="status">✓ Copied from ${esc(n.copy.name)}. Pick the new date.</p>${k?`<label class="es-tick"><input type="checkbox" data-escopyp ${n.copy.bring?'checked':''}> Bring its ${many(k,'player')}</label>`:''}`}
function copyLast(b){const e=lastEv(),n=ST.newev,st=ST;if(!e)return;b.disabled=true;note('Copying...');
  call('/event/board',{ev:e.id}).then(j=>{if(ST!==st)return;const f=j.field||{},had=n.name||'';
    Object.assign(n,{name:had||e.name,start:n.start||f.start||'',where:e.where||'',course:e.course||'',price:e.price||'',cap:e.cap||'',team:+e.team||4,note:e.note||'',rules:e.rules||''});
    if((C().mine?C().mine():[]).includes(e.chapter))n.chapter=e.chapter;
    n.copy={name:e.name,cfg:f.cfg||null,players:(f.teams||[]).flatMap(t=>t.players||[]).concat(f.bench||[]).slice(0,200),bring:false};note('');
    document.getElementById('esNewF').innerHTML=copyHTML()+detailFields(n,n);const d=document.getElementById('esD');if(d)d.focus()},
   x=>{b.disabled=false;note(why(x),1)})}
function makeEvent(){const n=ST.newev,err=document.getElementById('esMakeErr'),b=document.querySelector('[data-esmake]');
  if(!n.name||n.name.trim().length<3){err.textContent='Give the event a name.';return}if(!n.date){err.textContent='Pick a date.';return}
  if(ST.upl&&U().check(U().place(ST.upl.groups,ST.upl.mode)).length){err.textContent='Fix the teams sheet first, or tap Clear.';return}
  b.disabled=true;err.textContent='';
  call('/admin/event-new',{chapter:n.chapter,name:n.name,date:n.date,price:n.price||'',where:n.where||'',course:n.course||'',url:'',note:n.note||'',rules:n.rules||'',
    cap:Math.max(0,Math.min(500,parseInt(n.cap,10)||0)),team:n.team||0})
   .then(async j=>{C().took(j.ev,j.info,true);const id=j.ev;
     const f={};if(n.start)f.start=n.start;if(n.copy&&n.copy.cfg)f.cfg=n.copy.cfg;if(n.copy&&n.copy.bring&&!ST.upl)f.bench=n.copy.players.map(p=>cleanP({id:mkId(),name:p.name,hcp:p.hcp}));
     if(Object.keys(f).length)await call('/admin/field',Object.assign({ev:id},f)).catch(()=>say('Event made. Check the first tee, game and players in Event setup.'));
     if(ST.upl){err.textContent='Event made. Saving the teams...';ST.id=id;try{await saveTeamsFrom(id,placed())}catch(e){say('Event made. The teams didn\'t save: add them on Teams.')}}
     say('Event made');open(id,n.course?'teams':'details')})
   .catch(x=>{b.disabled=false;err.textContent=x.status===401?'Your sign-in ran out. Sign in again.':x.message})}

/* Share the event: the phone's own share sheet, with the words written and the flyer attached when there is one (Dec 25 2026) */
async function share(id){const e=evOf(id);if(!e)return;const w=typeof evSay==='function'?evSay(e):{},st=ST&&ST.id===id&&F().start||w.time||'';
  const when=e.date?new Date(e.date+'T12:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}):'',link=e.url&&/^https:/.test(e.url)?e.url:'https://raidernationgolfclub.com/';
  const text=[e.name,[when,st].filter(Boolean).join(', '),e.where,e.price,link].filter(Boolean).join('\n');
  if(navigator.share){const d={text};try{if(e.flyer&&navigator.canShare){const b=await fetch(e.flyer).then(r=>r.blob()),f=new File([b],'flyer.'+((b.type.split('/')[1]||'jpg').replace('jpeg','jpg')),{type:b.type});if(navigator.canShare({files:[f],text}))d.files=[f]}}catch(x){}
    try{await navigator.share(d)}catch(x){if(x&&x.name==='AbortError')return;if(d.files)navigator.share({text}).catch(()=>{});else say('Sharing didn\'t work on this phone.')}return}
  try{await navigator.clipboard.writeText(text);say('Copied. Paste it in a text.')}catch(x){say('Copying didn\'t work on this phone.')}}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-evshare]');if(b){ev.preventDefault();share(b.dataset.evshare)}});
window.RNGCEVSETUP={open,openNew,share};
})();
