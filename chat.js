/* Messages (David, Dec 25 2026: "it needs to kind of look like how text messages are. So that way it feels good to message within the
   app with the other members"). Works like the texting app on a phone: a list of conversations, newest on top; tap one for the bubbles,
   theirs on the left and yours on the right, with the text box at the bottom. Any member on the app can message any other.
   The sign-in server keeps every message (GET /msg/chats, POST /msg/send, /msg/read, /msg/hide). Club and chapter news lands here
   too, as its own conversation. Leaders keep their tools: join requests, sign-up links and the news form (openCompose in index.html).
   A message to several leaders is shared by them (David, Dec 26 2026): the first answer clears it for all, and each sees every answer.
   Another leader's answer comes with m.team; m.shared = the others will see what I answer.
   MSG.items holds both sides of every conversation, oldest first. */
(function(){
const css=`
#v-messages .mhead{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:14px 0 6px}
#v-messages .mhead h2{margin:0}
.mnew,.mtools{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 14px;border-radius:10px;font-weight:700;font-size:16px}
.mnew{background:var(--silver);color:var(--on-silver)}
.mlist{margin:0 -16px}
.mrow{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr);gap:12px;align-items:center;width:100%;padding:0 16px 0 26px;text-align:left;color:var(--text)}
.mrow .av{width:50px;height:50px;margin:10px 0;flex:none}
.mrow .av i{font-size:24px;color:var(--silver)}
.mrow .mt{min-width:0;padding:11px 0;border-bottom:1px solid var(--line);min-height:71px;align-self:stretch}
.mrow:last-child .mt{border-bottom:0}
.mrow .ml{display:flex;justify-content:space-between;align-items:baseline;gap:10px}
.mrow b{font-size:17px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.mrow time{flex:none;color:var(--muted);font-size:14px}
.mrow p{margin:2px 0 0;color:var(--muted);font-size:15px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.mrow.unread::before{content:"";position:absolute;left:9px;top:50%;width:10px;height:10px;margin-top:-5px;border-radius:50%;background:#4b9bff}
.mrow.unread p{color:var(--text);font-weight:600}
.mrow:active{background:rgba(255,255,255,.05)}
.mrow:focus-visible,.chat button:focus-visible,.chat a:focus-visible,.mnew:focus-visible{outline:2px solid var(--silver);outline-offset:-2px}
.mquiet{display:block;min-height:44px;margin:8px auto 0;padding:0 12px;color:var(--muted);font-size:15px;font-weight:600;text-decoration:underline}
.mnudge{display:flex;align-items:center;gap:12px;margin:4px 0 8px;padding:10px 14px}
.mnudge span{flex:1;min-width:0;font-size:15px;line-height:1.3}
.mempty{padding:34px 10px;text-align:center;color:var(--muted)}.mempty i{display:block;font-size:44px;margin-bottom:8px;color:var(--silver-2)}.mempty p{margin:0 0 14px;font-size:16px}
/* one conversation: the whole screen above the menu; the menu steps aside only while the keyboard is up */
.chat{position:fixed;z-index:38;left:0;right:0;top:0;bottom:calc(63px + max(8px,env(safe-area-inset-bottom)));display:none;flex-direction:column;background:var(--bg);outline:0}
.chat.on{display:flex}
body.kb .chat.on{z-index:45;bottom:auto}
.chat header{flex:none;display:flex;align-items:center;gap:4px;padding:calc(6px + env(safe-area-inset-top)) 6px 6px;background:var(--bg-2);border-bottom:1px solid var(--line)}
.cb{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:10px;color:var(--silver);font-size:22px}
.chat .cwho{flex:1;min-width:0;display:flex;align-items:center;gap:10px;min-height:44px;text-align:left;color:var(--text)}
.chat .cwho .av{width:38px;height:38px;font-size:14px;flex:none}.chat .cwho .av i{font-size:19px;color:var(--silver)}
.chat .cwho b{display:block;font-size:18px;font-weight:700;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.chat .cwho small{display:block;color:var(--muted);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.chat .cwho>span:last-child{min-width:0}
.clog{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:12px 12px 14px;display:flex;flex-direction:column}
.clog>:first-child{margin-top:auto}
.cday{align-self:center;margin:16px 0 8px;color:var(--muted);font-size:13px;font-weight:600}
.cby{margin:10px 0 3px 13px;color:var(--muted);font-size:13px;font-weight:600}
.bub{align-self:flex-start;max-width:80%;margin-top:3px;padding:9px 13px;border-radius:14px;background:#262b33;color:#f3f5f8;font-size:17px;line-height:1.32;white-space:pre-wrap;overflow-wrap:anywhere;-webkit-user-select:text;user-select:text}
.bub.me{align-self:flex-end;background:var(--silver);color:var(--on-silver)}
.bub.last{border-bottom-left-radius:3px;margin-bottom:7px}.bub.me.last{border-bottom-left-radius:14px;border-bottom-right-radius:3px}
.bub b{display:block;margin-bottom:3px}
.bub a{color:inherit;text-decoration:underline}
.bub.wait{opacity:.65}
.cst{align-self:flex-end;margin:-3px 3px 4px;color:var(--muted);font-size:13px;font-weight:600}
.cst.l{align-self:flex-start;margin-left:13px}
button.cst{min-height:44px;margin-top:-6px;color:#ff9a9d;text-decoration:underline}
.cinfo2{align-self:stretch;margin:12px 0 4px;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--panel);font-size:15px;line-height:1.4}
.cinfo2 .acts{margin-top:10px}.cinfo2 a{color:inherit}
.cbox{flex:none;display:flex;align-items:flex-end;gap:8px;padding:8px 10px;background:var(--bg-2);border-top:1px solid var(--line)}
.cbox textarea{flex:1;min-width:0;height:44px;max-height:132px;padding:10px 13px;border:1px solid rgba(var(--silver-rgb,213,218,225),.45);border-radius:12px;background:var(--panel);color:var(--text);font:400 17px/22px var(--body);resize:none;overflow-y:auto}
.cbox textarea::placeholder{color:var(--muted)}
.cbox button.csend{flex:none;display:grid;place-items:center;width:46px;height:44px;border-radius:12px;background:var(--silver);color:var(--on-silver);font-size:21px}
.cbox button.csend:disabled{background:var(--panel-2);color:var(--muted)}
.cbox .btn{flex:1}
.cnote{flex:none;margin:0;padding:8px 14px 0;background:var(--bg-2);color:var(--muted);font-size:14px}
.cto{flex:none;padding:10px 12px;background:var(--bg-2);border-bottom:1px solid var(--line)}.cto label{margin:0 0 6px}
.cpick{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:4px 0 14px}
.cpick .mlist{margin:0}.cpick .mrow{padding-left:16px}.cpick .mrow .av{width:42px;height:42px;margin:8px 0}.cpick .mrow .mt{min-height:58px;padding:9px 0}
.cpick .mrow p{font-size:14px}
body.chat-on #rgSugBtn{display:none!important}
@media (min-width:1000px){
  #v-messages.view{padding-left:28px}#v-messages .mwrap{max-width:370px}
  .chat{left:704px;bottom:0;z-index:20;border-left:1px solid var(--line)}
  .clog{padding:16px 24px}.bub{max-width:62%}
}
body.sun .bub{background:#e4e8ee;color:#12161c}body.sun .bub.me{background:#1c222b;color:#fff}
@media (prefers-reduced-motion:no-preference){.bub.new{animation:bubIn .18s ease}@keyframes bubIn{from{opacity:0;transform:translateY(6px)}}}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

const box=document.createElement('div');box.className='chat';box.id='chat';box.setAttribute('role','dialog');document.querySelector('.app').appendChild(box);
const PHONE=()=>innerWidth<1000,v=()=>document.getElementById('v-messages');
const C={open:null,draft:{},last:0,old:false,busy:false,gone:false,seen:new Set()};   /* old = the server hasn't got /msg/chats yet: received messages only, replies still work */
const firstOf=n=>String(n||'').split(' ')[0];
const lead=()=>!!MSG.perm&&(MSG.perm.role!=='member'||(MSG.perm.leads||[]).length>0);
const mem=pid=>pid&&(DIR.items||[]).find(x=>x.id===pid);
const link=t=>esc(t).replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)"'&]/g,u=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);

/* ---------- the server ---------- */
const CAST=/(^Whole club|^Chapter presidents| chapter)$/;
const fromOld=m=>({id:m.id,n:+String(m.id).replace(/\D/g,'')||0,ts:m.ts,by:m.from,byPid:m.pid,pid:CAST.test(m.label)?'':m.pid||'',me:false,subject:m.subject,body:m.body,label:m.label,read:m.read,gone:m.dismissed,
  join:m.join,contact:m.contact,outside:m.outside,replied:m.replied,name:CAST.test(m.label)?m.label:m.outside?m.contact.name:m.from,
  key:CAST.test(m.label)?'c:'+m.label:m.outside?'x:'+m.contact.email:m.pid?'p:'+m.pid:'s:'+m.from});
async function load(quiet,full){
  const t=authTok();if(!t||C.busy)return;C.busy=true;
  try{
    const since=full===false&&MSG.items?C.last:0;let r;
    if(!C.old)try{r=await authCall('/msg/chats'+(since?'?since='+since:''),null,t)}catch(e){if(e.status!==404)throw e;C.old=true}
    if(C.old)r={items:(await authCall('/msg/inbox',null,t)).items.map(fromOld).reverse(),last:0};
    if(authTok()!==t)return;   /* signed out or switched while it loaded */
    const wait=(MSG.items||[]).filter(m=>m.wait||m.fail||C.old&&m.mine),had=new Set((MSG.items||[]).map(m=>m.id));
    const got=r.items.map(m=>{m.from=m.by;if(C.seen.has(m.id))m.read=true;if(MSG.items&&!had.has(m.id))m.fresh=true;return m}),ids=new Set(got.map(m=>m.id));
    MSG.items=(since?[...(MSG.items||[]).filter(m=>!ids.has(m.id)&&!m.wait&&!m.fail),...got]:got).concat(wait.filter(m=>!ids.has(m.id)));
    const done=new Set();r.items.forEach(m=>m.team&&m.team.clear.forEach(i=>done.add(i)));if(done.size)MSG.items.forEach(m=>{if(done.has(m.id))m.read=true});
    if(C.old)MSG.items.sort((a,b)=>a.ts-b.ts);
    if(r.last)C.last=r.last;C.err='';
    if(!MSG.perm)MSG.perm=await authCall('/msg/people',null,t);
  }catch(e){if(!quiet||!MSG.items)C.err=e.message||'Could not load your messages.'}
  finally{C.busy=false}
  count();draw()}
function count(){MSG.unread=(MSG.items||[]).filter(m=>!m.read&&!m.gone).length;renderSubnav()}
function convs(){const by=new Map();
  for(const m of MSG.items||[]){let c=by.get(m.key);if(!c)by.set(m.key,c={key:m.key,rows:[],unread:0});c.rows.push(m);c.name=m.name;if(m.pid)c.pid=m.pid;if(!m.read)c.unread++}
  return [...by.values()].map(c=>{c.last=c.rows[c.rows.length-1];c.gone=c.rows.every(m=>m.gone);return c}).sort((a,b)=>b.last.ts-a.last.ts||b.last.n-a.last.n)}
const conv=k=>convs().find(c=>c.key===k);

/* ---------- the list ---------- */
const at=ts=>new Date(ts*1000),days=d=>{const z=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate());return Math.round((z(new Date())-z(d))/864e5)};
const clock=d=>d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
const when=ts=>{const d=at(ts),n=days(d);return n<=0?clock(d):n===1?'Yesterday':n<7?d.toLocaleDateString([],{weekday:'long'}):d.toLocaleDateString([],{month:'numeric',day:'numeric',year:'2-digit'})};
const stamp=ts=>{const d=at(ts),n=days(d);return (n<=0?'Today':n===1?'Yesterday':n<7?d.toLocaleDateString([],{weekday:'long'}):d.toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'}))+' '+clock(d)};
const ICON={c:'megaphone',l:'users-three',r:'flag',g:'users'};
const face=(key,name,pid)=>ICON[key[0]]?`<span class="av"><i class="ph-fill ph-${ICON[key[0]]}"></i></span>`:avOf(Object.assign({name},mem(pid)||{},{hof:null}));
const plain=s=>/^(re:|message from |reply$)/i.test(s||'')?'':s||'';   /* a subject only shows when it says something */
/* a form from the club site: the name, email and phone show in the card under it, so the bubble keeps just their words */
const words=m=>{if(!m.outside)return m.body;const t=m.body.replace(/^(Name|Email|Phone): .*\n?/gm,'').replace(/\n*Sent from the club site without signing in.*$/s,'').trim();return t||m.body};
const peek=m=>(m.me?'You: ':m.team||/^(c:|leaders)/.test(m.key)?firstOf(m.by)+': ':'')+(plain(m.subject)?plain(m.subject)+'. ':'')+words(m);
function show(){C.gone=false;if(!DIR.items)loadDir();draw();load(true)}
function draw(){if(S.tab==='messages'&&!locked('messages'))list();if(C.open)thread()}
function list(){
  const el=v();if(!MSG.items){el.innerHTML=`<div class="mwrap"><div class="mhead"><h2 class="sec">Messages</h2></div>${C.err?`<p class="meta">${esc(C.err)}</p><button class="btn" data-mload>Try again</button>`:'<p class="meta">Loading your messages...</p>'}</div>`;return}
  const all=convs(),put=all.filter(c=>c.gone),L=C.gone&&put.length?put:all.filter(c=>!c.gone);if(!put.length)C.gone=false;
  const html=`<div class="mwrap"><div class="mhead"><h2 class="sec">${C.gone?'Put away':'Messages'}</h2>${C.gone?'<button class="mtools" data-mgone="0">Back</button>':'<button class="mnew" data-mnew><i class="ph-bold ph-pencil-simple-line"></i> New</button>'}</div>
   ${C.gone?'':nudge()}
   ${L.length?`<div class="mlist">${L.map(c=>`<button class="mrow${c.unread&&!c.gone?' unread':''}" data-chat="${esc(c.key)}">${face(c.key,c.name,c.pid)}<span class="mt"><span class="ml"><b>${esc(c.name)}</b><time>${when(c.last.ts)}</time></span><p>${esc(peek(c.last).slice(0,160))}</p></span>${c.unread&&!c.gone?'<span class="sr">New</span>':''}</button>`).join('')}</div>`
    :'<div class="mempty"><i class="ph-fill ph-chat-text"></i><p>No messages yet. Say hi to another member.</p><button class="btn" data-mnew>Start a message</button></div>'}
   ${!C.gone&&put.length?`<button class="mquiet" data-mgone="1">Put away (${put.length})</button>`:''}</div>`;
  if(el.dataset.h===html&&el.firstElementChild)return;const y=el.scrollTop,f=el.contains(document.activeElement)&&document.activeElement.dataset.chat;
  el.innerHTML=html;el.dataset.h=html;el.scrollTop=y;if(f){const b=[...el.querySelectorAll('[data-chat]')].find(x=>x.dataset.chat===f);if(b)b.focus({preventScroll:true})}}
/* alerts off on this phone: one line that opens the alert switch. Gone once it's on, or after "No thanks". */
function nudge(){let p={};try{p=JSON.parse(localStorage.getItem('rngc-alerts')||'{}');if(localStorage.getItem('rngc-msg-nudge-off'))return ''}catch(e){}
  if(p.on&&p.msgs!==false)return '';
  return '<div class="card mnudge"><span>Get a ping when a message lands.</span><button class="btn small" type="button" data-rl="alerts">Turn on</button><button class="cb" type="button" data-mnudgeoff aria-label="No thanks"><i class="ph-bold ph-x"></i></button></div>'}

/* ---------- one conversation ---------- */
function open(key,o){
  C.open=Object.assign({key},o||{});C.pick=false;C.html='';if(!DIR.items)loadDir();
  box.setAttribute('aria-label','Conversation');box.innerHTML='';box.classList.add('on');document.body.classList.add('chat-on');if(PHONE())popOn(box,shut);thread(true);load(true)}
function shut(){if(!box.classList.contains('on'))return;keep();const k=C.open&&C.open.key;C.open=null;C.pick=false;box.classList.remove('on');document.body.classList.remove('chat-on','kb');box.style.cssText='';box.innerHTML='';popOff(box);
  if(S.tab==='messages')list();const b=k&&[...v().querySelectorAll('[data-chat]')].find(x=>x.dataset.chat===k);if(b)b.focus({preventScroll:true})}
const keep=()=>{const t=box.querySelector('textarea');if(t&&C.open)C.draft[C.open.key]=t.value};
/* who gets what I type here: {to} for the server, or null when this one isn't answered in the box */
function target(c){const k=C.open.key;
  if(k==='leaders')return {to:{type:'leaders'},ph:'Message your club leaders'};
  if(k[0]==='p'){const pid=k.slice(2),m=mem(pid);if(m&&m.app===false)return null;
    if(C.old){const l=c&&[...c.rows].reverse().find(x=>!x.me&&x.id[0]==='m');return l?{to:{type:'reply',msg:l.id},ph:'Message '+firstOf(c.name)}:null}
    return {to:{type:'dm',id:pid},ph:'Message '+firstOf(C.open.name)}}
  if(k[0]==='x'){const l=c&&[...c.rows].reverse().find(x=>x.outside);return l?{to:{type:'reply',msg:l.id},ph:(l.contact.onList?'Message ':'Email ')+firstOf(c.name),mail:!l.contact.onList,subject:'Re: '+(plain(l.subject)||'your message')}:null}
  return null}
function side(c){const k=C.open.key;   /* under the name */
  if(k==='leaders')return 'Your chapter president and the club';
  if(k[0]==='c')return 'Club news';if(k[0]==='r')return 'Reports';if(k[0]==='x')return 'From the club site';if(k[0]==='g')return 'Each got it on their own';
  const m=mem(k.slice(2));return m?chapLine(m)+(roleTag(m)?', '+roleTag(m).toLowerCase():''):''}
const team=c=>!!c&&c.rows.some(m=>m.team);
/* what I type goes back to a message the other leaders got too, so they will see it */
const shared=c=>{const l=c&&[...c.rows].reverse().find(m=>!m.me&&!m.team);return !!l&&!!l.shared};
function rowsHTML(c){let h='',prev=null;const L=c?c.rows:[],many=team(c);
  L.forEach((m,i)=>{const nx=L[i+1],gap=!prev||m.ts-prev.ts>3600,same=prev&&!gap&&prev.me===m.me&&prev.by===m.by;
    const lastOf=!nx||nx.me!==m.me||nx.by!==m.by||nx.ts-m.ts>3600;
    if(gap)h+=`<div class="cday">${stamp(m.ts)}</div>`;
    if(!m.me&&!same&&(many||/^(c:|leaders)/.test(m.key)))h+=`<div class="cby">${esc(m.by)}</div>`;
    const s=plain(m.subject);
    h+=`<div class="bub${m.me?' me':''}${lastOf?' last':''}${m.wait?' wait':''}${m.fresh?' new':''}"><span class="sr">${m.me?'You':esc(firstOf(m.by))}, ${clock(at(m.ts))}: </span>${s&&s!==m.body?`<b>${esc(s)}</b>`:''}${link(words(m))}</div>`;m.fresh=false;
    if(m.fail)h+=`<button type="button" class="cst" data-cretry="${esc(m.id)}">${esc(m.fail)} Tap to try again.</button>`;
    else if(m.wait)h+='<div class="cst">Sending</div>';
    else if(m.me&&i===L.length-1)h+=`<div class="cst">${m.sent?`Sent to ${m.sent.n>1?m.sent.n+' members':firstOf(c.name)}${m.sent.emailed?', emailed too':''}`:'Sent'}</div>`;
    if(!m.me&&!many&&m.replied&&m.replied.by!==firstOf((S.authMe||{}).name))h+=`<div class="cst l">Answered by ${esc(m.replied.by)}</div>`;
    prev=m});
  const w=c&&[...c.rows].reverse().find(x=>x.contact);   /* leaders: somebody who isn't set up yet */
  if(w&&(w.outside||!w.contact.setUp)){const p=w.contact,f=esc(firstOf(p.name)),tel=(p.phone||'').replace(/[^0-9+]/g,'');
    h+=`<div class="cinfo2">${p.onList?(p.setUp?`This came from the club site without signing in. ${f}'s email is on the club list.`:`${f} is on the club list but not on the app yet.`):`<b>${f} isn't a member yet.</b>`}<br><a href="mailto:${esc(p.email)}">${esc(p.email)}</a>${tel?` · <a href="tel:${esc(tel)}">${esc(p.phone)}</a>`:''}
     <div class="acts">${p.onList?'':`<button class="btn small" data-msgadd="${esc(w.id)}">Add as a member</button>`}${p.onList&&!p.setUp?`<button class="btn small" data-msglink="${esc(p.id)}">Email a sign-up link</button>`:''}${tel?`<a class="btn small ghost" href="sms:${esc(tel)}">Text ${f}</a>`:''}</div></div>`}
  return h}
function thread(first){
  const c=conv(C.open.key),name=c?c.name:C.open.name||'Message';C.open.name=name;
  const tg=target(c),k=C.open.key,pid=k[0]==='p'?k.slice(2):'';
  if(!box.querySelector('.clog')){
    box.innerHTML=`<header><button type="button" class="cb" data-cback aria-label="Back to messages"><i class="ph-bold ph-caret-left"></i></button>
     <${pid?'button type="button" data-dm="'+esc(pid)+'"':'div'} class="cwho"></${pid?'button':'div'}>${c?'<button type="button" class="cb" data-cmore aria-label="More"><i class="ph-bold ph-dots-three"></i></button>':''}</header>
     <div class="clog" role="log" aria-live="polite" aria-label="Messages"></div><div class="cfoot"></div>`;C.html=C.foot=''}
  box.querySelector('.cwho').innerHTML=`${face(k,name,pid)}<span><b>${esc(name)}</b><small>${esc(side(c))}</small></span>`;
  const log=box.querySelector('.clog'),low=first||log.scrollHeight-log.scrollTop-log.clientHeight<80;
  const h=rowsHTML(c)||(C.busy&&!MSG.items?'':`<p class="mempty"><span>${tg?'This is the start of your messages with '+esc(k==='leaders'?'the club leaders':firstOf(name))+'.':''}</span></p>`);
  if(h!==C.html){log.innerHTML=h;C.html=h.replace(/ new"/g,'"')}
  /* the box, kept as is while typing */
  const from=c&&[...c.rows].reverse().find(x=>!x.me&&!x.team&&x.byPid),sh=!!tg&&shared(c),f=tg?'box'+(sh?1:0):'none:'+(from?from.byPid:'')+(lead()?1:0)+(mem(pid)?1:0);
  if(f!==C.foot){C.foot=f;keep();const ft=box.querySelector('.cfoot');
    ft.innerHTML=tg?`${tg.mail?`<p class="cnote">Goes to ${esc(firstOf(name))} by email. The answer comes to your email.</p>`:''}${sh?'<p class="cnote">The other leaders see your answer too.</p>':''}<form class="cbox"><textarea rows="1" maxlength="2000" aria-label="${esc(tg.ph)}" placeholder="${esc(tg.ph)}" enterkeyhint="send"></textarea><button class="csend" type="submit" aria-label="Send" disabled><i class="ph-bold ph-arrow-up"></i></button></form>`
     :k[0]==='p'?`<div class="cbox"><p class="meta" style="margin:8px 4px">${C.old&&!lead()?'For now you can write to your club leaders.':esc(firstOf(name))+' isn\'t on the app yet.'}</p>${lead()?`<button type="button" class="btn" data-cmail="${esc(pid)}">Email instead</button>`:''}</div>`
     :`<div class="cbox">${from?`<button type="button" class="btn ghost" data-cto="${esc(from.byPid)}">Message ${esc(firstOf(from.by))}</button>`:''}${k[0]==='c'&&lead()?'<button type="button" class="btn" data-cnews>Send news</button>':''}</div>`;
    const t=ft.querySelector('textarea');if(t){t.value=C.draft[k]||'';fitBox(t);if(!PHONE()||first&&!c)t.focus({preventScroll:true})}}
  if(low)log.scrollTop=log.scrollHeight;
  read(c)}
function read(c){const ids=c&&!document.hidden?c.rows.filter(m=>!m.read).map(m=>m.id):[];if(!ids.length)return;
  c.rows.forEach(m=>{m.read=true;C.seen.add(m.id)});count();if(S.tab==='messages')list();
  const t=authTok(),bad=()=>ids.forEach(i=>C.seen.delete(i));
  if(C.old)ids.forEach(id=>authCall('/msg/read',{id},t).catch(()=>{}));else authCall('/msg/read',{ids},t).catch(bad)}
function fitBox(t){t.style.height='44px';t.style.height=Math.min(132,Math.max(44,t.scrollHeight+2))+'px';const b=box.querySelector('.csend');if(b)b.disabled=!t.value.trim()}

/* ---------- sending: the bubble shows at once ---------- */
let tmp=0;
function send(body){const c=conv(C.open.key),tg=target(c);if(!tg)return;
  const m={id:'new'+(++tmp),n:1e9+tmp,ts:Math.floor(Date.now()/1000),key:C.open.key,name:C.open.name,pid:C.open.key[0]==='p'?C.open.key.slice(2):'',me:true,by:(S.authMe||{}).name||'',subject:'',body,read:true,wait:true,mine:true,fresh:true,tg};
  (MSG.items=MSG.items||[]).push(m);C.draft[C.open.key]='';const log=box.querySelector('.clog');thread();if(log)log.scrollTop=log.scrollHeight;out(m)}
async function out(m){m.wait=true;m.fail='';const t=authTok();
  try{const r=await authCall('/msg/send',{to:m.tg.to,body:m.body,subject:m.tg.subject||(m.tg.to.type==='dm'?'':'Message from '+((S.authMe||{}).name||'a member')),email:!!m.tg.mail},t);
    m.wait=false;if(r.id){m.id=r.id;m.n=+r.id.slice(1);MSG.items=MSG.items.filter(x=>x===m||x.id!==m.id)}
    if(C.open&&C.open.key===m.key){C.html='';thread()}
    if(!C.old&&!r.id){MSG.items=MSG.items.filter(x=>x!==m);load(true)}else if(!C.old)load(true,false)}
  catch(e){m.wait=false;m.fail=e.status?e.message:'Not sent.';if(C.open&&C.open.key===m.key)thread();else toast('A message didn\'t send. Open it to try again.')}}

/* ---------- new message: To, then the name ---------- */
async function pick(){keep();C.open=null;C.pick=true;box.innerHTML=`<header><button type="button" class="cb" data-cback aria-label="Back to messages"><i class="ph-bold ph-caret-left"></i></button><div class="cwho"><span><b>New message</b></span></div></header>
   <div class="cto"><label for="cTo">To</label><input class="field" id="cTo" placeholder="Type a name" autocomplete="off" autocapitalize="words"></div><div class="cpick"></div>`;
  box.setAttribute('aria-label','New message');box.classList.add('on');document.body.classList.add('chat-on');if(PHONE())popOn(box,shut);
  names();$('#cTo').addEventListener('input',names);if(!PHONE())$('#cTo').focus();if(!DIR.items){await loadDir();names()}}
function names(){const el=box.querySelector('.cpick');if(!el||!C.pick)return;const q=$('#cTo').value.trim().toLowerCase(),ld=lead();
  const row=(d,av,b,s)=>`<button type="button" class="mrow" ${d}>${av}<span class="mt"><span class="ml"><b>${esc(b)}</b></span><p>${esc(s)}</p></span></button>`;
  const P=(C.old&&!ld?[]:DIR.items||[]).filter(m=>!m.me&&m.status!=='suspended'&&(m.app!==false||ld)&&(!q||m.name.toLowerCase().includes(q))).sort((a,b)=>(b.app!==false)-(a.app!==false)||a.name.localeCompare(b.name));
  el.innerHTML='<div class="mlist">'+(q?'':(ld?row('data-cnews',face('c:','',''),'Club or chapter news','Goes to everyone at once'):'')+row('data-chat="leaders"',face('leaders','',''),'Club leaders','Your chapter president'))
   +(DIR.items?P.map(m=>row(`data-cto="${esc(m.id)}"`,avOf(Object.assign({},m,{hof:null})),m.name,chapLine(m)+(m.app===false?', not on the app yet':''))).join(''):'<p class="meta" style="padding:12px 16px">Loading names...</p>')
   +(DIR.items&&!P.length&&q?'<p class="meta" style="padding:12px 16px">Nobody by that name is on the app.</p>':'')+(ld&&!q?'<div class="acts" style="padding:14px 16px"><button type="button" class="btn ghost small" data-connadd="1">Add a member</button><button type="button" class="btn ghost small" id="msgLink">Send a sign-up link</button></div>':'')+'</div>'}
/* open the conversation with this member, from anywhere in the app */
function to(pid,name){const m=mem(pid)||{};if(S.tab!=='messages')setTab('messages');open('p:'+pid,{name:m.name||name||'Member'})}
function news(o){shut();setTimeout(()=>openCompose(o),330)}

/* ---------- more: report, block, put away ---------- */
function more(){const c=conv(C.open.key);if(!c)return;const m=[...c.rows].reverse().find(x=>!x.me&&!x.team&&x.byPid),gone=c.gone;
  openSheet(`<h3>${esc(c.name)}</h3><button type="button" class="btn full ghost" id="cAway">${gone?'Bring it back':'Put this away'}</button>
   ${m?'<button type="button" class="btn full ghost danger" id="cRpt"><i class="ph-bold ph-flag"></i> Report or block</button>':''}<button type="button" class="btn full ghost" data-zoomclose>Cancel</button>`);
  $('#cAway').addEventListener('click',()=>{closeSheet();away(c,!gone)});
  if(m)$('#cRpt').addEventListener('click',()=>{closeSheet();setTimeout(()=>openMore('message',m.id,m.byPid,m.by),330)})}
function toastUndo(t,fn){toast(t);const el=$('#toast');if(!el)return;clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('on'),5000);
  const b=document.createElement('button');b.type='button';b.textContent='Undo';b.style.cssText='margin-left:12px;background:none;border:0;color:inherit;font:inherit;font-weight:700;text-decoration:underline;cursor:pointer;pointer-events:auto';
  b.addEventListener('click',()=>{b.remove();el.classList.remove('on');fn()});el.appendChild(b)}
async function away(c,on){const t=authTok();
  try{if(C.old)for(const m of c.rows.filter(x=>!x.me))await authCall('/msg/dismiss',on?{id:m.id}:{id:m.id,undo:1},t);else await authCall('/msg/hide',on?{key:c.key}:{key:c.key,undo:1},t)}
  catch(e){toast(e.message);return}
  c.rows.forEach(m=>{m.gone=on;m.read=true});count();if(on)shut();draw();on?toastUndo('Put away',()=>away(c,false)):toast('Back in Messages')}

/* ---------- taps ---------- */
document.addEventListener('click',e=>{const q=s=>e.target.closest(s);let b;
  if(q('[data-cback]')){shut();return}
  if(q('[data-mnew]')){pick();return}
  if(b=q('[data-chat]')){const k=b.dataset.chat,c=conv(k);open(k,{name:c?c.name:'Club leaders'});return}
  if(b=q('[data-cto]')){const m=mem(b.dataset.cto);if(C.pick&&m&&m.app===false&&lead()){news({person:m.id});return}to(b.dataset.cto);return}
  if(q('[data-msgleaders]')){setTab('messages');open('leaders',{name:'Club leaders'});return}
  if(q('[data-cnews]')){const k=C.open?C.open.key:'',ch=(k.match(/^c:(.+) chapter$/)||[])[1];news(ch?{to:'chapter:'+ch}:{});return}
  if(b=q('[data-cmail]')){news({person:b.dataset.cmail});return}
  if(q('[data-cmore]')){more();return}
  if(b=q('[data-cretry]')){const m=(MSG.items||[]).find(x=>x.id===b.dataset.cretry);if(m){m.fail='';m.wait=true;thread();out(m)}return}
  if(b=q('[data-mgone]')){C.gone=b.dataset.mgone==='1';list();v().scrollTop=0;return}
  if(q('[data-mload]')){C.err='';list();load();return}
  if(q('[data-mnudgeoff]')){try{localStorage.setItem('rngc-msg-nudge-off','1')}catch(x){}list();return}
  if(q('#msgLink'))shut()});
box.addEventListener('input',e=>{if(e.target.tagName==='TEXTAREA')fitBox(e.target)});
box.addEventListener('submit',e=>{e.preventDefault();const t=box.querySelector('.cbox textarea'),x=t&&t.value.trim();if(!x)return;t.value='';fitBox(t);t.focus({preventScroll:true});send(x)});
box.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.target.tagName==='TEXTAREA'&&matchMedia('(hover:hover) and (pointer:fine)').matches){e.preventDefault();box.querySelector('form').requestSubmit()}});
box.addEventListener('pointerdown',e=>{if(e.target.closest('.csend'))e.preventDefault()});   /* the keyboard stays up after Send, like a text */

/* the keyboard: the conversation takes exactly the space above it */
const vv=window.visualViewport;
function kb(){if(!box.classList.contains('on'))return;const a=document.activeElement,typing=PHONE()&&box.contains(a)&&/^(TEXTAREA|INPUT)$/.test(a.tagName),up=typing&&vv&&(innerHeight-vv.height>120||innerHeight<C.tall-120);
  document.body.classList.toggle('kb',!!up);box.style.top=up?vv.offsetTop+'px':'';box.style.height=up?vv.height+'px':'';
  const log=box.querySelector('.clog');if(up&&log&&!C.kb)log.scrollTop=log.scrollHeight;C.kb=up}
C.tall=innerHeight;addEventListener('orientationchange',()=>setTimeout(()=>{C.tall=innerHeight},500));
if(vv){vv.addEventListener('resize',kb);vv.addEventListener('scroll',kb)}
box.addEventListener('focusin',()=>setTimeout(kb,60));box.addEventListener('focusout',()=>setTimeout(kb,60));

/* new ones come in on their own: every 4 seconds in an open conversation, 15 on the list, a minute anywhere else */
let tick=0;setInterval(()=>{if(!authTok()||document.hidden)return;tick+=4;
  if(tick%60===0)load(true);else if(C.open)load(true,false);else if(S.tab==='messages'&&tick%16===0)load(true,false)},4000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&authTok())load(true)});
window.RNGCCHAT={load,draw,show,to,open,leave:t=>{if(t!=='messages'||PHONE())shut()},C};
if(authTok())load(true);hashGo();
})();
