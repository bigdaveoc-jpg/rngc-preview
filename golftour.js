/* The golf app, shown to visitors (David, Dec 26 2026: "a demo playing of the features of it", "a sign in page, that way we can try and
   sell the whole golf part", "a members area to where it shows the features").
   - RNGCTOUR.page(): the Golf page for anyone not signed in. Real golf screens with sample players, playing on their own.
   - RNGCTOUR.side(): the same demo beside the sign-in form on a computer.
   - RNGCTOUR.area(): the members area. Visitors see what members get; members get the same list with every row opening its page.
   The pictures are in assets/golftour, taken from the club's own golf screens with made-up players and scores. */
(function(){
const D='assets/golftour/';
const STEPS=[
 ['Pick your course','Over 1,600 in California, Nevada and Arizona',[['course',3000]]],
 ['See the whole hole','Yards to the green, sand and water',[['map',3600]]],
 ['Tap in the scores','One phone can keep the whole group',[['score1',1300],['score2',1300],['score3',1900]]],
 ['Watch the board move','Live scores from every phone',[['board1',1900],['board2',2400]]],
 ['Know your handicap','Worked out from your own rounds',[['game',3400]]]];
const css=`.gt{display:grid;gap:18px;padding-top:18px}
.gt h2.gt-t{margin:0;font:800 46px/.94 var(--display);text-transform:uppercase;letter-spacing:.005em;text-wrap:balance}
.gt .gt-s{margin:10px 0 0;color:var(--muted);font-size:17px;line-height:1.45;max-width:44ch}
.gt-steps{list-style:none;margin:0;padding:0;display:grid}
.gt-steps button{position:relative;display:block;width:100%;min-height:60px;padding:9px 0 9px 20px;text-align:left;color:var(--muted);transition:color .25s}
.gt-steps b{display:block;font:700 22px/1.05 var(--display);text-transform:uppercase;letter-spacing:.02em}
.gt-steps small{display:block;margin-top:3px;font-size:15px;line-height:1.3;color:var(--muted)}
.gt-steps button::before,.gt-steps button::after{content:"";position:absolute;left:0;top:9px;bottom:9px;width:3px;border-radius:3px;background:var(--glass-edge,#2a2f37)}
.gt-steps button::after{background:var(--silver);transform:scaleY(0);transform-origin:top}
.gt-steps [aria-current="true"]{color:var(--text)}
.gt-steps [aria-current="true"]::after{transform:none}
.gt.play .gt-steps [aria-current="true"]::after{animation:gtBar var(--ms,3s) linear}
@keyframes gtBar{from{transform:scaleY(0)}to{transform:none}}
.gt-acts{display:grid;gap:10px}.gt-acts .btn{width:100%}
.gt-dev{position:relative;justify-self:center;width:min(300px,78vw)}
.gt-dev::before{content:"";position:absolute;inset:6% -12% 6% -34%;z-index:-1;background:radial-gradient(closest-side,rgba(150,176,220,.34),transparent);pointer-events:none}
.gt-scr{position:relative;aspect-ratio:390/800;border-radius:38px;overflow:hidden;background:#08090b;box-shadow:0 0 0 7px #17191d,0 0 0 8px #3a3f47,0 34px 60px -24px rgba(0,0,0,.95)}
.gt-scr img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .4s ease}
.gt-scr img.on{opacity:1}
.gt-pp{position:absolute;right:-14px;bottom:26px;display:grid;place-items:center;width:48px;height:48px;border-radius:50%;background:var(--silver);color:var(--on-silver);font-size:20px;box-shadow:0 8px 20px rgba(0,0,0,.6)}
.gt-note{margin:16px 0 0;text-align:center;color:var(--muted);font-size:14px}
.gt-gp{max-width:460px}.gt-gp .field{min-height:48px}
.gt-cap{margin:0;text-align:center}.gt-cap b{display:block;font:700 24px/1.05 var(--display);text-transform:uppercase;letter-spacing:.02em}.gt-cap span{display:block;margin-top:3px;color:var(--muted);font-size:16px}
.gt .gt-steps{display:none}
@media (min-width:700px){.gt:not(.side){grid-template-columns:minmax(0,1fr) auto;gap:0 7%;align-items:center;max-width:1040px!important;margin-inline:auto;padding:26px 0 10px}
 .gt:not(.side) .gt-steps{display:grid;margin:22px 0 24px}.gt:not(.side) .gt-cap{display:none}.gt:not(.side) .gt-copy{grid-column:1;align-self:end}.gt:not(.side) .gt-dev{grid-column:2;grid-row:1/4;width:clamp(240px,23vw,330px);margin-right:22px}.gt:not(.side) .gt-more,.gt:not(.side) .gt-gp{grid-column:1;align-self:start}
 .gt h2.gt-t{font-size:clamp(40px,4.5vw,64px)}.gt-acts{grid-template-columns:1fr 1fr;max-width:460px}}
/* phone: the title, the phone playing, the step it is on, then the two ways in */
@media (max-width:699px){.gt-copy{text-align:center}.gt .gt-s{margin-inline:auto}.gt-dev{width:min(236px,62vw)}.gt-acts{grid-template-columns:1fr 1fr}.gt-acts .btn{padding-inline:8px}.gt-gp{max-width:none;text-align:center}}
/* beside the sign-in form, on a computer */
.si-tour{display:none}
@media (min-width:1000px){.signin.tour{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:0;padding:0;place-items:center}
 .signin.tour .si-tour{display:grid;place-items:center;width:100%;min-height:100%;padding:32px 5vw;background:radial-gradient(90% 70% at 60% 40%,rgba(84,112,160,.28),transparent 75%),rgba(255,255,255,.02);border-right:1px solid var(--glass-edge,#2a2f37)}
 .signin.tour .si-box{padding:28px 0}.signin.tour .si-mark{width:170px}
 .gt.side{grid-template-columns:auto auto;gap:0 56px;align-items:center;padding:0;text-align:left}.gt.side .gt-dev{width:min(290px,38vh)}.gt.side .gt-cap{display:none}.gt.side .gt-steps{display:grid;margin-top:20px;max-width:330px}
 .gt.side h2.gt-t{font-size:48px;letter-spacing:.01em;max-width:7em}.signin .gt h2.gt-t{margin:0}}
@media (min-width:1000px) and (max-width:1240px){.gt.side{grid-template-columns:auto}.gt.side .gt-copy{display:none}.gt.side .gt-cap{display:block;margin-top:14px}}
/* the members area */
.ma-n{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
@media (min-width:1000px){.ma-n{grid-template-columns:repeat(4,minmax(0,1fr))}}
.ma-n .hm{grid-template-columns:minmax(0,1fr) auto;min-height:72px}
.ma-n .hmcd{white-space:nowrap}
@media (max-width:699px){.ma .hmlist{gap:8px}}
@media (prefers-reduced-motion:reduce){.gt-scr img{transition:none}.gt.play .gt-steps [aria-current="true"]::after{animation:none}}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

const IC=play=>`<svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="${play?'M6 3.5v13l11-6.5z':'M5 4h3.6v12H5zM11.4 4H15v12h-3.6z'}"/></svg>`;
const phone=()=>`<div class="gt-dev"><div class="gt-scr" role="img" aria-label="The golf app on a phone, playing a sample round">${STEPS.flatMap(s=>s[2]).map(([f],i)=>`<img data-f="${f}" ${i?'data-':''}src="${D+f}.webp" alt="" class="${i?'':'on'}">`).join('')}</div>
   <button type="button" class="gt-pp" data-gtpp aria-label="Pause the demo">${IC(0)}</button><p class="gt-note">A sample round, not real scores</p></div>`;
const steps=()=>`<ol class="gt-steps">${STEPS.map(([t,s],i)=>`<li><button type="button" data-gtstep="${i}" aria-current="${!i}"><b>${t}</b><small>${s}</small></button></li>`).join('')}</ol>`;
const cap=()=>`<p class="gt-cap" aria-hidden="true"><b>${STEPS[0][0]}</b><span>${STEPS[0][1]}</span></p>`;
const acts=()=>`<div class="gt-acts"><button class="btn" data-sub="home|join"><i class="ph-bold ph-identification-badge"></i> Join the club</button><button class="btn ghost" data-signin><i class="ph-bold ph-sign-in"></i> Member sign in</button></div>`;
const page=()=>`<div class="gt rise" data-gt><div class="gt-copy"><h2 class="gt-t">Your whole round on your phone</h2><p class="gt-s">The club's own golf app. It comes with your membership, from $75 a year.</p>${steps()}</div><div class="gt-more">${acts()}</div>${phone()}${cap()}<div class="gt-gp" data-gpslot></div></div>`;
const side=()=>`<div class="gt side" data-gt><div class="gt-copy"><h2 class="gt-t">Your whole round on your phone</h2>${steps()}</div><div>${phone()}${cap()}</div></div>`;

/* one timer walks the pictures. It stops when the page is left, hidden or paused; with motion turned off it never starts by itself */
let T=0,box=null,at=0,off=false;
const list=STEPS.flatMap((s,i)=>s[2].map(([f,ms])=>({f,ms,i})));
const still=()=>{try{return matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){return false}};
function draw(){const x=list[at],im=box.querySelector(`img[data-f="${x.f}"]`);if(im.dataset.src){im.src=im.dataset.src;delete im.dataset.src}
  const nx=box.querySelector(`img[data-f="${list[(at+1)%list.length].f}"]`);if(nx.dataset.src){nx.src=nx.dataset.src;delete nx.dataset.src}
  box.querySelectorAll('.gt-scr img').forEach(i=>i.classList.toggle('on',i===im));
  const cur=box.querySelector('[data-gtstep][aria-current="true"]'),now=box.querySelector(`[data-gtstep="${x.i}"]`);
  box.style.setProperty('--ms',STEPS[x.i][2].reduce((a,b)=>a+b[1],0)+'ms');
  if(cur!==now){if(cur)cur.setAttribute('aria-current','false');now.setAttribute('aria-current','true')}
  const c=box.querySelector('.gt-cap');if(c.firstChild.textContent!==STEPS[x.i][0]){c.children[0].textContent=STEPS[x.i][0];c.children[1].textContent=STEPS[x.i][1]}}
function tick(){clearTimeout(T);if(!box||!box.isConnected){box=null;return}draw();if(off)return;T=setTimeout(()=>{if(!box||!box.isConnected){box=null;return}if(!document.hidden&&box.offsetParent!==null||box.closest('.signin'))at=(at+1)%list.length;tick()},list[at].ms)}
function pp(){const b=box.querySelector('[data-gtpp]');box.classList.toggle('play',!off);b.setAttribute('aria-label',off?'Play the demo':'Pause the demo');b.innerHTML=IC(off)}
function start(root){const b=root&&root.querySelector('[data-gt]');if(!b)return;box=b;at=0;off=still();pp();tick()}
document.addEventListener('click',e=>{const s=e.target.closest('[data-gtstep]'),p=e.target.closest('[data-gtpp]');if(!s&&!p)return;const b=e.target.closest('[data-gt]');if(b!==box){box=b;off=still()}
  if(p)off=!off;else{at=list.findIndex(x=>x.i===+s.dataset.gtstep);off=true}   /* picking a step holds it there; the play button carries on */
  pp();tick()});

/* the members area: the same rows for everyone. For a visitor they say what membership opens, for a member they open it */
const ROWS=[['golf','Golf app','Scores, yards and hole maps','golf|me'],['ranking','Live events','Every group on one leaderboard','events|up'],['chats-circle','Club feed','Photos, news and talk','home|feed'],['chat-text','Messages','Text any member','messages'],
 ['users-three','Member list','Find members by chapter','members|dir'],['ticket','Tickets','Buy, sell and trade Raiders seats','members|tix'],['map-pin','Tailgate','See who is at the game','events|in:games:tail'],['paper-plane-tilt','Invite a friend','Your own link and QR code','home|invite'],
 ['trophy','Alumni','Players and the Hall of Fame','members|alumni'],['user-circle','My profile','Your details, alerts and privacy','members|in:settings:account']];
function area(){const mem=!!authTok(),un=typeof MSG!=='undefined'&&MSG.unread||0;
  if(mem)return pageHead('Members area')+`<div class="ma hmlist rise hmgap">${ROWS.map(([i,t,s,a])=>hmRow(i,t,a==='messages'&&un?`${un} new`:s,a==='messages'?'data-go="messages"':`data-sub="${a}"`)).join('')}</div>`;
  const nm={National:'National',SoCal:'Southern California',NorCal:'Northern California',Nevada:'Nevada'};
  return pageHead('Members area','One sign-in opens all of this, on your phone and here.')+`<div class="ma rise"><div class="hmlist hmgap">${ROWS.slice(0,8).map(([i,t,s,a])=>i==='golf'?hmRow(i,t,'Watch it play a round',`data-go="golf"`,{c:'main'}):hmRow(i,t,s,'',{r:''}).replace(/^<button/,'<div').replace(/button>$/,'div>')).join('')}</div>
   ${hmHead('Join your chapter')}<div class="ma-n">${PLANS.map(p=>`<button class="card mem hm" data-joinch="${p.chapter}"><span><b>${nm[p.chapter]||p.name}</b></span><span class="hmcd">$${p.price}<small>a year</small></span></button>`).join('')}</div>
   <div class="gt-acts" style="margin-top:16px"><button class="btn" data-signin><i class="ph-bold ph-sign-in"></i> Member sign in</button></div></div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-joinch]');if(b){S.joinCh=b.dataset.joinch;goSub('home','join')}});
window.RNGCTOUR={page,side,area,start};
})();
