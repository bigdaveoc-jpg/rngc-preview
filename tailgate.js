/* Tailgate, a tab under Games (David, Dec 25 2026: "mark their GPS location, so other tailgaters can meet up ... hey, this is where
   I'm at, and broadcast it to all the other members"). On game day a member taps Share my spot; the phone sends one position and a
   short note, once. Other members see the pins and the list, and tap one for directions or a message. The club server
   (tools/club/tailgate.py) erases a spot when the member stops, and by itself 5 hours after kickoff. */
(function(){
const css=`
#v-games .tgmap{height:clamp(200px,36dvh,420px);margin-top:12px}
.tghead{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-top:14px}
.tghead b{font:800 22px/1 var(--display);text-transform:uppercase;letter-spacing:.02em;min-width:0}.tghead span{flex:none;color:var(--muted);font-size:15px}
.tgact{margin-top:12px}.tgact .btn{width:100%;min-height:52px;font-size:17px}
.tgme{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;border-left:4px solid #4b9bff}
.tgme b{display:block;font-size:17px}.tgme span{display:block;line-height:1.35;color:var(--muted);font-size:15px;overflow-wrap:anywhere}
.tgme .btn{width:auto;min-height:44px;font-size:15px;padding:0 14px}
.tgme .link{grid-column:1/-1;justify-self:start;min-height:44px;margin:-8px 0 -10px;color:var(--silver);font-size:15px;font-weight:600;text-decoration:underline}
.tglist{display:grid;gap:10px;margin:10px 0 0}
.tgrow{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;width:100%;min-height:68px;padding:12px 14px;border:1px solid var(--glass-edge,var(--line));border-radius:16px;background:linear-gradient(140deg,rgba(255,255,255,.1),rgba(255,255,255,.03) 55%,rgba(255,255,255,.05));text-align:left;color:var(--text)}
.tgrow .av{width:46px;height:46px;flex:none}
.tgrow b{display:block;font:700 20px/1.05 var(--display);text-transform:uppercase;letter-spacing:.02em}.tgrow span span,.tgrow .w{display:block;color:var(--muted);font-size:15px;line-height:1.3;overflow-wrap:anywhere}
.tgrow time{color:var(--silver);font-size:15px;font-weight:600;white-space:nowrap}
.tgnone{margin:14px 0 0;color:var(--muted);font-size:16px;text-align:center}
.tgsoon p{margin:4px 0 12px;font-size:16px;color:var(--muted)}.tgsoon b{font-size:18px}.tgsoon .btn{width:100%}
.tgform label{display:block;margin:12px 0 6px;font-size:16px;font-weight:600}
.tgform .field{font-size:17px}.tgform .help,.tgspot .help{font-size:15px;margin-top:10px}
.tgform .err{margin-top:10px;color:#ff9a9d;font-size:15px}.tgform .err:empty{display:none}
.tgspot .who{gap:14px}.tgspot h3{margin:0}.tgspot .note{margin:12px 0 0;font-size:18px;overflow-wrap:anywhere}
.tgspot .two{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px}.tgspot .two .btn{width:100%;padding:0 8px}
@media (max-width:360px){#v-games .seg:not(.toptabs) .chip i{display:none}}
body.tgon #rgSugBtn{display:none!important}
@media (max-width:340px){.tgspot .two{grid-template-columns:1fr}}
@media (min-width:1000px){#v-games .tgmap{height:min(520px,56dvh)}}`;
{const s=document.createElement('style');s.textContent=css;document.head.appendChild(s)}

const HOUR=36e5,T={spots:[],err:'',got:false,here:null,marks:[],fitted:''};
const signedIn=()=>!!authTok();
/* kickoff as a moment in time: the schedule holds Pacific dates and times */
function kickMs(g){const m=/^(\d{1,2}):(\d\d) ([AP])M$/.exec(g.kick||'');if(!m||g.tbd)return 0;
  const [y,mo,d]=g.date.split('-').map(Number),guess=Date.UTC(y,mo-1,d,m[1]%12+(m[3]==='P'?12:0),+m[2]);
  const la=new Date(new Date(guess).toLocaleString('en-US',{timeZone:'America/Los_Angeles'})),utc=new Date(new Date(guess).toLocaleString('en-US',{timeZone:'UTC'}));
  return guess+(utc-la)}
/* today's game: from that morning until the spots are erased, 5 hours after kickoff */
const today=()=>GAMES.find(g=>{const k=kickMs(g),n=Date.now();return k&&n<k+5*HOUR&&(laDate(n)===g.date||n>=k)&&k-n<=18*HOUR});
const next=()=>GAMES.find(g=>!g.res&&(g.tbd?!isPast(g.date):Date.now()<kickMs(g)));
const clock=ms=>laTime(ms)+' PT';
const showing=()=>S.tab==='games'&&S.gview==='tail';
const mine=()=>T.spots.find(s=>s.mine);
const face=s=>{const m=(typeof DIR!=='undefined'&&DIR.items||[]).find(x=>x.id===s.pid);return avOf(m||{name:s.name.replace('.','')})};
function far(a,b){const mi=miles(a[0],a[1],b[0],b[1]);return mi<.1?Math.max(10,Math.round(mi*528)*10)+' ft':mi<10?mi.toFixed(1)+' mi':Math.round(mi)+' mi'}
const from=()=>T.here||(mine()&&[mine().lat,mine().lng]);

/* the map key loads after the page does; opening straight into this tab has to wait for it */
function mapsReady(fn){if(window.RNGC_MAPS_KEY||document.readyState==='complete')fn();else addEventListener('load',fn,{once:true})}
function render(v,seg){
  const g=signedIn()&&today(),n=g||next()||GAMES[GAMES.length-1],V=VENUES[n.v];
  T.fitted='';T.marks=[];T.map=null;
  v.innerHTML=seg+`<div class="tghead"><b>${esc(gTitle(n))}</b><span>${g?(Date.now()<kickMs(g)?'Kickoff '+esc(g.kick)+' PT':'Game on'):''}</span></div>
   ${g?`<div class="mapbox tgmap" id="tgMap" role="region" aria-label="Map of members at the tailgate"></div><div class="tgact" id="tgAct"></div><div class="tglist" id="tgList" aria-live="polite"></div>`
   :`<div class="mapbox tgmap" id="tgMap" role="region" aria-label="Map of ${esc(V.n)}"></div><div class="hmlist tgact">${soon(n)}</div>`}`;
  mapsReady(()=>withMaps(ok=>{const el=document.getElementById('tgMap');if(!el||!el.isConnected)return;
    if(!ok){el.remove();return}       /* the list and Directions work without the map */
    T.map=makeMap(el,'tail',[V.lat,V.lng],15,ok);
    new google.maps.Marker({map:T.map,position:{lat:V.lat,lng:V.lng},title:V.n,zIndex:1,icon:pinIcon('star','#0a0b0d','#d5dae1')});
    marks()}));
  if(!g)return;
  paint();load();locate();
}
function soon(n){
  if(!signedIn())return hmRow('sign-in','Find members at the game','Sign in to share your spot or see theirs','data-signin',{c:'main'});
  return hmRow('calendar-check',n.tbd?'Opens on game day':'Opens '+esc(gDay(n)),'Share your spot, and members will find you','',{r:''}).replace(/^<button/,'<div').replace(/button>$/,'div>')
   +(alertsOn()?'':hmRow('bell-ringing','Tell me when members arrive','An alert on this phone','data-rl="alerts"',{c:'main'}))}
const gDay=g=>{const f=fmtDate(g.date);return `${f.dow}, ${f.m} ${f.d}`};
const alertsOn=()=>{try{const p=JSON.parse(localStorage.getItem('rngc-alerts')||'{}');return !!p.on&&p.tail!==false}catch(e){return false}};

/* only touch the page when something changed: no flicker, no lost place for a keyboard, no repeats for a screen reader */
function put(el,h){if(el._h!==h){el._h=h;el.innerHTML=h}}
function paint(){
  const a=document.getElementById('tgAct'),l=document.getElementById('tgList');if(!a||!l)return;
  const me=mine(),rest=T.spots.filter(s=>!s.mine),f=from();
  put(a,me?`<div class="card tgme"><div><b>You're on the map</b>${me.note?`<span>${esc(me.note)}</span>`:''}<span>Until ${clock(me.ends)}</span></div><button class="btn ghost" type="button" data-tgstop>Stop sharing</button><button class="link" type="button" data-tgshare>Update my spot</button></div>`
    :`<button class="btn" type="button" data-tgshare ${T.got?'':'disabled'}><i class="ph-bold ph-map-pin"></i> Share my spot</button>`);
  if(f)rest.sort((x,y)=>miles(f[0],f[1],x.lat,x.lng)-miles(f[0],f[1],y.lat,y.lng));
  put(l,T.err?`<p class="tgnone" role="alert">${esc(T.err)}</p><button class="btn ghost" style="display:flex;margin:12px auto 0" type="button" data-tgretry>Try again</button>`
    :!T.got?'<p class="tgnone">Looking for members</p>'
    :rest.length?rest.map(s=>`<button class="tgrow" type="button" data-tgspot="${esc(s.pid)}">${face(s)}<span><b>${esc(s.name)}</b>${s.note?`<span>${esc(s.note)}</span>`:''}</span><time>${f?far(f,[s.lat,s.lng]):''}</time></button>`).join('')
    :`<p class="tgnone">${me?'No one else yet. We told the club.':'Be the first one on the map.'}</p>`);
  marks()}
function pin(s){
  const ini=s.mine?'You':initials(s.name.replace('.','')),svg=`<svg xmlns="http://www.w3.org/2000/svg" width="44" height="54" viewBox="0 0 44 54"><path d="M22 1.5C10.7 1.5 1.5 10.4 1.5 21.4 1.5 35.6 22 52.5 22 52.5s20.5-16.9 20.5-31.1C42.5 10.4 33.3 1.5 22 1.5z" fill="${s.mine?'#4b9bff':'#eef0f3'}" stroke="#0a0b0d" stroke-width="2.5"/><text x="22" y="28" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="${s.mine?14:16}" fill="#0a0b0d">${esc(ini)}</text></svg>`;
  return {url:'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg),scaledSize:new google.maps.Size(44,54),anchor:new google.maps.Point(22,54)}}
function marks(){
  if(!T.map||!window.google||!document.getElementById('tgMap'))return;
  if(!today())T.spots=[];
  const now=JSON.stringify(T.spots.map(s=>[s.pid,s.lat,s.lng,s.name,s.mine]));if(T.map._k!==now){T.map._k=now;T.marks.forEach(m=>m.setMap(null));T.marks=T.spots.map(s=>{const m=new google.maps.Marker({map:T.map,position:{lat:s.lat,lng:s.lng},title:s.mine?'You':s.name,zIndex:s.mine?30:10,icon:pin(s)});
    m.addListener('click',()=>s.mine?0:spot(s.pid));return m})}
  /* first look: the pins near me (or near the stadium), or all of them when nobody is close. After that the map stays where they left it */
  const g=today();if(!g||!T.spots.length)return;const key=mine()?'me':'all';if(T.fitted===key||T.fitted==='me')return;T.fitted=key;
  const V=VENUES[g.v],c=from()||[V.lat,V.lng],near=T.spots.filter(s=>miles(c[0],c[1],s.lat,s.lng)<=3),use=near.length?near:T.spots,pts=use.map(s=>[s.lat,s.lng]);
  if(miles(V.lat,V.lng,use[0].lat,use[0].lng)<=3)pts.push([V.lat,V.lng]);
  fit(T.map,pts,56);google.maps.event.addListenerOnce(T.map,'idle',()=>{if(T.map.getZoom()>17)T.map.setZoom(17)})}

async function load(){
  try{take(await tclub('/tailgate'))}
  catch(e){T.err=e.status===401?'Your sign-in ran out. Sign in again.':e.status===404?'Tailgate is not on yet.':T.got?'':'No signal. The map comes back when you have one.'}
  if(showing())paint()}
function take(r){T.spots=r.spots||[];T.got=true;T.err=''}
/* distances: only when this phone already said yes to location, so opening the tab never asks */
function locate(){if(!navigator.permissions||!navigator.geolocation)return;
  navigator.permissions.query({name:'geolocation'}).then(p=>{if(p.state==='granted')navigator.geolocation.getCurrentPosition(x=>{T.here=[x.coords.latitude,x.coords.longitude];if(showing())paint()},()=>{},{maximumAge:6e4,timeout:15000})}).catch(()=>{})}
const spotNow=()=>new Promise((ok,no)=>{if(!navigator.geolocation)return no(new Error('This phone can\'t share a location here.'));
  navigator.geolocation.getCurrentPosition(ok,e=>no(new Error(e.code===1?'Location is off for this app. Turn it on in your phone\'s settings, then try again.':'No GPS yet. Step into the open and try again.')),{enableHighAccuracy:true,timeout:20000,maximumAge:5000})});

function shareSheet(){const me=mine(),g=today();if(!g)return renderGames();
  openSheet(`<form class="tgform" id="tgForm"><h3>${me?'Update my spot':'Share my spot'}</h3>
   <label for="tgNote">How will they find you?</label><input class="field" id="tgNote" maxlength="60" autocomplete="off" enterkeyhint="done" placeholder="Lot H, black RV" value="${esc(me?me.note:'')}">
   <p class="help">Club members see where you are now, until ${clock(kickMs(g)+5*HOUR)}. You can stop any time.</p>
   <div class="err" role="alert" id="tgErr"></div>
   <button class="btn full"><i class="ph-bold ph-map-pin"></i> ${me?'Update':'Share my spot'}</button></form>`);
  const f=document.getElementById('tgForm'),err=document.getElementById('tgErr'),b=f.querySelector('.btn'),was=b.innerHTML;
  f.onsubmit=async e=>{e.preventDefault();if(b.disabled)return;b.disabled=true;b.textContent='Finding you';err.textContent='';
    try{const p=await spotNow();
      if(p.coords.accuracy>1500)throw new Error('Your phone gave only a rough area. Turn on Precise Location for this app, then try again.');
      T.here=[p.coords.latitude,p.coords.longitude];
      take(await tclub('/tailgate/here',{game:g.id,kick:kickMs(g),lat:p.coords.latitude,lng:p.coords.longitude,note:document.getElementById('tgNote')?.value||''}));
      closeSheet();toast(me?'Spot updated.':"You're on the map.");if(showing())paint()}
    catch(x){err.textContent=/fetch|load failed|network/i.test(x.message)?'No signal. Try again in a moment.':x.message;b.disabled=false;b.innerHTML=was}}}
async function stop(b){b.disabled=true;
  try{take(await tclub('/tailgate/off',{}));toast('You\'re off the map.')}catch(e){toast('No signal. You are still on the map, try again.')}
  T.fitted='';if(showing())paint()}
function spot(pid){const s=T.spots.find(x=>x.pid===pid&&!x.mine);if(!s)return;const f=from();
  openSheet(`<div class="tgspot"><div class="who">${face(s)}<div><h3>${esc(s.name)}</h3><span class="meta">${[f?far(f,[s.lat,s.lng])+' away':'','shared '+(Date.now()-s.at<9e4?'just now':ago(s.at))].filter(Boolean).join(', ')}</span></div></div>
   ${s.note?`<p class="note">${esc(s.note)}</p>`:''}
   <div class="two"><a class="btn" href="https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}" ${ext}><i class="ph-bold ph-navigation-arrow"></i> Directions</a>
   <button class="btn ghost" type="button" data-tgmsg="${esc(s.pid)}"><i class="ph-bold ph-chat-text"></i> Message</button></div>
   ${authTok()?`<button class="btn ghost full" type="button" data-more="${esc(['tailgate',s.pid,s.pid,s.name].join('|'))}"><i class="ph-bold ph-flag"></i> Report or block</button>`:''}</div>`)}
document.addEventListener('click',e=>{const q=x=>e.target.closest(x);let b;
  if(q('[data-tgshare]'))shareSheet();
  else if(b=q('[data-tgstop]'))stop(b);
  else if(q('[data-tgretry]')){T.err='';T.got=false;paint();load()}
  else if(b=q('[data-tgspot]'))spot(b.dataset.tgspot);
  else if(b=q('[data-tgmsg]')){const s=T.spots.find(x=>x.pid===b.dataset.tgmsg);closeSheet();RNGCCHAT.to(b.dataset.tgmsg,s&&s.name)}});
setInterval(()=>{if(showing()&&!document.hidden&&document.getElementById('tgList'))load()},30000);
document.addEventListener('visibilitychange',()=>{if(document.hidden||!showing())return;document.getElementById('tgList')&&today()?load():renderGames()});
window.RNGCTAIL={render,kickMs,today};
if(showing())renderGames();
})();
