/* Full-screen photo map for a hole (David, Dec 3 2026, after the HardPan comparison and the approved mockup).
   Replaces the old tap-to-measure view (bigHole in index.html). Real aerial photo (USGS, public domain), turned so you
   play up the screen. Drag to aim, live front/center/back, zooms in as you walk, sand and water carries, wind from
   weather.js, club from My bag, ball marks from balls.js, scoring without leaving the map. Loads after bag.js.
   All positions are the hole map's own meters: tee at 0,0, green up the screen (negative y). */
(function(){
'use strict';
const PHOTO='https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage';
const NS='http://www.w3.org/2000/svg',Q=s=>document.querySelector(s),R=Math.round;
let cur=null;   /* the open map */
/* The sharp photo server is slow (6-25 s) but its answers can be kept, so each photo is saved on the phone (last 80) and
   the next hole's is fetched ahead. Until it lands, the ready-made map tiles (fast, coarser) show. */
const STORE='rngc-photos',TILE='https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/16/';
const busy=new Map();
function fetchPhoto(url){if(busy.has(url))return busy.get(url);
  const p=(async()=>{let c=null;try{c=await caches.open(STORE)}catch(e){}
    if(c){const h=await c.match(url);if(h)return h.blob()}
    const r=await fetch(url);if(!r.ok||!/^image/.test(r.headers.get('content-type')||''))throw new Error('photo '+r.status);
    if(c)try{await c.put(url,r.clone());const ks=await c.keys();for(const k of ks.slice(0,Math.max(0,ks.length-80)))c.delete(k)}catch(e){}
    return r.blob()})().finally(()=>busy.delete(url));
  busy.set(url,p);return p}

/* how the map's turned frame lines up with north: same math as holeLocal */
function turn(m){const[ta,tn]=m.tc,kx=111320*Math.cos(ta*Math.PI/180),ky=110540,G=m.greenAt;
  const gx=(m.gc[1]-tn)*kx,gy=(m.gc[0]-ta)*ky,phi=Math.atan2(-G[1],G[0])-Math.atan2(gy,gx);return{ta,tn,kx,ky,c:Math.cos(phi),s:Math.sin(phi)}}
/* a north-up photo covering a box of the turned map; max = longest side in dots, res = meters a dot */
function photo(m,[x,y,w,h],res,max){const t=turn(m),cs=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([X,Y])=>[X*t.c-Y*t.s,-X*t.s-Y*t.c]);
  const W=Math.min(...cs.map(q=>q[0])),E=Math.max(...cs.map(q=>q[0])),S=Math.min(...cs.map(q=>q[1])),N=Math.max(...cs.map(q=>q[1]));
  const k=Math.max(res,(E-W)/max,(N-S)/max),f=v=>v.toFixed(6),bb=[f(t.tn+W/t.kx),f(t.ta+S/t.ky),f(t.tn+E/t.kx),f(t.ta+N/t.ky)].join(',');
  return{url:`${PHOTO}?bbox=${bb}&bboxSR=4326&imageSR=4326&size=${R((E-W)/k)},${R((N-S)/k)}&format=jpg&bandIds=0,1,2&interpolation=RSP_CubicConvolution&f=image`,
    W,N,w:E-W,h:N-S,tf:`matrix(${t.c} ${-t.s} ${t.s} ${t.c} 0 0)`}}
const linePts=m=>m.line.split(' ').map(p=>p.split(',').map(Number));
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])*YD;
function inside(p,poly){let r=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const[a,b]=poly[i],[e,f]=poly[j];if((b>p[1])!==(f>p[1])&&p[0]<(e-a)*(p[1]-b)/(f-b)+a)r=!r}return r}
/* first and last yard of green on the line from here through the middle */
function edges(from,G,poly){const d=Math.hypot(G[0]-from[0],G[1]-from[1])||.01,u=[(G[0]-from[0])/d,(G[1]-from[1])/d];let f=null,b=null;
  for(let t=Math.max(0,d-60);t<=d+60;t+=.5)if(inside([from[0]+u[0]*t,from[1]+u[1]*t],poly)){if(f==null)f=t;b=t}
  if(f==null)f=b=d;return{f,b,fp:[from[0]+u[0]*f,from[1]+u[1]*f],bp:[from[0]+u[0]*b,from[1]+u[1]*b]}}
