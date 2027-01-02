/* Live event day (David, Nov 13 2026). When a club event is on:
   - Home opens on the live event: Keep score, the leaderboard (with the latest big shot) and the guest code. The Events tab gets a red dot and the event card a LIVE tag.
   - Phone alerts (club server /push/*): big shots (aces, eagles, new closest-to-pin and long-drive leaders), every
     birdie if you want it, trash talk, and the "we're live" note. Chosen per phone. iPhone needs the club app on the
     home screen for alerts (Apple's rule).
   - Trash Talk: signed-in members pick one of the club's lines and a group. No typing, so nothing to moderate.
     One line a minute. David or Ross can switch it off for everyone.
   Preview before the day: add ?livepreview to the address (this browser only, until the tab closes). */
(function(){
const CLUB_API='https://raidernationgolfclub.com/api/club';
const api=()=>{try{const o=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&localStorage.getItem('rngc-club-api');if(o)return o.replace(/\/$/,'')}catch(e){}return CLUB_API};
const tok=()=>{try{return localStorage.getItem('rngc-auth-token')||''}catch(e){return ''}};
const call=(path,body)=>fetch(api()+path,{method:body?'POST':'GET',cache:'no-store',
  headers:Object.assign(tok()?{Authorization:'Bearer '+tok()}:{},body?{'Content-Type':'application/json'}:{}),body:body?JSON.stringify(body):undefined})
  .then(async r=>{const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.error||'The club server had a problem.'),{status:r.status});return j});
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=m=>{if(typeof toast==='function')return toast(m);let t=document.getElementById('rlToast');
  if(!t){t=document.createElement('div');t.id='rlToast';t.setAttribute('role','status');t.style.cssText='position:fixed;left:50%;bottom:calc(150px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9600;background:#eef0f3;color:#0a0b0d;padding:12px 18px;border-radius:4px;font:600 15px Barlow,system-ui,sans-serif;max-width:calc(100% - 32px);box-shadow:0 6px 20px rgba(0,0,0,.4)';document.body.appendChild(t)}
  t.textContent=m;t.hidden=false;clearTimeout(t._t);t._t=setTimeout(()=>t.hidden=true,3200)};
const ROOT=location.pathname.startsWith('/scorecard')?'../':'';

/* the events that have the event-day scorecard; the main app's list wins when it's there */
const FALLBACK=[{id:'nov14',name:'RNGC vs The 12th Man',date:'2026-11-14',where:'Chimera Golf Club, Henderson NV',start:'8:00 am shotgun'}];
const GROUPS={nov14:['g1A','g1B','g18A','g18B','g17A','g17B','g16A','g16B','g15A']};
function events(){try{if(typeof XEV!=='undefined'&&XEV&&typeof EVENTS==='object'&&EVENTS[XEV]){const e=EVENTS[XEV];return [{id:XEV,name:e.name,date:e.day,where:e.where||'',start:e.start||''}]}}catch(e){}   /* inside the scorecard on an app-made event */
  try{if(typeof EVENTS!=='undefined'&&Array.isArray(EVENTS)&&typeof SCORECARD_EVENTS!=='undefined')
  return EVENTS.filter(e=>SCORECARD_EVENTS.includes(e.id)).map(e=>Object.assign({start:(FALLBACK.find(f=>f.id===e.id)||{}).start||''},e))}catch(e){}return FALLBACK}
