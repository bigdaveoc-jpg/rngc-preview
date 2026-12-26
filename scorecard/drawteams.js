/* Randomize after the round (David, Dec 26 2026: "he should hit a button that says randomize ... scrambles it up, and then
   populates it out and gives the score"). Ross's rules, by text that day: two-man teams, each low handicap drawn at random
   with a high one, a named player can sit out, lowest net on each hole is the team's score.
   The club server draws (club_server.py, event_draw) so every phone shows the same teams. This file only reads scores: a team's
   score is worked out from the cards each time, with the same strokes the leaderboard uses. It never writes a score. */
(()=>{
const css=document.createElement('style');css.textContent=`
.dw{margin-top:14px}.dw h2{font-family:var(--display);font-size:30px;font-weight:800;text-transform:uppercase;line-height:1;margin:0}
.dw>p{color:var(--muted);margin:6px 0 0;font-size:15px}
.dw2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 22px;margin:16px 0 4px}
.dw2 h3{font-family:var(--display);font-size:17px;font-weight:700;text-transform:uppercase;color:var(--muted);margin:0;padding-bottom:6px;border-bottom:1px solid var(--line)}
.dwp{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;min-height:48px;border-bottom:1px solid var(--line);text-align:left;font-size:16px;font-weight:600}
.dwp span{min-width:0;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.15}.dwp b{font-family:var(--display);font-size:20px;color:var(--muted)}
.dwo{margin:14px 0 0}.dwo .linkbtn{min-height:44px;font-size:15px}
.dw .btn{margin-top:16px}.dw .btn:disabled{opacity:.55}
.dw .dww{color:#f2b84b;font-size:15px;margin:12px 0 0}body.sun .dw .dww{color:#8a5a00}
.dwl .lrow{grid-template-columns:36px 1fr auto 46px}.dwl .lhead{grid-template-columns:36px 1fr auto 46px}
.dwl .lrow .nm b+b{margin-top:3px}.dwl .lrow .nm i{font-style:normal;font-weight:500;font-size:13px;color:var(--muted);margin-left:5px}
.dwl .spin{color:var(--muted)}.dwl .set{animation:dwset .35s var(--ease)}@keyframes dwset{from{transform:translateY(-8px);opacity:.2}}
.dwq{margin-top:14px;text-align:center}@media (prefers-reduced-motion:reduce){.dwl .set{animation:none}}`;
document.head.appendChild(css);
const D={out:null,busy:false,err:'',spin:0,again:false};
const on=()=>!CASUAL&&SYNC&&F()&&F().entry==='players';
const drawn=()=>{const d=EV().draw,P=PEOPLE();return d&&Array.isArray(d.pairs)&&d.pairs.length&&d.pairs.every(q=>q.length===2&&q.every(i=>P[i]))?d:null};
const field0=()=>TEAMS.flatMap(t=>t.players);
const strokes=p=>Math.round(courseHcp(idx(p.id))*(CFG().hcp?CFG().allow:100)/100);
/* every player's card, once per draw of the page */
function cards(){const m={};for(const t of TEAMS){const r=rawScores(t).raw;for(const p of t.players)m[p.id]=r[p.id]||{}}return m}
function missing(ids){const m=cards(),P=PEOPLE();return ids.map(i=>({n:P[i].name,h:[...Array(18)].map((_,k)=>k+1).filter(h=>m[i][h]==null)})).filter(x=>x.h.length)}
const missTxt=L=>L.slice(0,3).map(x=>`${esc(x.n)}, ${x.h.length>3?x.h.length+' holes':'hole '+x.h.join(', ')}`).join(' · ')+(L.length>3?` · ${L.length-3} more`:'');
/* the teams, best first. A hole counts once both cards have it */
function teams(){const d=drawn();if(!d)return[];const m=cards(),P=PEOPLE(),c=CO();
  const L=d.pairs.map(q=>{const ps=q.map(i=>P[i]),st=ps.map(strokes),net=(k,h)=>{const v=m[q[k]][h];return v==null?null:v-strokesOn(st[k],h)};
    const get=h=>{const a=net(0,h),b=net(1,h);return a==null||b==null?undefined:Math.min(a,b)},hs=[...Array(18)].map((_,i)=>i+1).filter(h=>get(h)!=null);
    const tot=hs.reduce((a,h)=>a+get(h),0);return{q,ps,st,m,net,get,thru:hs.length,tot,tp:tot-hs.reduce((a,h)=>a+c.par[h-1],0)}});
  L.sort((a,b)=>(a.thru?0:1)-(b.thru?0:1)||a.tp-b.tp||b.thru-a.thru);L.forEach((x,i)=>{const p=L[i-1];x.pos=p&&p.thru&&p.tp===x.tp?p.pos:i+1});L.forEach(x=>{x.tie=L.filter(y=>y.thru&&y.pos===x.pos).length>1});return L}
const tab=()=>on()&&!!(drawn()||ADMIN&&CLOSED);
const hc=p=>{const i=idx(p.id);return i<0?'+'+-i:String(i)};

function setupHtml(){const all=field0(),ids=all.map(p=>p.id);D.out=(D.out||[]).filter(i=>ids.includes(i));
  const L=all.filter(p=>!D.out.includes(p.id)).sort((a,b)=>idx(a.id)-idx(b.id)),half=Math.ceil(L.length/2),lo=L.slice(0,half),hi=L.slice(half),odd=L.length%2===1,no=L.filter(p=>p.noh);
  const row=p=>`<button type="button" class="dwp" data-dwout="${p.id}" aria-label="${esc(p.name)}, tap to sit out"><span>${esc(p.name)}</span><b>${p.noh?'-':hc(p)}</b></button>`;
  const miss=missing(L.map(p=>p.id)),bad=L.length<4?'Two-man teams need four players or more':no.length?'Add a handicap for '+no[0].name+' first':odd?'Tap one player to sit out':'';
  return `<section class="dw"><h2>Two-man teams</h2><p>Each low handicap draws a high one. Best net score on each hole counts. Tap a name to sit them out.</p>
   <div class="dw2"><div><h3>Low</h3>${lo.map(row).join('')}</div><div><h3>High</h3>${hi.map(row).join('')}</div></div>
   ${D.out.length?`<p class="dwo muted">Sitting out: ${D.out.map(i=>`<button type="button" class="linkbtn" data-dwin="${i}" aria-label="Put ${esc(PEOPLE()[i].name)} back in">${esc(PEOPLE()[i].name)}</button>`).join(', ')}</p>`:''}
   ${miss.length?`<p class="dww">Scores missing: ${missTxt(miss)}</p>`:''}${D.err?`<p class="dww" role="alert">${esc(D.err)}</p>`:''}
   <button type="button" class="btn block" id="dwGo"${bad||D.busy?' disabled':''}><i class="ph-bold ph-shuffle"></i> ${D.busy?'Drawing...':esc(bad||'Randomize')}</button></section>`}

function boardHtml(){const L=teams(),d=drawn(),P=PEOPLE(),now=Date.now(),spin=D.spin>now,miss=missing(d.pairs.flat()),out=(d.out||[]).filter(i=>P[i]);
  const pool=d.pairs.map(q=>P[q[1]].name);
  const row=(x,i)=>{const settled=!spin;return `<button type="button" class="lrow${settled&&D.fresh?' set':''}${S.me&&x.q.includes(S.me)?' me':''}" data-dwt="${i}"${spin?' disabled':''}${D.fresh?` style="animation-delay:${i*90}ms"`:''}>
    <span class="pos">${spin?'':x.thru?(x.tie?'T':'')+x.pos:'-'}</span>
    <span class="nm"><b>${esc(x.ps[0].name)}<i>${hc(x.ps[0])}</i></b><b class="${spin?'spin':''}">${spin?esc(pool[(i+Math.floor(now/90))%pool.length]):`${esc(x.ps[1].name)}<i>${hc(x.ps[1])}</i>`}</b></span>
    <span class="tp ${spin||!x.thru?'':cls(x.tp)}">${spin||!x.thru?'':toPar(x.tp)}</span><span class="th"><b>${spin||!x.thru?'':x.tot}</b>${!spin&&x.thru&&x.thru<18?'thru '+x.thru:''}</span></button>`};
  const rows=spin?d.pairs.map((q,i)=>row({q,ps:q.map(k=>P[k])},i)):L.map(row);
  return `<section class="dw dwl"><h2>Two-man teams</h2><p>Drawn at random after the round. Best net score on each hole.</p>
   <div class="card lb"><div class="lhead"><span>Pos</span><span>Team</span><span>Net</span><span>Total</span></div>${rows.join('')}</div>
   ${out.length&&!spin?`<p>Sitting out: ${out.map(i=>esc(P[i].name)).join(', ')}</p>`:''}${miss.length&&!spin?`<p class="dww">Scores missing: ${missTxt(miss)}</p>`:''}
   ${ADMIN&&CLOSED&&!spin?`<div class="dwq">${D.again?`<b>Draw new teams?</b><p class="muted" style="margin:4px 0 0">They change on every phone.</p><div class="row2"><button type="button" class="btn" id="dwYes">Draw again</button><button type="button" class="btn ghost" id="dwNo">Keep these</button></div>`:'<button type="button" class="linkbtn" id="dwAgain">Draw again</button>'}</div>`:''}</section>`}

const html=()=>drawn()&&!D.edit?boardHtml():ADMIN&&CLOSED?setupHtml():'';
const redraw=()=>{if(location.hash.startsWith('#/board')){const y=scrollY;board(false);scrollTo(0,y)}};
function spinFor(ms){D.spin=Date.now()+ms;const iv=setInterval(()=>{if(Date.now()>=D.spin){clearInterval(iv);D.spin=0;D.fresh=true;redraw();setTimeout(()=>{D.fresh=false},1500)}else redraw()},110)}
function go(){if(D.busy)return;const d=drawn();D.busy=true;D.err='';redraw();
  fetch(SC_API+'/event/draw',{method:'POST',headers:scAuth().h,cache:'no-store',body:JSON.stringify(Object.assign(scAuth().b,{out:D.out||[]},d?{was:d.at}:{}))})
   .then(r=>r.json().catch(()=>({})).then(j=>r.ok?j:Promise.reject(j.error||j.message||'')))
   .then(j=>{D.busy=false;D.edit=D.again=false;applyField(j.field);scrollTo(0,0);matchMedia('(prefers-reduced-motion:reduce)').matches?redraw():spinFor(2600)})
   .catch(e=>{D.busy=false;D.err=typeof e==='string'&&e||'Could not reach the club server. Try again.';redraw()})}
function sheet(i){const x=teams()[i];if(!x)return;const rows=x.ps.map((p,k)=>({name:first(p.name),get:h=>x.m[x.q[k]][h],k:1}));rows.push({name:'Net best',get:h=>x.get(h),k:1});
  const get=x.ps.map((p,k)=>`${esc(first(p.name))} ${x.st[k]<0?'gives back '+-x.st[k]:'gets '+x.st[k]}`).join(', ');
  $('#sheet').innerHTML=`<div class="grab"></div><div style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0"><b style="font-size:18px">${x.ps.map(p=>esc(p.name)).join(' and ')}</b><div class="muted" style="font-size:14px">Strokes: ${get}</div></div>
   <b class="disp ${x.thru?cls(x.tp):''}" style="font-size:32px;line-height:1">${x.thru?toPar(x.tp):'-'}</b></div><div class="paper" style="padding:0">${paperTable(rows)}</div>
   <button class="btn ghost block" style="margin-top:14px" id="closeSheet">Close</button>`;
  $('#scrim').classList.add('on');$('#sheet').classList.add('on');$('#closeSheet').onclick=closeSheet}
function bind(){const q=(s,f)=>document.querySelectorAll('.dw '+s).forEach(b=>b.onclick=()=>f(b));
  q('[data-dwout]',b=>{D.err='';D.out=(D.out||[]).concat(b.dataset.dwout);redraw()});q('[data-dwin]',b=>{D.out=D.out.filter(i=>i!==b.dataset.dwin);redraw()});
  q('[data-dwt]',b=>sheet(+b.dataset.dwt));q('#dwGo',go);q('#dwAgain',()=>{D.again=true;redraw()});q('#dwNo',()=>{D.again=false;redraw()});
  q('#dwYes',()=>{D.out=(drawn().out||[]).slice();D.again=false;D.edit=true;redraw();scrollTo(0,0)})}
window.RNGCTWOS={tab,html,bind,teams,drawn,on};
})();