/* the spot so many yards along the hole's line */
function along(pts,yds){let n=yds/YD;for(let i=1;i<pts.length;i++){const L=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
  if(n<=L)return[pts[i-1][0]+(pts[i][0]-pts[i-1][0])*n/L,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*n/L];n-=L}return pts[pts.length-1].slice()}
function traps(m){return m.shapes.filter(s=>s[0]==='bunker'||s[0]==='water').map(([k,d])=>{const a=(d.split('Z')[0].match(/-?[\d.]+/g)||[]).map(Number),p=[];
  for(let i=0;i+1<a.length;i+=2)p.push([a[i],a[i+1]]);return{k,p,d}}).filter(z=>z.p.length>2)}
function driver(){try{const b=G.bag;if(b){const y=Math.max(...b.clubs.filter(c=>!c.putt).flatMap(c=>c.shots.map(s=>+s.yd||0)));if(y>120)return y}}catch(e){}return 230}

function open(n){const m=CO().maps&&CO().maps[n];if(!m)return;const c=CO(),tee=TEE(),par=c.par[n-1],ty=tee.y[n-1]||m.yd,GP=m.greenAt,pts=linePts(m);
  const poly=(m.g||[]).map(p=>holeLocal(m,p[0],p[1])).filter(Boolean),tr=traps(m);
  let el=Q('#bigh');if(!el){el=document.createElement('div');el.id='bigh';document.body.appendChild(el)}
  const keep=cur||{};shut(true);
  const can3=window.RNGC3D&&RNGC3D.can(m),t=myTeam(),ord=order(t.start),at=ord.indexOf(n),prev=ord[at-1],next=ord[at+1];
  el.className='on hmx';document.body.classList.add('bh-open');
  el.innerHTML=`<div class="hx-map" id="hxMap"><svg role="img" aria-label="Aerial map of hole ${n}. Drag to aim."><g id="hxPic"><g id="hxPicT"></g><g id="hxPicH"></g><g id="hxPicG"></g></g><g id="hxShape"></g><g id="hxTop"></g></svg><div class="bh3d" id="bh3d"></div></div>
   <div class="hx-head"><button id="hxX" aria-label="Back to the score screen"><i class="ph-bold ph-x"></i></button>
    <div class="hx-hole"><button data-hx="${prev||''}" ${prev?'':'disabled'} aria-label="Previous hole"><i class="ph-bold ph-caret-left"></i></button><div><small>Hole</small><b>${n}</b></div><button data-hx="${next||''}" ${next?'':'disabled'} aria-label="Next hole"><i class="ph-bold ph-caret-right"></i></button></div>
    <div class="hx-c"><small id="hxFrom"></small><b id="hxC"></b></div>
    <div class="hx-fb"><span>Back</span><b id="hxB"></b><span>Front</span><b id="hxF"></b><span>Par ${par}</span><b>Rank ${c.si[n-1]}</b></div></div>
   <div class="hx-run" id="hxRun"></div>
   <div class="hx-side"><button id="hxZ"></button>${tr.length?'<button id="hxT" aria-pressed="false">Sand and water</button>':''}<button id="hxW" aria-label="Wind"></button>${can3?'<button id="bh3" aria-pressed="false">3D</button>':''}<button id="hxN">Hole notes</button></div>
   <div class="hx-low" id="hxLow"><div class="hx-src">${H(c.name||'')}<br>Photo: USGS · Map: OpenStreetMap<br>Powered by ATG</div><div class="hx-tip" id="hxTip"></div></div>
   <div class="hx-act"><button data-ballmark="${n}" id="hxM"><i class="ph-fill ph-map-pin-plus"></i> Mark my ball</button><button class="hx-go" id="hxS"></button></div>
   <div class="hx-keys" id="hxK" hidden></div>`;
  const svg=el.querySelector('svg'),top=Q('#hxTop'),st=cur={urls:[],asked:false,n,tgt:null,set:false,green:false,traps:!!keep.traps};
  const pick=w=>w==='team'?'Team':(PEOPLE()[w]||{}).name||'';

  /* where you are: a fix under a minute old that fits this hole, else the tee */
  const me=()=>{const f=window.RNGC_FIX;if(!f||Date.now()-f.t>60000||!m.tc)return null;const p=holeLocal(m,f.lat,f.lng);return p&&dist(p,GP)<=ty+20?p:null};
  /* the suggested aim: the dogleg or a drive off the tee, then a layup if the green is out of reach */
  const aim=o=>{const left=dist(o,GP),D=Math.min(driver(),260);if(left<=D+10)return null;
    const base=dist([0,0],o)>40?dist([0,0],o):0;const p=along(pts,base+D);return dist(p,GP)<40||dist(p,o)<60?null:p};

  const box=()=>{const r=Q('#hxMap').getBoundingClientRect();return[r.width||innerWidth,r.height||innerHeight]};
  /* fit points between the bars at the top and bottom, pin up, centered */
  function view(list){const[W,Hh]=box(),pt=Math.min(215,Hh*.32),pb=Math.min(185,Hh*.28),ps=78,x=list.map(p=>p[0]),y=list.map(p=>p[1]);
    const x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y),k=Math.max((x1-x0)/Math.max(60,W-2*ps),(y1-y0)/Math.max(80,Hh-pt-pb),.11);
    const cy=(y0+y1)/2,mid=(pt+(Hh-pb))/2;return{k,x:(x0+x1)/2-W/2*k,y:cy-mid*k,w:W*k,h:Hh*k}}
  const whole=o=>{const far=o?pts.filter(p=>p[1]<o[1]-5):pts;return view([o||[0,0],GP,...far])};
  const greenBox=()=>{const g=poly.length?poly:[[GP[0]-14,GP[1]-14],[GP[0]+14,GP[1]+14]],x=g.map(p=>p[0]),y=g.map(p=>p[1]),a=12;
    return view([[Math.min(...x)-a,Math.min(...y)-a],[Math.max(...x)+a,Math.max(...y)+a]])};

  const grow=(v,p)=>[v.x-v.w*p,v.y-v.h*p,v.w*(1+2*p),v.h*(1+2*p)];
  const pic=(par,a)=>{const i=document.createElementNS(NS,'image');for(const[k,v]of Object.entries(a))i.setAttribute(k,v);par.appendChild(i);return i};
  const seen=()=>{svg.classList.add('sat')};
  const sharp=(ph,id)=>fetchPhoto(ph.url).then(b=>{if(cur!==st)return;const u=URL.createObjectURL(b),g=Q(id==='hxPg'?'#hxPicG':'#hxPicH');st.urls.push(u);
    const im=pic(g,{id,href:u,x:ph.W,y:-ph.N,width:ph.w,height:ph.h,preserveAspectRatio:'none',transform:ph.tf});
    im.addEventListener('load',()=>{seen();if(id==='hxPh')Q('#hxPicT').innerHTML=''})}).catch(()=>{if(cur===st&&!svg.classList.contains('sat'))svg.classList.add('nopic')});
  /* tiles under the photo: north-up squares turned the same way */
  function tiles(ph){const t=turn(m),N=65536,g=Q('#hxPicT'),X=o=>(o+180)/360*N,Y=a=>(1-Math.asinh(Math.tan(a*Math.PI/180))/Math.PI)/2*N,
      lng=x=>x/N*360-180,lat=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/N)))*180/Math.PI;
    const x0=Math.floor(X(t.tn+ph.W/t.kx)),x1=Math.floor(X(t.tn+(ph.W+ph.w)/t.kx)),y0=Math.floor(Y(t.ta+ph.N/t.ky)),y1=Math.floor(Y(t.ta+(ph.N-ph.h)/t.ky));
    if((x1-x0+1)*(y1-y0+1)>16)return;g.setAttribute('transform',ph.tf);
    for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const W=(lng(x)-t.tn)*t.kx,E=(lng(x+1)-t.tn)*t.kx,T=(lat(y)-t.ta)*t.ky,B=(lat(y+1)-t.ta)*t.ky;
      const i=pic(g,{href:TILE+y+'/'+x,x:W,y:-T,width:E-W+.6,height:T-B+.6,preserveAspectRatio:'none'});i.addEventListener('load',seen);i.addEventListener('error',()=>i.remove())}}
  if(m.tc){const ph=photo(m,grow(whole(null),.04),.3,1800);tiles(ph);sharp(ph,'hxPh');
    const nm=next&&CO().maps[next];if(nm&&nm.tc)setTimeout(()=>{if(cur===st)fetchPhoto(photo(nm,grow(view([[0,0],nm.greenAt,...linePts(nm)]),.04),.3,1800).url).catch(()=>{})},1500)}
  /* the drawing under the photo shows only while the photo is missing */
  Q('#hxShape').innerHTML=holeSvg(n,false).replace(/^<svg[^>]*>|<\/svg>$/g,'');

  const chip=(x,y,txt,s,k)=>{const w=(String(txt).length*s*.5+14)*k,h=(s+10)*k,v=st.v;x=Math.max(v.x+w/2+6*k,Math.min(v.x+v.w-w/2-6*k,x));
    return`<g class="hx-chip"><rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="${4*k}"/><text x="${x}" y="${y+s*.35*k}" font-size="${s*k}">${txt}</text></g>`};
  function draw(){if(cur!==st||!Q('#hxMap'))return;const o=me(),from=o||[0,0],ed=edges(from,GP,poly.length?poly:[]),left=dist(from,GP);
    if(st.set&&st.tgt&&o&&dist(o,GP)<dist(st.tgt,GP)-5){st.set=false}
    if(!st.set)st.tgt=aim(from);
    const g=st.green?null:st.tgt,v=st.v=st.drag&&st.v?st.v:st.green?greenBox():whole(o),k=v.k;svg.setAttribute('viewBox',[v.x,v.y,v.w,v.h].map(a=>a.toFixed(2)).join(' '));
    /* off the tee the card's yards lead, the same as the score screen; on the course the GPS does */
    const hd=R((m.depth||24)/2),C=o?R(left):ty,F=o?R(ed.f*YD):ty-hd,B=o?R(ed.b*YD):ty+hd;
    Q('#hxC').textContent=C;Q('#hxF').textContent=F;Q('#hxB').textContent=B;Q('#hxFrom').textContent=o?'From you':'From the tee';
    let h='';
    if(st.green&&poly.length)h+=`<polygon points="${poly.map(p=>p.map(a=>a.toFixed(1)).join()).join(' ')}" class="hx-green" stroke-width="${2.2*k}"/>`;
    const hl=[],us=[];if(st.traps)for(const z of tr){const x=z.p.reduce((a,p)=>a+p[0],0)/z.p.length,y=z.p.reduce((a,p)=>a+p[1],0)/z.p.length,ds=z.p.map(p=>dist(from,p)),mx=Math.max(...ds);
      if(x<v.x||x>v.x+v.w||y<v.y||y>v.y+v.h||Math.min(...z.p.map(p=>p[1]))>from[1]||Math.min(...z.p.map(p=>dist(p,GP)))>left)continue;
      h+=`<path d="${z.d}" class="hx-${z.k}" stroke-width="${1.8*k}"/>`;if(mx<=left+60)hl.push([x+(x<v.x+v.w/2?-34:34)*k,y,R(mx)])}
    if(typeof ballDots==='function')h+=`<g class="hx-balls">${ballDots(n).replace(/ r="[\d.]+"/g,` r="${4.5*k}"`).replace(/stroke-width="[\d.]+"/g,`stroke-width="${1.3*k}"`).replace(/stroke-dasharray="[^"]*"/g,`stroke-dasharray="${5*k} ${4*k}"`)}</g>`;
    const path=(g?[from,g,GP]:[from,GP]).map(p=>p.map(a=>a.toFixed(1)).join()).join(' ');
    h+=`<polyline points="${path}" class="hx-l0" stroke-width="${5*k}"/><polyline points="${path}" class="hx-l1" stroke-width="${2.4*k}"/>`;
    const gr=st.green?12:8;for(const[p,l,f]of[[ed.bp,'B','#f3a6a6'],[GP,'C','#fff'],[ed.fp,'F','#a9e3b5']]){if(l!=='C'&&Math.hypot(p[0]-GP[0],p[1]-GP[1])<1)continue;
      h+=`<circle cx="${p[0]}" cy="${p[1]}" r="${gr*k}" fill="${f}" stroke="#08090b" stroke-width="${1.8*k}"/><text x="${p[0]}" y="${p[1]+gr*.4*k}" class="hx-m" font-size="${gr*1.15*k}">${l}</text>`}
    if(st.green)h+=chip(ed.bp[0]+48*k,ed.bp[1],'B '+B,20,k)+chip(ed.fp[0]+48*k,ed.fp[1],'F '+F,20,k);
    const shot=R(g?dist(from,g):C),rest=g?R(dist(g,GP)):0,midp=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],px=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])/k;
    if(g){const a=midp(from,g),b=midp(g,GP);if(px(from,g)>64){us.push(a);h+=chip(a[0],a[1],shot+' y',28,k)}if(px(g,GP)>58){us.push(b);h+=chip(b[0],b[1],rest+' y',22,k)}
      h+=`<g class="hx-t"><circle cx="${g[0]}" cy="${g[1]}" r="${21*k}" stroke-width="${2.4*k}" fill="#08090b" fill-opacity=".18"/><circle cx="${g[0]}" cy="${g[1]}" r="${12*k}" stroke-width="${1.4*k}"/><path d="M${g[0]-21*k} ${g[1]}h${42*k}M${g[0]} ${g[1]-21*k}v${42*k}" stroke-width="${k}"/><circle cx="${g[0]}" cy="${g[1]}" r="${4.5*k}" fill="#fff"/></g>`}
    else if(!st.green&&px(from,GP)>90){const a=midp(from,GP);us.push(a);h+=chip(a[0],a[1],C+' y',28,k)}
    h+=`<circle cx="${from[0]}" cy="${from[1]}" r="${15*k}" fill="#3d8bff" fill-opacity="${o?.3:0}"/><circle cx="${from[0]}" cy="${from[1]}" r="${8*k}" fill="${o?'#3d8bff':'#08090b'}" stroke="#fff" stroke-width="${3*k}"/>`;
    hl.sort((a,b)=>a[1]-b[1]).forEach(q=>{let y=q[1],i=0;while(i++<20&&us.some(u=>Math.abs(u[0]-q[0])<60*k&&Math.abs(u[1]-y)<33*k))y+=6*k;us.push([q[0],y]);h+=chip(q[0],y,q[2],17,k)});
    top.innerHTML=h;tip(shot,from,g||GP);bars()}
  function wind(a,b){const w=typeof wxNow==='function'?wxNow(n):null;if(!w||w.w==null)return null;if(w.h==null)return{w:w.w};
    const rel=Math.atan2(w.c,w.h),dir=Math.atan2(b[0]-a[0],-(b[1]-a[1]));return{w:w.w,blow:((rel*180/Math.PI)+180+360)%360,head:Math.hypot(w.h,w.c)*Math.cos(rel-dir)}}
  function tip(y,a,b){const w=wind(a,b),pl=w&&w.head!=null&&window.RNGCWX?RNGCWX.playsLike(y,w.head):y,tp=Q('#hxTip'),W=Q('#hxW');
    W.innerHTML=w?`Wind<b>${w.blow!=null?`<i class="ph-bold ph-arrow-up" style="transform:rotate(${R(w.blow)}deg)"></i> `:''}${R(w.w)}</b>`:'Wind<b>--</b>';
    const s=window.RNGCBAG&&RNGCBAG.ready()?RNGCBAG.suggest(pl):null;
    tp.innerHTML=`<b>${y}</b><span>${w&&w.head!=null?`Plays like ${pl}`:'No wind reading'}</span>${s?`<strong>${H(s.c.name)}${s.s&&s.s.id!=='full'?', '+H(s.s.name.toLowerCase()):''}</strong>`:'<a href="#/bag">Set up my bag</a>'}`}
  function bars(){Q('#hxZ').textContent=st.green?'Whole hole':'Zoom to green';const T=Q('#hxT');if(T){T.setAttribute('aria-pressed',st.traps)}
    const r=runTotal(),sc=entryWhos(),done=sc.length&&sc.every(w=>mySc(w,n)!=null),ro=!canScore();
    Q('#hxRun').innerHTML=r.thru?`Thru ${r.thru}: <b class="${r.c||''}">${r.txt==='E'?'Even':H(r.txt)}</b>${!F().points&&useNet()?' net':''}`:'No scores yet';
    Q('#hxS').innerHTML=ro?'Back to scores':done?(next?`Hole ${next}<small>Score saved, next hole</small>`:'Review card<small>Score saved</small>'):`Enter score<small>Hole ${n}, par ${par}</small>`}
  /* scoring on the map: same rules and same save as the score screen */
  let who=null;
  function keys(){const ws=entryWhos(),K=Q('#hxK');who=who||ws.find(w=>mySc(w,n)==null)||ws[0];const v=mySc(who,n);
    K.innerHTML=`<div class="hx-kh"><b>Hole ${n}, par ${par}</b><button id="hxKx">Close</button></div>${ws.length>1?`<div class="hx-who">${ws.map(w=>`<button data-w="${H(w)}" aria-pressed="${w===who}">${H(String(pick(w)).split(' ')[0])}<b>${mySc(w,n)??'-'}</b></button>`).join('')}</div>`:''}
     <div class="hx-kg">${[1,2,3,4,5,6,7,8,9,10,11,12].map(q=>`<button data-k="${q}" aria-pressed="${v===q}">${q}<small>${q===1?'Ace':q-par>=-2&&q-par<=3?H(word(q-par)):'&nbsp;'}</small></button>`).join('')}</div>`;
    K.hidden=false;
    Q('#hxKx').onclick=()=>{K.hidden=true};
    K.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{who=b.dataset.w;keys()});
    K.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{if(!canScore())return;setSc(who,n,+b.dataset.k);if(typeof buzz==='function')buzz();hole(n);
      const nx=ws.find(w=>mySc(w,n)==null);if(nx){who=nx;keys()}else{who=null;K.hidden=true}bars()})}

  Q('#hxX').onclick=()=>shut();
  el.querySelectorAll('[data-hx]').forEach(b=>b.onclick=()=>{if(b.dataset.hx)location.hash='#/hole/'+b.dataset.hx});
  Q('#hxZ').onclick=()=>{st.green=!st.green;if(st.green&&m.tc&&!st.asked){st.asked=true;sharp(photo(m,grow(greenBox(),.05),.12,1600),'hxPg')}draw()};
  if(Q('#hxT'))Q('#hxT').onclick=()=>{st.traps=!st.traps;draw();if(st.traps)say('Yards to carry each one')};
  Q('#hxW').onclick=()=>{const b=Q('#wx');if(b)b.click();say('Checking the wind');setTimeout(draw,1800)};
  Q('#hxN').onclick=()=>{shut();openHole(n)};
  /* balls.js shows its own sheet when the mark is done; then the button goes back to normal */
  {const B=Q('#hxM'),lab=B.innerHTML;B.onclick=()=>{const w=setInterval(()=>{const s=Q('#sheet');if(cur!==st||!s)return clearInterval(w);if(s.classList.contains('on')){clearInterval(w);B.disabled=false;B.innerHTML=lab;draw()}},200)}}
  Q('#hxS').onclick=()=>{if(!canScore())return shut();const ws=entryWhos();if(ws.every(w=>mySc(w,n)!=null))location.hash=next?'#/hole/'+next:'#/card';else keys()};
  /* tap the running score to fix this hole's score */
  Q('#hxRun').onclick=()=>{if(canScore())keys()};
  function say(t){let b=Q('#hxSay');if(!b){b=document.createElement('div');b.id='hxSay';b.setAttribute('role','status');el.appendChild(b)}b.textContent=t;b.hidden=false;clearTimeout(b._t);b._t=setTimeout(()=>{b.hidden=true},2200)}

  /* aim by finger */
  const toMap=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(svg.getScreenCTM().inverse());return[R(q.x*10)/10,R(q.y*10)/10]};
  svg.addEventListener('pointerdown',e=>{if(st.green||e.isPrimary===false)return;st.drag=true;try{svg.setPointerCapture(e.pointerId)}catch(x){}st.set=true;st.tgt=toMap(e);draw()});
  svg.addEventListener('pointermove',e=>{if(!st.drag)return;st.tgt=toMap(e);draw()});
  const up=()=>{if(!st.drag)return;st.drag=false;if(st.tgt&&dist(st.tgt,GP)<8)st.tgt=null;draw()};
  svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up);

  /* Google 3D stays as it was: loads only when tapped, stays on for the next hole until turned off */
  const b3=Q('#bh3'),set3=on=>{b3.setAttribute('aria-pressed',on);el.classList.toggle('is3',on);Q('#bh3d').classList.toggle('on',on);try{sessionStorage.setItem('rngc3d',on?'1':'')}catch(e){}
    if(on)RNGC3D.show(Q('#bh3d'),{tee:m.tc,green:m.gc});else{RNGC3D.hide();draw()}};
  if(b3){b3.onclick=()=>set3(b3.getAttribute('aria-pressed')!=='true');let w='';try{w=sessionStorage.getItem('rngc3d')}catch(e){}if(w)set3(true)}
  st.timer=setInterval(()=>{if(!st.drag)draw()},3000);st.draw=draw;draw()}