const pacific=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles'}).format(new Date());   /* YYYY-MM-DD */
let preview=false;try{if(!window.RNGCSTORE&&/[?&#]livepreview/.test(location.search+location.hash))sessionStorage.setItem('rngc-live-preview','1');preview=sessionStorage.getItem('rngc-live-preview')==='1'}catch(e){}
function pickEvent(){const t=pacific(),evs=events();return evs.find(e=>e.date===t)||(preview?evs.filter(e=>e.date>=t).sort((a,b)=>a.date<b.date?-1:1)[0]:null)||null}

const L={ev:null,live:false,feed:[],talkOn:true,lines:[],admin:false,at:0};
const isLive=id=>!!(L.live&&L.ev&&(!id||L.ev.id===id));

const css=`.rl-banner:empty{display:none}
/* events in the next 10 days: the soonest one big, no box on a phone; the others one line each under it */
section.pm{position:relative;margin:0 -16px;isolation:isolate}.pm-glow{display:none}
.pm-pic button{display:block;width:100%;padding:0;border:0;background:none;cursor:zoom-in}.pm-pic img{display:block;width:100%;height:auto;aspect-ratio:1.91;object-fit:cover}
section.pm.tall{overflow:hidden}section.pm.tall .pm-glow{display:block;position:absolute;z-index:-1;inset:-30px -30px auto;height:400px;background:center/cover no-repeat;filter:blur(26px) brightness(.4);-webkit-mask-image:linear-gradient(#000 70%,transparent);mask-image:linear-gradient(#000 70%,transparent)}
section.pm.tall .pm-pic{padding-top:14px}section.pm.tall .pm-pic img{width:auto;max-width:calc(100% - 32px);height:340px;margin:0 auto;aspect-ratio:auto;object-fit:contain}
.pm-in{padding:14px 16px 0}.pm-h{display:flex;align-items:flex-start;justify-content:space-between;gap:14px}.pm-h>div{min-width:0}
section.pm h2{margin:0;font:800 34px/1 var(--display,'Barlow Condensed',sans-serif);text-transform:uppercase;letter-spacing:.01em;text-wrap:balance;overflow-wrap:anywhere}
section.pm p{margin:6px 0 0;color:var(--muted);font-size:16px;line-height:1.35}
.pm-n{flex:none;text-align:center;color:#62c184;font-family:var(--display)}.pm-n b{display:block;font-size:40px;font-weight:800;line-height:.9}.pm-n b.now{font-size:26px;line-height:1.2;text-transform:uppercase}.pm-n small{display:block;margin-top:3px;color:var(--muted);font:500 14px var(--body)}
.pm-a{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}.pm-a .btn.btn{width:100%;min-height:54px;padding:6px 8px;font-size:17px;line-height:1.15;text-align:center;text-wrap:balance}.pm-a>:only-child{grid-column:1/-1}
.pm-more{margin-top:14px;border-top:1px solid var(--line)}
.pm-r{display:grid;grid-template-columns:56px minmax(0,1fr) auto;gap:14px;align-items:center;width:100%;min-height:84px;padding:10px 0;border:0;border-bottom:1px solid var(--line);background:none;color:var(--text);text-align:left;font-family:inherit;cursor:pointer}
.pm-r>img,.pm-d{width:56px;height:70px;border-radius:8px;object-fit:cover}.pm-d{display:grid;place-content:center;text-align:center;background:var(--panel-2);border:1px solid var(--line);font-family:var(--display)}.pm-d small{font-size:14px;color:var(--muted);text-transform:uppercase}.pm-d b{font-size:26px;line-height:1}
.pm-t b{display:block;font:700 21px/1.05 var(--display,'Barlow Condensed',sans-serif);text-transform:uppercase;letter-spacing:.02em;overflow-wrap:anywhere}.pm-t small{display:block;margin-top:3px;color:var(--muted);font-size:15px;line-height:1.3}
.pm-r .pm-n b{font-size:28px}.pm-r .pm-n b.now{font-size:20px}
@media (max-width:350px){section.pm h2{font-size:28px}.pm-a .btn.btn{font-size:16px}}
@media (min-width:700px){section.pm{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(0,1fr);align-items:center;margin:20px 0 0;border-radius:22px;overflow:hidden}
  section.pm .pm-glow,section.pm.tall .pm-glow{display:block;position:absolute;z-index:-1;inset:-40px;height:auto;background:center/cover no-repeat;filter:blur(38px) brightness(.34) saturate(1.2);-webkit-mask-image:none;mask-image:none}
  section.pm.tall{grid-template-columns:auto minmax(0,1fr)}section.pm.tall .pm-pic{padding:0}section.pm.tall .pm-pic img{height:min(56vh,460px);max-width:none;margin:0}
  .pm-in{padding:20px clamp(20px,2.4vw,36px)}section.pm h2{font-size:clamp(34px,3.4vw,52px)}section.pm p{color:#d5dae1}.pm-n b{font-size:52px}.pm-n small{color:#d5dae1}
  .pm-a{margin-top:20px}.pm-more{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:0 32px;border-top:0;margin-top:8px}}
@media (min-width:700px) and (max-width:1250px){.pm-a{grid-template-columns:1fr}}
@media(max-width:699px){.rl-n.az .rl-fly{display:block;margin:-12px -16px 0}.rl-n.az .rl-fly button{display:block;width:100%;border:0;padding:0;background:none}.rl-n.az .rl-fly img{display:block;width:100%;height:auto}.rl-n.az .rl-t{margin-top:10px}.rl-n.az::before{display:none}}
.rl-dot,.rl-pill i,.rl-on i{width:8px;height:8px;border-radius:50%;background:#fff;display:inline-block;animation:rlPulse 1.4s ease-in-out infinite}
.rl-pill{display:inline-flex;align-items:center;gap:6px;min-height:24px;padding:0 10px;border-radius:4px;background:#C8161F;color:#fff;font-size:12px;font-weight:800;letter-spacing:.08em}
@keyframes rlPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.35;transform:scale(.7)}}
@media (prefers-reduced-motion:reduce){.rl-dot,.rl-pill i,.rl-on i{animation:none}}
/* Home, live event (David, Dec 26 2026: too many buttons, too boxy, rethink it). No box: the club photo fades into the page and stands in
   for the welcome picture. One button, the leaderboard, and the guest code (kept in view, David, Dec 19 2026). Details = tap the name;
   Trash Talk = the button on the leaderboard; alerts = the bell */
.rl-banner:not(:empty)~.rise>.hero{display:none}
.rl-n{position:relative;margin:0 -16px 6px;padding:12px 16px 0;isolation:isolate}
.rl-n::before{content:"";position:absolute;z-index:-1;inset:0 0 auto;height:262px;background:linear-gradient(180deg,rgba(10,11,13,.5),rgba(10,11,13,0) 34%,rgba(10,11,13,.1) 62%,rgba(10,11,13,.75) 88%),url('assets/old-site/2026/06/IMG_5442-hero.webp') center 100%/auto 158% no-repeat;filter:grayscale(.45) contrast(1.05);-webkit-mask-image:linear-gradient(#000 66%,transparent);mask-image:linear-gradient(#000 66%,transparent)}
.rl-hd{display:flex;align-items:center;justify-content:space-between;min-height:44px}
.rl-on{display:inline-flex;align-items:center;gap:9px;font:800 20px/1 var(--display,'Barlow Condensed',sans-serif);letter-spacing:.08em;text-transform:uppercase;color:#fff;text-shadow:0 1px 8px rgba(0,0,0,.7)}
.rl-on i{width:11px;height:11px;background:#ff3b45;box-shadow:0 0 0 4px rgba(255,59,69,.25)}
.rl-bell{width:44px;height:44px;border-radius:50%;border:0;display:grid;place-items:center;background:rgba(10,11,13,.55);color:#fff;font-size:21px;cursor:pointer}
.rl-bell.on{background:var(--silver,#d5dae1);color:var(--on-silver,#0a0b0d)}
.rl-t{display:block;width:100%;margin-top:132px;padding:0;border:0;background:none;color:#fff;text-align:left;cursor:pointer;font-family:inherit;text-shadow:0 2px 12px rgba(0,0,0,.75)}
.rl-t b{display:block;font:800 44px/.96 var(--display,'Barlow Condensed',sans-serif);text-transform:uppercase;letter-spacing:.01em;text-wrap:balance;overflow-wrap:anywhere}
.rl-t span{display:block;margin-top:8px;color:#d5dae1;font-size:16px;line-height:1.35}
.rl-go{border:0;width:100%;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px;min-height:56px;margin-top:16px;border-radius:12px;background:#C8161F;color:#fff;font:800 22px/1 var(--display,'Barlow Condensed',sans-serif);letter-spacing:.04em;text-transform:uppercase;text-decoration:none;box-shadow:0 10px 26px rgba(200,22,31,.32)}
.rl-go i{font-size:22px}
.rl-r{display:grid;grid-template-columns:76px minmax(0,1fr) auto;gap:14px;align-items:center;width:100%;min-height:84px;padding:10px 0;border:0;background:none;color:var(--text,#eef0f3);text-align:left;text-decoration:none;cursor:pointer;font-family:inherit}
.rl-r+.rl-r,.rl-r+#rlGuest .rl-r{border-top:1px solid var(--line,#2a2f37)}
.rl-r b{display:block;font:700 21px/1.05 var(--display,'Barlow Condensed',sans-serif);text-transform:uppercase;letter-spacing:.02em}
.rl-r small{display:block;margin-top:3px;color:var(--muted,#9aa2ae);font-size:15px;line-height:1.3}
.rl-r>i{color:var(--muted,#9aa2ae);font-size:18px}
.rl-ic{display:grid;place-items:center;width:76px;height:60px;font-size:38px;color:var(--silver,#d5dae1)}
.rl-qr{display:block;width:76px;height:76px;padding:5px;border-radius:6px;background:#fff}.rl-qr svg{display:block;width:100%;height:100%}
@media (max-width:350px){.rl-t b{font-size:38px}}
/* the live event's own flyer is the header on a computer (David, Dec 26 2026: "the flyer for the live event should show as the header"). No flyer:
   the club photo above. The whole flyer shows, never cropped; a soft copy of it fills the space around it. On a phone the header stays as it
   was (David, Dec 26 2026: "I like the layout of the current home screen"): only the picture changes, edge to edge, for an event with artwork in ART */
.rl-fly,.rl-glow{display:none}
.rl-n.art::before{background:linear-gradient(180deg,rgba(10,11,13,.42),rgba(10,11,13,0) 30%,rgba(10,11,13,.08) 58%,rgba(10,11,13,.72) 90%),var(--art) center 34%/cover no-repeat;filter:none}
@media (min-width:700px){.rl-n{margin:12px 0 10px;padding:16px 26px 8px}.rl-n::before{height:380px;border-radius:22px 22px 0 0;background-size:cover}.rl-t{margin-top:190px}.rl-t b{font-size:56px}.rl-go{max-width:380px}
  .rl-two{display:grid;grid-template-columns:1fr 1fr;gap:0 32px;margin-top:8px}.rl-r+#rlGuest .rl-r{border-top:0}
  .rl-n.fly{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 clamp(24px,3vw,44px);align-items:center;margin:20px 0 14px;padding:0 clamp(20px,2.8vw,40px) 0 0;border-radius:22px;overflow:hidden}
  .rl-n.fly::before{display:none}.rl-n.fly>.rl-glow{display:block;position:absolute;z-index:-1;inset:-40px;background:center/cover no-repeat;filter:blur(38px) brightness(.34) saturate(1.2)}
  .rl-fly{display:block}.rl-fly>button{display:block;padding:0;border:0;background:none;cursor:zoom-in}.rl-fly img{display:block;width:min(31vw,448px);height:auto}.rl-n.fly .rl-t{margin-top:4px}.rl-n.fly .rl-t span{margin-top:4px}
  .rl-n.fly .rl-t b{font-size:clamp(34px,3.8vw,56px)}.rl-n.fly .rl-go{max-width:none}.rl-n.fly .rl-two{grid-template-columns:1fr}.rl-n.fly .rl-r+#rlGuest .rl-r{border-top:1px solid rgba(255,255,255,.14)}}
.tab[data-tab="events"]{position:relative}
.tab .rl-dot{position:absolute;top:6px;right:calc(50% - 22px);background:#C8161F;width:9px;height:9px;box-shadow:0 0 0 2px var(--bg,#0a0b0d)}
.rl-flash{animation:rlFlash 2.2s ease}
@keyframes rlFlash{0%,40%{box-shadow:0 0 0 3px #C8161F}100%{box-shadow:0 0 0 0 transparent}}
#rlSheet{position:fixed;inset:0;z-index:9400;display:grid;place-items:end center;background:rgba(5,5,6,.72);font-family:var(--body,Barlow,system-ui,sans-serif);color:var(--text,#eef0f3)}
#rlSheet[hidden]{display:none}
#rlSheet .box{width:min(520px,100%);max-height:90dvh;overflow-y:auto;background:var(--panel,#16191e);border:1px solid var(--line,#2a2f37);border-radius:18px 18px 0 0;
  padding:18px 16px max(18px,env(safe-area-inset-bottom))}
@media (min-width:700px){#rlSheet{place-items:center}#rlSheet .box{border-radius:18px}}
#rlSheet h2{font:800 24px/1.05 var(--display,'Barlow Condensed',sans-serif);text-transform:uppercase;letter-spacing:.03em;margin:0 0 6px}
#rlSheet p{color:var(--muted,#9aa2ae);margin:0 0 12px;font-size:15px;line-height:1.4}
#rlSheet .opt{display:flex;gap:12px;align-items:center;padding:11px 0;border-top:1px solid var(--line,#2a2f37);cursor:pointer;font-size:15px;line-height:1.35}
#rlSheet .opt input{width:22px;height:22px;flex:none;margin:0;accent-color:#C8161F}
#rlSheet .opt small{display:block;color:var(--muted,#9aa2ae);font-size:13px}
#rlSheet .lbl{font-weight:700;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted,#9aa2ae);margin:14px 0 6px}
#rlSheet .chips{display:flex;flex-wrap:wrap;gap:6px}
#rlSheet .chips button{min-height:40px;padding:0 14px;border-radius:4px;border:1px solid var(--line,#2a2f37);background:rgba(255,255,255,.05);color:inherit;font:600 15px inherit;font-family:inherit;cursor:pointer}
#rlSheet .chips button[aria-pressed="true"]{background:#C8161F;border-color:#C8161F;color:#fff}
#rlSheet .lines{display:grid;gap:6px}
#rlSheet .lines button{text-align:left;min-height:46px;padding:10px 14px;border-radius:12px;border:1px solid var(--line,#2a2f37);background:rgba(255,255,255,.04);color:inherit;font:500 15px/1.35 inherit;font-family:inherit;cursor:pointer}
#rlSheet .lines button[aria-pressed="true"]{border-color:#C8161F;background:rgba(200,22,31,.18)}
#rlSheet .go{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:50px;margin-top:14px;border:0;border-radius:4px;background:#C8161F;color:#fff;font:700 17px var(--body,Barlow,sans-serif);cursor:pointer}
#rlSheet .go:disabled{opacity:.45;cursor:not-allowed}
#rlSheet .ghost{display:block;margin:8px auto 0;padding:10px;color:var(--muted,#9aa2ae);font-size:15px;background:none;border:0;text-decoration:underline;cursor:pointer;font-family:inherit}
#rlSheet .err{color:#ffb3b5;min-height:1.3em;margin-top:8px;font-size:14px;text-align:center}
.rl-card{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
.rl-card>div{flex:1 1 220px}.rl-card b{display:block}.rl-card span{color:var(--muted,#9aa2ae);font-size:14px}
#rlTalkFab{position:fixed;right:16px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:39;width:54px;height:54px;border-radius:50%;border:0;background:#C8161F;color:#fff;
  font-size:24px;display:grid;place-items:center;box-shadow:0 6px 20px rgba(0,0,0,.45);cursor:pointer}
#rlTalkFab[hidden]{display:none}
body.rl-fabpad{padding-bottom:84px}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

const ago=t=>{const m=Math.round((Date.now()-t)/60000);return m<1?'now':m<60?m+' min':Math.round(m/60)+' hr'};
/* "FALL OF THE TITANS - BLIND DRAW - BEST BALL TOURNAMENT": the first part is the name, the rest goes in the small line. All capitals read calmer in it */
const calm=t=>t&&t===t.toUpperCase()?t.toLowerCase().replace(/(^|[\s(/-])([a-z])/g,(m,a,b)=>a+b.toUpperCase()):t;
const parts=t=>String(t||'').split(/\s+[-\u2013\u2014|]\s+/).map(x=>x.trim()).filter(Boolean);
const evUrl=h=>`${ROOT}scorecard/${L.ev&&L.ev.id!=='nov14'?'?ev='+encodeURIComponent(L.ev.id):''}#/${h}`;
/* how many are playing, for the line under Leaderboard. Asked once per event */
const NUM={};
function num(id){if(NUM[id]===undefined){NUM[id]='';call('/event/board',{ev:id}).then(j=>{const t=(j.field&&j.field.teams)||[],p=t.reduce((a,x)=>a+(x.players||[]).length,0);
  if(p){NUM[id]=`${t.length} group${t.length===1?'':'s'}, ${p} player${p===1?'':'s'}`;paint()}}).catch(()=>{delete NUM[id]})}return NUM[id]||''}
/* the newer flyer made for Facebook, picked for this event's header (David, Dec 26 2026); every other event shows its own uploaded flyer */
const AZ='e20270102ae60';
const NEWFLY={[AZ]:'assets/flyers/arizona-invasion-facebook.jpg',e202612260224:'assets/flyers/fall-of-the-titans-fire.webp'},ART={e202612260224:'assets/flyers/fall-of-the-titans-art.webp'};
/* Golf events coming up in the next 10 days go to the top of Home by themselves (David, Dec 27 2026: "the closest golf event will be the one that's
   highlighted the most, and then the other ones will be underneath it"). Every chapter's events count, soonest first, days counted in Pacific
   time. An event comes in 10 days before it and leaves when it is over, closed or cancelled. While one is live it keeps the top, and the rest
   stay under it. None within 10 days: Home opens as it always did. */
const PROMO_DAYS=10,TALL={};
const daysOff=d=>Math.round((Date.parse(d+'T00:00:00Z')-Date.parse(pacific()+'T00:00:00Z'))/864e5);
function promoted(){if(ROOT||typeof EVENTS==='undefined'||!Array.isArray(EVENTS))return [];
  return EVENTS.filter(e=>{if(!/^\d{4}-\d\d-\d\d$/.test(e.date||'')||e.status||e.cancelled||e.closed||isLive(e.id))return false;const n=daysOff(e.date);return n>=0&&n<=PROMO_DAYS})
    .sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0)}
const pmSay=e=>{const w=typeof evSay==='function'?evSay(e):{title:e.name,time:''},f=fmtDate(e.date);return {title:w.title,when:`${f.dow}, ${f.m} ${f.d}${w.time?', '+w.time:''}`,where:typeof calmPlace==='function'?calmPlace(e.where):e.where||''}};
const inDays=e=>{const n=daysOff(e.date);return n<=0?'<b class="now">Today</b>':`<b>${n}</b><small>${n===1?'day':'days'}</small>`};
function promoHTML(){const all=promoted();if(!all.length)return '';const live=isLive(),e=live?null:all[0],rest=live?all:all.slice(1);let h='';
  if(e){const w=pmSay(e),fly=NEWFLY[e.id]||e.flyer||(/assets\/flyers\//.test(e.img||'')?e.img:''),src=fly||'assets/old-site/2026/06/IMG_5442-hero.webp',tall=src in TALL?TALL[src]:!!fly&&!NEWFLY[e.id];
    const pay=e.zelle?`<button type="button" class="btn ghost" data-zelle="${esc(e.id)}">Pay with Zelle</button>`:e.url?`<a class="btn ghost" href="${safeUrl(e.url)}" ${ext}>Register</a>`:'',more=`<button type="button" class="btn ghost" data-pmev="${esc(e.id)}">Event details</button>`;
    const out=typeof visitor==='function'&&visitor(),acts=out?`<button type="button" class="btn" data-evsign="${esc(e.id)}">Sign up for the event</button>${pay||more}`:(pay?pay.replace('btn ghost','btn')+more:more.replace('btn ghost','btn'));
    const img=`<img class="pm-i" src="${esc(src)}" alt="${fly?'Flyer for '+esc(w.title):''}" fetchpriority="high">`;
    h=`<section class="pm${tall?' tall':''}" aria-label="Next golf event"><div class="pm-glow" style="background-image:url('${esc(src)}')"></div>
     <div class="pm-pic">${fly?`<button type="button" data-zoom="${esc(src)}" aria-label="Open the flyer for ${esc(w.title)}">${img}</button>`:img}</div>
     <div class="pm-in"><div class="pm-h"><div><h2>${esc(w.title)}</h2><p>${esc(w.when)}<br>${esc(w.where)}</p></div><span class="pm-n">${inDays(e)}</span></div><div class="pm-a">${acts}</div></div></section>`}
  if(rest.length)h+=`<div class="pm-more" role="group" aria-label="${live?'Coming up':'Also coming up'}">${rest.map(x=>{const w=pmSay(x),f=fmtDate(x.date),fly=x.flyer||(/assets\/flyers\//.test(x.img||'')?x.img:'')||NEWFLY[x.id];
    return `<button type="button" class="pm-r" data-pmev="${esc(x.id)}">${fly?`<img src="${esc(fly)}" alt="" loading="lazy">`:`<span class="pm-d" aria-hidden="true"><small>${f.m}</small><b>${f.d}</b></span>`}<span class="pm-t"><b>${esc(w.title)}</b><small>${esc(w.when)}<br>${esc(w.where)}</small></span><span class="pm-n">${inDays(x)}</span></button>`}).join('')}</div>`;
  return h}
/* a flyer can be tall or wide: know which once it has loaded, and remember */
document.addEventListener('load',e=>{const i=e.target;if(!i.classList||!i.classList.contains('pm-i')||!i.naturalWidth)return;const t=i.naturalHeight>i.naturalWidth;TALL[i.getAttribute('src')]=t;i.closest('.pm').classList.toggle('tall',t)},true);
/* to that event's own card on the Events page */
document.addEventListener('click',e=>{const b=e.target.closest('[data-pmev]');if(!b)return;const id=b.dataset.pmev;
  if(typeof locked==='function'&&locked('events')){location.href=id==='rc27'?'/raider-cup/':'/events/';return}
  goSub('events',id==='rc27'?'cup':'up');
  setTimeout(()=>{const c=document.getElementById('ev-'+id);if(c)c.scrollIntoView({block:'start'})},350)});
function bannerInner(){return isLive()?liveInner()+promoHTML():promoHTML()}
function liveInner(){const e=L.ev,pr=prefs(),nm=parts(e.name),f=L.feed[0];
  const sub=[nm.slice(1).map(calm).join(', '),parts(e.where).map(calm).join(', '),e.start].filter(Boolean).map(esc).join('<br>');
  /* the flyer as it is right now (it can change while the page is open); only an uploaded flyer counts, never the stand-in club photo */
  const now=typeof EVENTS!=='undefined'&&Array.isArray(EVENTS)&&EVENTS.find(x=>x.id===e.id)||e,fly=!ROOT&&NEWFLY[e.id]||now.flyer||'',out=!ROOT&&matchMedia('(min-width:700px)').matches&&typeof visitor==='function'&&visitor(),bg=fly?` style="background-image:url('${esc(fly)}')"`:'';
  const head=`<div class="rl-hd"><span class="rl-on"><i></i>Live now${preview&&!L.realLive?' (preview)':''}</span>
    ${window.RNGCSTORE==='ios'||out?'':`<button type="button" class="rl-bell${pr.on?' on':''}" data-rl="alerts" aria-label="${pr.on?'Phone alerts are on':'Get phone alerts'}"><i class="ph-bold ph-bell${pr.on?'-ringing':''}"></i></button>`}</div>
   <button type="button" class="rl-t" data-rl="details" aria-label="${esc(e.name)}, event details"><b>${esc(nm[0]||e.name)}</b><span>${sub}</span></button>`;
  /* on a computer (a phone keeps today's buttons, David, Dec 26 2026) a visitor has no scores to keep or see: the way in is signing in, or the event's guest code (open to anyone while it is live, David, Dec 19 2026) */
  const act=out?`<button type="button" class="rl-go" data-signin><i class="ph-bold ph-sign-in"></i> Sign in to keep score</button>
   ${typeof window.passLiveBox==='function'?window.passLiveBox(e.id):''}`
   :`<a class="rl-go" href="${evUrl('event')}"><i class="ph-bold ph-pencil-simple-line"></i> Keep score</a>
   <div class="rl-two"><a class="rl-r" href="${evUrl('board')}"><span class="rl-ic"><i class="ph-fill ph-ranking"></i></span><span><b>Leaderboard</b><small aria-live="polite">${f?`${esc(f.title)}. ${esc(f.body)}, ${ago(f.at)==='now'?'just now':ago(f.at)+' ago'}`:esc(num(e.id)||'Live scores from every group')}</small></span><i class="ph-bold ph-caret-right"></i></a>
   ${!ROOT&&typeof window.passLiveBox==='function'?window.passLiveBox(e.id):''}</div>`;
  const pic=!ROOT&&ART[e.id]||'',sec=`<section class="rl-n${!ROOT&&e.id===AZ?' az':''}${fly?' fly':''}${pic?' art':''}"${pic?` style="--art:url('${pic}')"`:''} aria-label="Live event">`;
  return fly?`${sec}<div class="rl-glow"${bg}></div><div class="rl-fly"><button type="button" data-zoom="${esc(fly)}" aria-label="Open the flyer for ${esc(nm[0]||e.name)}"><img loading="lazy" src="${esc(fly)}" alt="Flyer for ${esc(nm[0]||e.name)}"></button></div><div class="rl-in">${head}${act}</div></section>`
   :`${sec}${head}${act}</section>`}
/* the banner's fingerprint, guest code aside (that row redraws itself): when it is the same as what's on screen, leave it, so the flyer never blinks */
const keyOf=h=>{let n=7;for(const c of h.replace(/<div id="rlGuest">[\s\S]*$/,''))n=(n*31+c.charCodeAt(0))|0;return String(n)};
const banner=()=>{const h=bannerInner();return `<div class="rl-banner" id="rlBanner" data-k="${keyOf(h)}">${h}</div>`};

function paint(){const b=document.getElementById('rlBanner'),h=b?bannerInner():'';if(b&&b.dataset.k!==keyOf(h)){b.innerHTML=h;b.dataset.k=keyOf(h)}
  document.querySelectorAll('.tab[data-tab="events"],[data-tab="events"].tab').forEach(t=>{let d=t.querySelector('.rl-dot');
    if(isLive()&&!d){d=document.createElement('span');d.className='rl-dot';d.setAttribute('aria-label','Live now');t.appendChild(d)}else if(!isLive()&&d)d.remove()});
  const f=document.getElementById('rlTalkFab');if(f){f.hidden=!(isLive()&&tok()&&L.talkOn&&/^#\/board/.test(location.hash));document.body.classList.toggle('rl-fabpad',!f.hidden)}}

let wasLive=null;
function poll(){L.ev=pickEvent();if(!L.ev){L.live=false;paint();return}
  call('/live/feed?ev='+encodeURIComponent(L.ev.id)).then(j=>{L.realLive=!!j.live;L.live=j.live||preview;L.feed=j.feed||[];L.talkOn=j.talkOn!==false;L.lines=j.lines||[];L.admin=!!j.admin;L.at=Date.now()})
   .catch(()=>{L.live=preview||L.live})
   .finally(()=>{paint();if(wasLive!==L.live&&typeof S!=='undefined'){if(wasLive!==null&&S.tab==='events'&&typeof renderEvents==='function')renderEvents();if((L.live||wasLive)&&S.tab==='home'&&(S.hpage||'overview')==='overview'&&typeof renderHome==='function'&&!document.querySelector('#v-home :is(input,textarea):focus'))renderHome()}wasLive=L.live})}

/* banner buttons (event delegation: the banner is redrawn often) */
document.addEventListener('click',e=>{const b=e.target.closest('[data-rl]');if(!b)return;const k=b.dataset.rl;
  if(k==='details')return details();if(k==='talk')return talkSheet();if(k==='alerts')return alertSheet()});
function details(){if(typeof setTab==='function'){if(typeof S!=='undefined')S.eview='up';setTab('events');if(typeof renderEvents==='function')renderEvents();setTimeout(()=>{const c=document.getElementById('ev-'+(L.ev&&L.ev.id));
  if(c){c.scrollIntoView({behavior:'smooth',block:'start'});c.classList.remove('rl-flash');void c.offsetWidth;c.classList.add('rl-flash')}},120)}else location.href=ROOT+'#events'}

/* ---------- the sheet (alerts + trash talk share one) ---------- */
let sheet=null;
function open(html,wire){if(!sheet){sheet=document.createElement('div');sheet.id='rlSheet';sheet.hidden=true;sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');
  sheet.addEventListener('click',e=>{if(e.target===sheet)close()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheet&&!sheet.hidden)close()});document.body.appendChild(sheet)}
  sheet.innerHTML=`<div class="box">${html}<button class="ghost" type="button" data-close>Close</button></div>`;sheet.hidden=false;
  sheet.querySelector('[data-close]').onclick=close;wire&&wire(sheet);const f=sheet.querySelector('button,input');if(f)f.focus()}
function close(){if(sheet)sheet.hidden=true}

/* ---------- phone alerts ---------- */
const PK='rngc-alerts';
function prefs(){try{return Object.assign({on:false,shots:'big',talk:true,live:true,msgs:true,tail:true},JSON.parse(localStorage.getItem(PK)||'{}'))}catch(e){return{on:false,shots:'big',talk:true,live:true,msgs:true,tail:true}}}
function savePrefs(p){try{localStorage.setItem(PK,JSON.stringify(p))}catch(e){}}
const ios=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=()=>!!window.RNGCSTORE||matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const canPush=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const keyBytes=k=>{const p='='.repeat((4-k.length%4)%4),r=atob((k+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(r,c=>c.charCodeAt(0))};
async function subscribe(p,hello){const perm=await Notification.requestPermission();if(perm!=='granted')throw Object.assign(new Error('blocked'),{blocked:true});
  const reg=await navigator.serviceWorker.register('/sw.js').then(()=>navigator.serviceWorker.ready);
  const {key}=await call('/push/key');if(!key)throw new Error('Phone alerts aren\'t switched on at the club yet.');
  let sub=await reg.pushManager.getSubscription();
  if(sub&&sub.options&&sub.options.applicationServerKey){const a=new Uint8Array(sub.options.applicationServerKey),b=keyBytes(key);if(a.length!==b.length||a.some((x,i)=>x!==b[i])){await sub.unsubscribe();sub=null}}
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(key)});
  await call('/push/sub',{sub:sub.toJSON(),shots:p.shots,talk:p.talk,live:p.live,msgs:p.msgs!==false,tail:p.tail!==false,hello:!!hello});return sub}
async function unsubscribe(){try{const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();
  if(sub){await call('/push/off',{endpoint:sub.endpoint}).catch(()=>{});await sub.unsubscribe()}}catch(e){}}
function alertSheet(){const p=prefs();
  if(!tok())return open(`<h2>Live alerts</h2><p>Sign in with your club account to get big shots and trash talk on your phone.</p>
    <button class="go" type="button" data-signin-rl><i class="ph-bold ph-sign-in"></i> Sign in</button>`,s=>{s.querySelector('[data-signin-rl]').onclick=()=>{close();
      const b=document.querySelector('[data-signin]');if(b)b.click();else location.href=ROOT}});
  if(!canPush()||(ios()&&!standalone()))return open(`<h2>Live alerts</h2><p>${ios()?'On iPhone, alerts only work from the club app on your home screen. Add it first, open it from the RNGC icon, then turn alerts on there.':'This browser can\'t do phone alerts. Try Chrome, or add the club app to your home screen.'}</p>
    ${typeof openGetApp==='function'?'<button class="go" type="button" data-getapp-rl><i class="ph-bold ph-download-simple"></i> Get the app</button>':''}`,s=>{const g=s.querySelector('[data-getapp-rl]');if(g)g.onclick=()=>{close();openGetApp()}});
  const blocked=Notification.permission==='denied';
  open(`<h2>Live alerts</h2><p>${blocked?'Alerts are blocked for this site. Open your browser\'s site settings, allow notifications for raidernationgolfclub.com, then come back.':'On event day we ping this phone. Pick what you want.'}</p>
   <div class="lbl">Shots</div>
   <label class="opt"><input type="radio" name="rlShots" value="big" ${p.shots==='big'?'checked':''}><span>Big shots only<small>Hole in one, eagles, new closest-to-pin and long-drive leader</small></span></label>
   <label class="opt"><input type="radio" name="rlShots" value="all" ${p.shots==='all'?'checked':''}><span>Every birdie too<small>Busy. Every group, every birdie</small></span></label>
   <label class="opt"><input type="radio" name="rlShots" value="off" ${p.shots==='off'?'checked':''}><span>No shot alerts</span></label>
   <div class="lbl">Also</div>
   <label class="opt"><input type="checkbox" id="rlTalk" ${p.talk?'checked':''}><span>Trash Talk<small>Club lines members send during the round</small></span></label>
   <label class="opt"><input type="checkbox" id="rlLive" ${p.live?'checked':''}><span>We're live<small>One note when the event starts</small></span></label>
   <label class="opt"><input type="checkbox" id="rlMsgs" ${p.msgs!==false?'checked':''}><span>Club messages<small>Any day, when a message lands in your club inbox</small></span></label>
   <label class="opt"><input type="checkbox" id="rlTail" ${p.tail!==false?'checked':''}><span>Tailgate<small>Raiders game days, when members share their spot</small></span></label>
   <button class="go" type="button" id="rlGo" ${blocked?'disabled':''}><i class="ph-bold ph-bell-ringing"></i> ${p.on?'Save':'Turn on alerts'}</button>
   ${p.on?'<button class="ghost" type="button" id="rlOff">Turn off alerts on this phone</button>':''}
   <div class="err" id="rlErr" role="alert"></div>`,s=>{const go=s.querySelector('#rlGo'),err=s.querySelector('#rlErr');
    go.onclick=async()=>{const n={on:true,shots:(s.querySelector('[name=rlShots]:checked')||{}).value||'big',talk:s.querySelector('#rlTalk').checked,live:s.querySelector('#rlLive').checked,msgs:s.querySelector('#rlMsgs').checked,tail:s.querySelector('#rlTail').checked};
      go.disabled=true;err.textContent='';const first=!p.on;
      try{await subscribe(n,first);savePrefs(n);close();say(first?'Alerts are on. Watch for a test ping.':'Saved.');paint();if(typeof renderSettings==='function'&&typeof S!=='undefined'&&S.tab==='settings')renderSettings()}
      catch(x){err.textContent=x.blocked?'You said no to notifications. Allow them in your browser\'s site settings to turn alerts on.':x.status===401?'Your sign-in ran out. Sign in again.':(x.message&&!/fetch/i.test(x.message)?x.message:'We can\'t reach the club server. Check your signal and try again.')}
      finally{go.disabled=false}};
    const off=s.querySelector('#rlOff');if(off)off.onclick=async()=>{off.disabled=true;await unsubscribe();savePrefs(Object.assign(prefs(),{on:false}));close();say('Alerts are off on this phone.');paint();
      if(typeof renderSettings==='function'&&typeof S!=='undefined'&&S.tab==='settings')renderSettings()}})}
/* the Notifications page in Profile shows the same switch */
function card(){const p=prefs();return `<div class="card rl-card rise" style="margin:0 0 14px"><i class="ph-fill ph-bell-ringing" style="font-size:28px;color:#C8161F"></i>
  <div><b>Live event alerts</b><span>${p.on?{big:'On: big shots',all:'On: every birdie',off:'On: no shot alerts'}[p.shots]+(p.talk?', trash talk':'')+(p.live?', we\'re live':'')+(p.msgs!==false?', club messages':'')+(p.tail!==false?', tailgate':''):'Big shots, trash talk and club messages, on this phone.'}</span></div>
  <button class="btn small${p.on?' ghost':''}" type="button" data-rl="alerts">${p.on?'Change':'Turn on'}</button></div>`}

/* ---------- trash talk ---------- */
function talkSheet(){if(!tok())return alertSheet();
  if(!L.lines.length)return open(`<h2>Trash Talk</h2><p>Can't load the club's lines right now. Check your signal and try again.</p>`);
  const gs=GROUPS[L.ev.id]||[],gname=g=>'Group '+g.slice(1);let to='all',line=-1;
  open(`<h2>Trash Talk</h2><p>Pick who it's for and a line. Everyone with trash talk on gets it, with your first name.</p>
   <div class="lbl">Who</div><div class="chips" id="rlTo"><button type="button" data-to="all" aria-pressed="true">Everybody</button>${gs.map(g=>`<button type="button" data-to="${g}" aria-pressed="false">${gname(g)}</button>`).join('')}</div>
   <div class="lbl">Line</div><div class="lines" id="rlLines">${L.lines.map((l,i)=>`<button type="button" data-line="${i}" aria-pressed="false">${esc(l)}</button>`).join('')}</div>
   <button class="go" type="button" id="rlSend" disabled><i class="ph-bold ph-megaphone"></i> Send it</button><div class="err" id="rlErr" role="alert"></div>
   ${L.admin?`<label class="opt" style="margin-top:12px"><input type="checkbox" id="rlTalkOn" ${L.talkOn?'checked':''}><span>Trash Talk on for everyone<small>Only David and Ross see this. Off stops it right away.</small></span></label>`:''}`,s=>{
    const send=s.querySelector('#rlSend'),err=s.querySelector('#rlErr');
    s.querySelectorAll('[data-to]').forEach(b=>b.onclick=()=>{to=b.dataset.to;s.querySelectorAll('[data-to]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
    s.querySelectorAll('[data-line]').forEach(b=>b.onclick=()=>{line=+b.dataset.line;s.querySelectorAll('[data-line]').forEach(x=>x.setAttribute('aria-pressed',x===b));send.disabled=false});
    send.onclick=()=>{if(line<0)return;send.disabled=true;err.textContent='';
      call('/talk/send',{ev:L.ev.id,to,line}).then(()=>{close();say('Sent. Let them hear it.');setTimeout(poll,800)})
       .catch(x=>{err.textContent=x.status===429?'One line a minute. Let that one land first.':x.status===401?'Your sign-in ran out. Sign in again.':x.message||'We can\'t reach the club server.';send.disabled=false})};
    const sw=s.querySelector('#rlTalkOn');if(sw)sw.onchange=()=>call('/admin/talk',{ev:L.ev.id,on:sw.checked}).then(j=>{L.talkOn=j.talkOn;say(j.talkOn?'Trash Talk is on.':'Trash Talk is off for everyone.');paint()})
      .catch(()=>{sw.checked=!sw.checked;say('Couldn\'t change it. Check your signal.')})})}

/* scorecard leaderboard: a round red button for trash talk (hole screens stay untouched: nothing scrolls there) */
if(ROOT){const f=document.createElement('button');f.id='rlTalkFab';f.type='button';f.hidden=true;f.setAttribute('aria-label','Trash Talk');f.innerHTML='<i class="ph-bold ph-megaphone"></i>';
  f.onclick=talkSheet;document.body.appendChild(f);addEventListener('hashchange',paint)}

/* the scorecard's Sign in button lands here (/#signin) when golf runs outside the club app */
if(!ROOT&&location.hash==='#signin'&&typeof openSignIn==='function'){try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}if(!tok())setTimeout(openSignIn,0)}

poll();setInterval(()=>{if(!document.hidden)poll()},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-L.at>10000)poll()});
window.RNGCLIVE={banner,promoted,card,isLive,poll,alertSheet,talkSheet,ev:()=>isLive()?L.ev:null};
})();
