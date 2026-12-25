/* Small club animations (David, Dec 25 2026: "have some fun with some little small animations, like an eagle flying by").
   One short one at a time across the top of the club feed, never over 4.5 seconds, nothing to tap, and it never moves the page.
   - eagle: an eagle or albatross, and once a day when the feed is opened
   - ball in the cup: a birdie (today's shared rounds, or a post that says so)   - trophy and confetti: a hole in one
   - cart: the day of a scramble   - sunrise: the morning of an event that tees off before 9   - pirate flag: Raider Cup days and news
   Each thing plays once per phone. Phones set to reduce motion never see any of them. */
(function(){
const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const K='rngc-fun';
let ST={seen:[],day:{}};try{ST=Object.assign(ST,JSON.parse(localStorage.getItem(K)||'{}'))}catch(e){}
const keep=()=>{try{ST.seen=ST.seen.slice(-80);localStorage.setItem(K,JSON.stringify(ST))}catch(e){}};
const pt=o=>new Intl.DateTimeFormat('en-CA',Object.assign({timeZone:'America/Los_Angeles'},o)).format(new Date());
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---- the art, all drawn here ---- */
const ART={
eagle:()=>`<div class="fn-fly"><svg viewBox="0 0 150 100" width="150" height="100"><g class="fn-bob">
  <g class="fn-wf"><path d="M70 50C64 34 50 16 26 6c5 9 7 13 7 13s-9-4-16-5c6 7 9 11 9 11s-8-2-13-2c12 14 30 26 52 31z" fill="#5d4632"/></g>
  <path d="M40 58c-10 1-22 5-31 12 8 0 12 0 12 0s-5 4-8 8c12-1 26-5 35-11z" fill="#f4f4f2"/>
  <path d="M36 60c14-9 34-14 54-12 9 1 16 4 20 8-9 10-26 16-44 15-12-1-23-5-30-11z" fill="#7b5c40"/>
  <path d="M96 49c6-6 15-8 22-5 5 2 8 5 9 8-6 6-15 8-24 6-5-1-9-4-7-9z" fill="#fbfbf9"/>
  <path d="M124 47c6 0 11 3 12 9-1 2-2 3-3 3-2-3-6-4-10-4z" fill="#f2b632"/><circle cx="117" cy="49.500" r="1.900" fill="#15171b"/><path d="M112 46.500l8 .8" stroke="#8b8f96" stroke-width="1.300" stroke-linecap="round"/>
  <path d="M70 70c3 5 8 7 13 7M78 69c3 4 7 5 11 5" stroke="#f2b632" stroke-width="2.600" stroke-linecap="round" fill="none"/>
  <g class="fn-wn"><path d="M84 54C78 34 62 12 34 0c5 10 7 14 7 14S31 9 23 8c7 8 10 12 10 12s-9-3-15-3c7 8 11 11 11 11s-7-1-12 0c14 16 36 28 60 32 5 1 8-2 7-6z" fill="#8f6d4d"/><path d="M80 52C70 36 56 23 41 14M76 54C64 42 50 32 33 28" stroke="#6d5239" stroke-width="1.600" fill="none" stroke-linecap="round"/></g>
 </g></svg></div>`,
cart:()=>{const w=x=>`<g class="fn-wheel" style="transform-origin:${x}px 78px"><circle cx="${x}" cy="78" r="11" fill="#1b1e23" stroke="#cfd4db" stroke-width="2.500"/><path d="M${x} 70v16M${x-8} 78h16" stroke="#8b929c" stroke-width="2.200"/></g>`;
 return `<div class="fn-drive"><svg viewBox="0 0 150 92" width="150" height="92"><g class="fn-bump">
  <path d="M30 16h72c4 0 6 2 6 5H25c0-3 2-5 5-5z" fill="#eef0f3"/><path d="M36 21v38M97 21l9 33" stroke="#cfd4db" stroke-width="3" fill="none"/>
  <path d="M24 26l6 30M31 24l3 32" stroke="#aeb5bf" stroke-width="2.400"/><circle cx="24" cy="24" r="3.600" fill="#cfd4db"/><circle cx="31.500" cy="21.500" r="3.600" fill="#8b929c"/><rect x="24" y="38" width="13" height="26" rx="4" fill="#C8161F"/>
  <circle cx="66" cy="33" r="7" fill="#d9a679"/><path d="M58 31c1-7 14-8 16-1l6 2H58z" fill="#15171b"/><path d="M57 60c0-12 3-19 9-19s11 6 11 19z" fill="#2b3038"/><path d="M70 47l17 5" stroke="#2b3038" stroke-width="6" stroke-linecap="round"/><path d="M90 45l-4 13" stroke="#cfd4db" stroke-width="2.600" stroke-linecap="round"/>
  <path d="M20 60h62c4 0 5-6 10-6h16c9 0 17 6 19 16v5H18c-3-6-2-12 2-15z" fill="#d5dae1"/><path d="M20 66h105" stroke="#9aa2ae" stroke-width="2"/><circle cx="124" cy="68" r="2.800" fill="#ffe08a"/>
 </g>${w(40)}${w(108)}</svg></div>`},
ball:()=>`<svg class="fn-mid" viewBox="0 0 240 130" width="240" height="130"><ellipse cx="120" cy="104" rx="112" ry="20" fill="#1f7a43"/><ellipse cx="120" cy="101" rx="112" ry="18" fill="#2c9a58"/>
  <ellipse cx="150" cy="101" rx="13" ry="4.600" fill="#0b1510"/><g class="fn-pin"><path d="M150 100V26" stroke="#eef0f3" stroke-width="2.800" stroke-linecap="round"/><path d="M151 26l30 9-30 10z" fill="#C8161F"/></g>
  <clipPath id="fnCup"><path d="M0 0h240v101H163a13 4.600 0 0 1-26 0H0z"/></clipPath><g clip-path="url(#fnCup)"><circle class="fn-ball" cx="0" cy="0" r="6.500" fill="#fff"/></g></svg>`,
trophy:()=>`<div class="fn-conf">${Array.from({length:26},(_,i)=>`<i style="left:${(i*37+11)%100}%;--d:${(i%9)*.09}s;--x:${((i*29)%60)-30}px;--r:${(i*83)%360}deg;background:${['#d5dae1','#f2b632','#C8161F','#fff','#7f8894'][i%5]}"></i>`).join('')}</div>
  <svg class="fn-mid fn-pop" viewBox="0 0 120 124" width="112" height="116"><path d="M30 20H14c0 22 8 34 24 36M90 20h16c0 22-8 34-24 36" fill="none" stroke="#d99a1c" stroke-width="6" stroke-linecap="round"/><path d="M28 10h64c0 36-10 58-32 58S28 46 28 10z" fill="#f2b632"/><path d="M38 16c1 22 5 36 12 44" stroke="#ffe39a" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M55 67h10v18H55z" fill="#d99a1c"/><path d="M42 85h36v9H42z" fill="#f2b632"/><path d="M34 94h52v20H34z" fill="#2b3038"/><path d="M34 94h52v4H34z" fill="#454c57"/>
  <circle cx="60" cy="34" r="12" fill="#fff"/><g fill="#c9ced6"><circle cx="56" cy="30" r="1.500"/><circle cx="62" cy="29" r="1.500"/><circle cx="59" cy="35" r="1.500"/><circle cx="65" cy="35" r="1.500"/><circle cx="54" cy="37" r="1.500"/><circle cx="61" cy="41" r="1.500"/></g></svg>`,
sunrise:()=>`<div class="fn-glow"></div><svg class="fn-hill" viewBox="0 0 400 150" preserveAspectRatio="xMidYMax slice"><g class="fn-sun"><circle cx="200" cy="92" r="30" fill="#ffc65c"/><circle cx="200" cy="92" r="42" fill="#ffc65c" opacity=".22"/></g><path d="M0 118c60-26 110-26 170-10s140 14 230-14v56H0z" fill="#16321f"/><path d="M0 132c90-18 170-14 240-4s110 6 160-4v26H0z" fill="#1f4a2d"/><path d="M286 119V84" stroke="#eef0f3" stroke-width="2.200"/><path d="M287 84l17 5-17 6z" fill="#C8161F"/></svg>`,
flag:()=>{const n=22,w=5;return `<svg class="fn-mid" viewBox="0 0 150 130" width="150" height="130"><defs><g id="fnFlag"><path d="M20 14h110v64H20z" fill="#0e1013"/><path d="M20 14h110v64H20z" fill="none" stroke="#5b626d" stroke-width="2"/>
  <path d="M50 66l50-26M100 66L50 40" stroke="#eef0f3" stroke-width="3.600" stroke-linecap="round"/><path d="M100 38l8-1-3 7zM50 38l-8-1 3 7z" fill="#eef0f3"/>
  <path d="M75 23c-12 0-19 7-19 16 0 6 3 9 6 11v6h26v-6c3-2 6-5 6-11 0-9-7-16-19-16z" fill="#f7f7f5"/><ellipse cx="67.500" cy="40" rx="5" ry="5.500" fill="#0e1013"/><ellipse cx="82.500" cy="40" rx="5" ry="5.500" fill="#0e1013"/><path d="M75 44.500l-2.500 5h5z" fill="#0e1013"/><path d="M69.500 51v5M75 51v5M80.500 51v5" stroke="#0e1013" stroke-width="1.600"/></g>
  ${Array.from({length:n},(_,i)=>`<clipPath id="fnS${i}"><path d="M${20+i*w-.4} -20h${w+.8}v140h-${w+.8}z"/></clipPath>`).join('')}</defs><path d="M17 8v118" stroke="#cfd4db" stroke-width="4.500" stroke-linecap="round"/><circle cx="17" cy="7" r="4.500" fill="#f2b632"/>
  ${Array.from({length:n},(_,i)=>`<g clip-path="url(#fnS${i})"><g class="fn-wave" style="--a:${(i*.42).toFixed(2)}px;--w:${(-i*.06).toFixed(2)}s"><use href="#fnFlag"/></g></g>`).join('')}</svg>`}
};
const MS={eagle:4200,cart:4200,ball:3600,trophy:3800,sunrise:4300,flag:3800};
const css=`.fun{position:absolute;left:0;right:0;top:0;height:170px;overflow:hidden;pointer-events:none;z-index:33;animation:fnFade var(--ms) linear both}
.fun svg{display:block}
@keyframes fnFade{0%,100%{opacity:0}7%,88%{opacity:1}}
.fun.scene::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,9,11,.9) 68%,rgba(8,9,11,0))}
.fun .fn-mid{position:absolute;left:50%;top:14px;margin-left:var(--ml,-120px)}
.fun .fn-cap{position:absolute;left:50%;top:14px;transform:translateX(-50%);max-width:92%;padding:4px 12px;border-radius:6px;background:rgba(8,9,11,.86);color:#fff;font:700 17px/1.3 var(--display,sans-serif);letter-spacing:.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-transform:uppercase}
.fun.scene .fn-cap{top:auto;bottom:6px;background:none}
.fn-fly{position:absolute;left:0;top:26px;animation:fnFly 4.1s cubic-bezier(.4,.1,.6,.9) both}
@keyframes fnFly{0%{transform:translate3d(-160px,58px,0) scale(.8)}45%{transform:translate3d(calc(var(--W)*.42 - 75px),6px,0) scale(1)}100%{transform:translate3d(calc(var(--W) + 20px),-14px,0) scale(.86)}}
.fn-wn,.fn-wf{animation:fnFlap .62s linear infinite alternate}.fn-wn{transform-origin:82px 54px}.fn-wf{transform-origin:68px 50px;animation-delay:.05s}
@keyframes fnFlap{0%{transform:scaleY(1) rotate(2deg)}42%{transform:scaleY(.52)}56%{transform:scaleY(-.36)}100%{transform:scaleY(-.72) rotate(-6deg)}}
.fn-bob{animation:fnBob .62s ease-in-out infinite alternate}@keyframes fnBob{0%{transform:translateY(3px)}100%{transform:translateY(-3px)}}
.fun.k-cart{height:116px}.fun.k-cart::before{content:"";position:absolute;left:0;right:0;bottom:0;height:9px;border-radius:9px 9px 0 0;background:linear-gradient(90deg,transparent,#2c9a58 12%,#2c9a58 88%,transparent)}
.fn-drive{position:absolute;left:0;bottom:6px;animation:fnDrive 4.1s linear both}
@keyframes fnDrive{0%{transform:translate3d(-155px,0,0)}100%{transform:translate3d(calc(var(--W) + 10px),0,0)}}
.fn-bump{animation:fnBump .34s ease-in-out infinite alternate}@keyframes fnBump{0%{transform:translateY(0)}100%{transform:translateY(-2px)}}
.fn-wheel{animation:fnSpin .6s linear infinite}@keyframes fnSpin{to{transform:rotate(360deg)}}
.fn-ball{animation:fnBall 2.4s both .25s}
@keyframes fnBall{0%{transform:translate(14px,93px);animation-timing-function:cubic-bezier(.2,.6,.5,1)}70%{transform:translate(142px,93px);animation-timing-function:ease-in}78%{transform:translate(150px,97px)}100%{transform:translate(150px,122px)}}
.fn-pin{transform-origin:150px 100px;animation:fnPin .5s ease-out 2.35s 2 alternate}@keyframes fnPin{to{transform:rotate(5deg)}}
.fn-pop{--ml:-56px;animation:fnPop .75s cubic-bezier(.2,1.5,.4,1) both}@keyframes fnPop{0%{transform:translateY(60px) scale(.3)}100%{transform:none}}
.fn-conf i{position:absolute;top:-14px;width:8px;height:13px;border-radius:1px;animation:fnConf 2.6s linear var(--d) both}
@keyframes fnConf{0%{transform:translate(0,0) rotate(0)}100%{transform:translate(var(--x),200px) rotate(calc(var(--r) + 540deg))}}
.fn-glow{position:absolute;inset:0;background:radial-gradient(70% 90% at 50% 78%,rgba(255,170,70,.6),rgba(230,90,60,.26) 48%,transparent 76%),#0d1016;animation:fnGlow 3.2s ease-out both}@keyframes fnGlow{0%{filter:brightness(.35)}100%{filter:none}}
.fn-hill{position:absolute;left:0;bottom:0;width:100%;height:100%}.fn-sun{animation:fnSun 3s ease-out both}@keyframes fnSun{0%{transform:translateY(64px)}100%{transform:translateY(-8px)}}
.fun.k-flag{--ml:-75px}.fn-wave{animation:fnWave .55s ease-in-out var(--w) infinite alternate}@keyframes fnWave{0%{transform:translateY(calc(var(--a)*-.55))}100%{transform:translateY(calc(var(--a)*.55))}}
@media (prefers-reduced-motion:reduce){.fun{display:none}}`;

let on=null,LASTP=0;
function play(kind,cap){if(!ART[kind]||still()||document.visibilityState!=='visible'||on)return false;
  const host=document.querySelector('.views')||document.body;
  if(!document.getElementById('fnCss')){const s=document.createElement('style');s.id='fnCss';s.textContent=css;document.head.appendChild(s)}
  const d=document.createElement('div'),top=document.querySelector('.top'),phone=innerWidth<1000;
  d.className='fun k-'+kind+(/ball|trophy|flag/.test(kind)?' scene':'');d.setAttribute('aria-hidden','true');
  d.style.setProperty('--W',host.clientWidth+'px');d.style.setProperty('--ms',MS[kind]+'ms');
  if(phone&&top)d.style.top=Math.max(0,top.getBoundingClientRect().bottom-host.getBoundingClientRect().top)+'px';
  d.innerHTML=ART[kind]()+(cap?`<div class="fn-cap">${esc(cap)}</div>`:'');
  host.appendChild(d);on=d;LASTP=Date.now();setTimeout(()=>{d.remove();on=null},MS[kind]);return true}

/* ---- what's worth one right now ---- */
const evs=()=>(typeof EVENTS!=='undefined'?EVENTS:[]).filter(e=>!e.status);
function firstTee(e){const m=(String(e.note||'')+' '+String(e.name||'')).match(/\b(\d{1,2})(?::(\d\d))?\s*([ap])\.?m\b/i);if(!m)return 99;return (+m[1]%12)+(/p/i.test(m[3])?12:0)+(+m[2]||0)/60}
function pick(items,today){const fresh=Date.now()-2*864e5,d=pt(),hr=+pt({hour:'2-digit',hour12:false}).slice(0,2),C=[];
  const say=(rank,kind,key,cap)=>{if(!ST.seen.includes(key))C.push({rank,kind,key,cap})};
  (items||[]).forEach(x=>{if(!(x.at>fresh)||x.held)return;const who=x.name?', '+String(x.name).split(' ')[0]:'';
    if(x.t==='shot'){if(x.kind==='ace')say(1,'trophy',x.key,'Hole in one!');else if(/eagle|albatross/.test(x.kind))say(2,'eagle',x.key,x.kind==='eagle'?'Eagle!':'Albatross!')}
    else if(x.t==='post'){const b=x.body||'';if(/\bhole[- ]in[- ]one\b|\baced\b/i.test(b))say(1,'trophy',x.key,'Hole in one'+who+'!');else if(/\beagle\b/i.test(b))say(2,'eagle',x.key,'Eagle'+who+'!');else if(/\bbirdie[ds]?\b/i.test(b))say(3,'ball',x.key,'Birdie'+who+'!')}
    if((x.t==='news'||x.t==='post')&&/\braider cup\b/i.test((x.title||'')+' '+(x.body||'')))say(4,'flag','f:'+x.key,'Raider Cup')});
  (today||[]).forEach(x=>{if(x.t==='shot'&&x.kind==='birdie')say(3,'ball','b:'+[d,x.name,x.course,x.hole].join('|'),'Birdie'+(x.name?', '+String(x.name).split(' ')[0]:'')+'!')});
  evs().forEach(e=>{const cup=/^rc\d/.test(e.id)||/raider cup/i.test(e.name||''),days=(new Date(d)-new Date(e.date))/864e5;
    if(cup&&days>=0&&days<=2)say(4,'flag','day:'+d+e.id,'Raider Cup');
    if(days===0&&hr>=4&&hr<9&&firstTee(e)<9)say(5,'sunrise','sun:'+d,'Good morning');
    if(days===0&&/scramble/i.test((e.name||'')+' '+(e.note||'')))say(6,'cart','cart:'+d,'')});
  say(9,'eagle','eagle:'+d,'');
  return C.sort((a,b)=>a.rank-b.rank)[0]||null}
function check(items,today){if(still()||on||Date.now()-LASTP<15000||document.querySelector('#sheet.on,.signin:not([hidden]),#rgTerms:not([hidden])'))return;
  const p=pick(items,today);if(p&&play(p.kind,p.cap)){ST.seen.push(p.key);keep()}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fun]');if(b){const [k,c]=b.dataset.fun.split('|');play(k,c)}});
window.RNGCFUN={play,check,pick};
})();