function shut(quiet){const el=Q('#bigh');if(cur){clearInterval(cur.timer);cur.urls.forEach(u=>URL.revokeObjectURL(u))}cur=null;if(window.RNGC3D)RNGC3D.hide();if(quiet)return;
  document.body.classList.remove('bh-open');if(el){el.className='';el.innerHTML=''}}
/* the hole changed underneath: follow it; any other screen closes the map */
addEventListener('hashchange',()=>{if(!cur)return;const h=/^#\/hole\/(\d+)/.exec(location.hash);if(!h)return shut();
  setTimeout(()=>{if(!cur)return;CO().maps&&CO().maps[+h[1]]?open(+h[1]):shut()},0)});
addEventListener('resize',()=>{if(cur&&cur.draw)cur.draw()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&cur)shut()});
const H=s=>esc(String(s==null?'':s));
window.bigHole=open;window.RNGCHOLEMAP={open,close:shut};

const css=document.createElement('style');css.textContent=`
#bigh.hmx{background:#16241a;padding:0;color:#fff;font-family:Barlow,system-ui,sans-serif}
.hmx .hx-map{position:absolute;inset:0}.hmx svg{width:100%;height:100%;display:block;touch-action:none;cursor:crosshair;user-select:none;-webkit-user-select:none}
#bigh.hmx svg #hxPic{filter:saturate(1.25) brightness(1.1)}#bigh.hmx svg.sat #hxShape{display:none}
.hmx button{font:600 15px/1.15 Barlow,system-ui;color:#fff;background:#08090be6;border:1px solid #4a515d;border-radius:4px;min-height:48px;min-width:44px;padding:4px 8px}
.hmx button:disabled{opacity:.35}.hmx button[aria-pressed=true]{background:#e6e9ef;color:#08090b}
.hmx .hx-head{position:absolute;left:8px;right:8px;top:calc(8px + env(safe-area-inset-top,0px));background:#08090beb;border-radius:6px;display:grid;grid-template-columns:44px auto minmax(0,1fr) auto;align-items:center;gap:2px;padding:6px 8px 6px 2px;pointer-events:auto}
.hx-head button{border:0;background:none;padding:0;min-width:36px}.hx-hole{display:flex;align-items:center;text-align:center}.hx-head small,.hx-fb span{font-size:13px;color:#bcc2cd;display:block}
.hx-hole b{font:700 30px/1 'Barlow Condensed',sans-serif}.hx-c{text-align:center}.hx-c b{display:block;font:800 clamp(46px,15vw,62px)/.92 'Barlow Condensed',sans-serif;font-variant-numeric:tabular-nums}
.hx-fb{display:grid;grid-template-columns:auto auto;gap:1px 8px;text-align:right;align-items:baseline}.hx-fb b{font:700 18px/1.25 'Barlow Condensed',sans-serif}
.hmx .hx-run{position:absolute;left:8px;top:calc(104px + env(safe-area-inset-top,0px));background:#08090be0;border-radius:4px;padding:10px 12px;font-weight:600;font-size:15px;min-height:44px;box-sizing:border-box}
.hmx .hx-side{position:absolute;right:8px;top:calc(104px + env(safe-area-inset-top,0px));width:74px;display:grid;gap:6px}.hx-side button{font-size:13px;padding:3px}.hx-side i{display:inline-block}.hx-side b{display:block;font:700 19px/1.1 'Barlow Condensed',sans-serif}
.hmx .hx-low{position:absolute;left:8px;right:8px;bottom:calc(78px + env(safe-area-inset-bottom,0px));display:flex;justify-content:space-between;align-items:flex-end;gap:8px;pointer-events:none}
.hx-src{font-size:13px;line-height:1.2;text-shadow:0 0 3px #000,0 1px 4px #000}.hx-tip{pointer-events:auto;background:#f1f2f5;color:#08090b;border-radius:6px;padding:7px 11px;display:grid;grid-template-columns:auto auto;gap:0 10px;align-items:center;font-size:14px;white-space:nowrap}
.hx-tip b{grid-row:span 2;font:800 34px/1 'Barlow Condensed',sans-serif}.hx-tip a{color:#08090b;font-weight:700;text-decoration:underline;padding:6px 0;min-height:44px;box-sizing:border-box;display:flex;align-items:center}
.hmx .hx-act{position:absolute;left:8px;right:8px;bottom:calc(10px + env(safe-area-inset-bottom,0px));display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:8px}.hx-act button{min-height:60px}
.hmx .hx-act .hx-go{background:var(--silver,#d5dae1);color:var(--on-silver,#08090b);border:0;font:700 23px/1.05 'Barlow Condensed',sans-serif}.hx-go small{display:block;font:600 14px/1.2 Barlow,system-ui}
.hmx .hx-keys{position:absolute;left:0;right:0;bottom:0;background:#0d0f13;border-top:1px solid #4a515d;padding:12px 12px calc(14px + env(safe-area-inset-bottom,0px));display:grid;gap:10px;max-height:88%;overflow:auto}.hmx .hx-keys[hidden]{display:none}
.hx-kh{display:flex;justify-content:space-between;align-items:center}.hx-kh b{font:700 25px/1 'Barlow Condensed',sans-serif}.hx-who{display:grid;grid-template-columns:repeat(auto-fit,minmax(72px,1fr));gap:6px}.hx-who b{display:block;font-size:19px}
.hx-kg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}.hmx .hx-kg button{min-height:58px;font:700 27px/1 'Barlow Condensed',sans-serif;padding:2px}.hx-kg small{display:block;font:500 13px/1.2 Barlow,system-ui}
#hxSay{position:absolute;left:8px;top:calc(156px + env(safe-area-inset-top,0px));background:#f1f2f5;color:#08090b;border-radius:4px;padding:8px 12px;font-weight:600;max-width:60%}
#hxSay[hidden]{display:none}
.hx-chip rect{fill:#08090b;fill-opacity:.9}.hx-chip text{fill:#fff;text-anchor:middle;font-family:'Barlow Condensed',sans-serif;font-weight:700}.hx-m{text-anchor:middle;font-family:Barlow,sans-serif;font-weight:700;fill:#08090b}
.hx-l0{fill:none;stroke:#000;stroke-opacity:.45}.hx-l1{fill:none;stroke:#fff}.hx-t circle,.hx-t path{stroke:#fff;fill:none}.hx-green{fill:#fff;fill-opacity:.1;stroke:#fff}.hx-bunker{fill:#ffe08a;fill-opacity:.35;stroke:#ffe08a}.hx-water{fill:#4aa7ff;fill-opacity:.35;stroke:#9cd2ff}
#hxTop{pointer-events:none}
.hmx.is3 .hx-run,.hmx.is3 #hxZ,.hmx.is3 #hxT,.hmx.is3 #hxW,.hmx.is3 #hxLow{display:none}
body.bh-open #scrim{z-index:70}body.bh-open #sheet{z-index:71}
@media(max-height:620px){.hmx #hxN,.hx-src{display:none}}
`;document.head.appendChild(css);
})();
