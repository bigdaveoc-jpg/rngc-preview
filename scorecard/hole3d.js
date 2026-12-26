/* RNGC hole view in Google 3D (David, Nov 16 2026: "google 3d is the way to go" after the demo page).
   3D opens first, with a 3D / Flat map switch on every hole (David, Dec 25 2026); the phone remembers the last pick. The flat drawn map is
   always underneath, so when 3D can't load (no signal, an older phone) the hole still shows and nobody sees an error.
   The flat map is the same Google picture seen straight down (David, Dec 25 2026: "the Google 3D Maps is pretty clean"), so both views match; the
   drawn map stays underneath and shows only when Google can't load. Google's logo has to stay uncovered.
   One 3D map is made per page visit and moved from hole to hole, so Google counts one load, not one a hole.
   Camera heights are meters above sea level, so ground height comes from Open-Meteo (free, no key), kept per spot. */
(function(){
'use strict';
const ELEV_KEY='rngc-elev-v1';
let gm=null,lib=null,map=null,busy=0;
const rad=d=>d*Math.PI/180,deg=r=>r*180/Math.PI;
function bearing([a1,o1],[a2,o2]){const y=Math.sin(rad(o2-o1))*Math.cos(rad(a2)),x=Math.cos(rad(a1))*Math.sin(rad(a2))-Math.sin(rad(a1))*Math.cos(rad(a2))*Math.cos(rad(o2-o1));return (deg(Math.atan2(y,x))+360)%360}
function meters([a1,o1],[a2,o2]){const R=6371000,dl=rad(a2-a1),dn=rad(o2-o1),h=Math.sin(dl/2)**2+Math.cos(rad(a1))*Math.cos(rad(a2))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))}

function loadKey(){return window.RNGC_MAPS_KEY?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='../maps-key.js?v=1';s.onload=ok;s.onerror=()=>no(new Error('3D needs signal. Try again in a moment.'));document.head.appendChild(s)})}
function loadG(){return gm||(gm=loadKey().then(()=>new Promise((ok,no)=>{if(!window.RNGC_MAPS_KEY)return no(new Error('3D is not set up yet.'));
  if(window.google&&window.google.maps&&window.google.maps.importLibrary)return ok();
  window.__gm3=ok;window.gm_authFailure=()=>no(new Error('Google turned the 3D map down.'));
  const s=document.createElement('script');s.src='https://maps.googleapis.com/maps/api/js?key='+encodeURIComponent(window.RNGC_MAPS_KEY)+'&v=beta&loading=async&callback=__gm3';
  s.async=true;s.onerror=()=>no(new Error('3D needs signal. Try again in a moment.'));document.head.appendChild(s)}))).catch(e=>{gm=null;throw e})}

/* ground height in meters for each [lat,lng], saved on the phone so a hole only asks once */
async function heights(pts){let c={};try{c=JSON.parse(localStorage.getItem(ELEV_KEY)||'{}')}catch(e){}
  const k=p=>p[0].toFixed(5)+','+p[1].toFixed(5),need=pts.filter(p=>c[k(p)]==null);
  if(need.length){try{const ac=new AbortController(),t=setTimeout(()=>ac.abort(),6000);
    const r=await fetch('https://api.open-meteo.com/v1/elevation?latitude='+need.map(p=>p[0].toFixed(6)).join(',')+'&longitude='+need.map(p=>p[1].toFixed(6)).join(','),{signal:ac.signal});
    clearTimeout(t);const j=await r.json();(j.elevation||[]).forEach((z,i)=>{if(isFinite(z))c[k(need[i])]=z});
    try{localStorage.setItem(ELEV_KEY,JSON.stringify(c))}catch(e){}}catch(e){}}
  return pts.map(p=>c[k(p)])}

/* behind the tee, looking down the hole at the green */
function teeCam(h){const hd=bearing(h.tee,h.green),L=meters(h.tee,h.green),f=.6;
  return {center:{lat:h.tee[0]+(h.green[0]-h.tee[0])*f,lng:h.tee[1]+(h.green[1]-h.tee[1])*f,altitude:h.gz},range:Math.max(220,L*.9),tilt:55,heading:hd}}

/* first pick is 3D; want(true|false) keeps a tap for next time */
const WANT='rngc-hole-view';
function want(v){try{if(v===undefined)return localStorage.getItem(WANT)!=='flat';localStorage.setItem(WANT,v?'3d':'flat')}catch(e){return true}}

/* cb.ready: the 3D picture is up. cb.fail: it isn't coming, the caller goes back to its flat map */
async function show(box,h,cb={}){const my=++busy;downM=null;let over=false;
  const fail=e=>{if(my!==busy||over)return;over=true;hide();box.classList.remove('on');box.innerHTML='';if(cb.fail)cb.fail(e)};
  const up=()=>{if(my!==busy||over)return;over=true;clearTimeout(late);box.classList.add('on');const w=box.querySelector('.h3wait');if(w)w.remove();if(cb.ready)cb.ready()};
  const late=setTimeout(()=>fail(new Error('slow')),20000);
  box.classList.remove('on');box.innerHTML='<div class="h3wait" role="status">Loading 3D...</div>';
  if(navigator.onLine===false){clearTimeout(late);return setTimeout(()=>fail(new Error('offline')),0)}
  try{await loadG();if(!lib)lib=await window.google.maps.importLibrary('maps3d');
    const [tz,gz]=await heights([h.tee,h.green]);if(my!==busy)return;
    h.tz=isFinite(tz)?tz:(isFinite(gz)?gz:0);h.gz=isFinite(gz)?gz:h.tz;
    const {Marker3DElement}=lib,cam=teeCam(h);
    aim({...cam,roll:0,fov:35});
    map.querySelectorAll('gmp-marker-3d').forEach(x=>x.remove());
    [[h.tee,'Tee'],[h.green,'Pin']].forEach(([p,l])=>map.append(new Marker3DElement({position:{lat:p[0],lng:p[1]},altitudeMode:'CLAMP_TO_GROUND',label:l})));
    ears(up,fail);
    box.innerHTML='<div class="h3wait" role="status">Loading 3D...</div><button class="h3fly" type="button"><i class="ph-bold ph-airplane-tilt"></i> Fly the hole</button><div class="h3hint">Drag to turn · pinch to zoom</div>';
    box.prepend(map);box.querySelector('.h3fly').onclick=()=>fly(h);
  }catch(e){clearTimeout(late);fail(e)}}

/* one Google map for the whole visit, moved about */
function aim(cam){if(!map)map=new lib.Map3DElement({...cam,mode:'SATELLITE',defaultUIHidden:true});else{try{map.stopCameraAnimation()}catch(e){}Object.assign(map,cam)}}
function ears(up,fail){map._up=up;map._fail=fail;if(map._ears)return;map._ears=true;map.addEventListener('gmp-steadychange',e=>{if(e.isSteady!==false){map._was=true;if(map._up)map._up()}});map.addEventListener('gmp-error',()=>map._fail&&map._fail(new Error('google')))}
/* straight down on the hole, tee at the bottom, lined up with the drawn map's own frame. v = the part of that frame the box shows {x,y,w,h},
   in meters. The long lens keeps it flat, so yards measured on top land where they should */
const LENS=12;
function downCam(m,v,z){const t=window.RNGCDRAW.turn(m),x=v.x+v.w/2,y=v.y+v.h/2,e=x*t.c-y*t.s,n=-x*t.s-y*t.c;
  return{center:{lat:t.ta+n/t.ky,lng:t.tn+e/t.kx,altitude:z},range:v.h/2/Math.tan(rad(LENS/2)),tilt:0,roll:0,heading:(deg(Math.atan2(t.s,t.c))+360)%360,fov:LENS}}
let downM=null,downZ=0;
async function down(box,m,v,cb={}){const my=++busy;let over=false;downM=null;box.classList.remove('on');box.innerHTML='';
  const fail=()=>{if(my!==busy||over)return;over=true;clearTimeout(late);downM=null;if(map)map.remove();if(cb.fail)cb.fail()};
  const up=()=>{if(my!==busy||over)return;over=true;clearTimeout(late);box.classList.add('on');if(cb.ready)cb.ready()};
  const late=setTimeout(fail,20000);if(navigator.onLine===false)return setTimeout(fail,0);
  try{await loadG();if(!lib)lib=await window.google.maps.importLibrary('maps3d');const z=(await heights([m.tc,m.gc])).filter(isFinite);if(my!==busy)return;
    downZ=z.length?z.reduce((a,b)=>a+b,0)/z.length:0;downM=m;lastV='';const now=typeof v==='function'?v():v;aim(downCam(m,now,downZ));map.querySelectorAll('gmp-marker-3d').forEach(x=>x.remove());ears(up,fail);box.append(map);
    if(map._was)setTimeout(up,1500)   /* already warm: the picture sharpens in place */
  }catch(e){fail()}}
/* the drawing on top moved or zoomed: the picture follows */
let lastV='';
function look(v){if(!map||!downM||!v)return;const k=[v.x,v.y,v.w,v.h].map(a=>a.toFixed(1)).join();if(k===lastV)return;lastV=k;Object.assign(map,downCam(downM,v,downZ))}

async function fly(h){if(!map)return;const my=++busy,hd=bearing(h.tee,h.green),L=meters(h.tee,h.green),wait=ms=>new Promise(r=>setTimeout(r,ms));
  try{map.stopCameraAnimation()}catch(e){}
  map.flyCameraTo({endCamera:{center:{lat:h.tee[0],lng:h.tee[1],altitude:h.tz},range:90,tilt:72,heading:hd},durationMillis:2200});await wait(2400);if(my!==busy)return;
  map.flyCameraTo({endCamera:{center:{lat:h.green[0],lng:h.green[1],altitude:h.gz},range:Math.max(140,L*.35),tilt:68,heading:hd},durationMillis:Math.min(7000,2500+L*8)});
  await wait(Math.min(7000,2500+L*8)+200);if(my!==busy)return;
  map.flyCameraAround({camera:{center:{lat:h.green[0],lng:h.green[1],altitude:h.gz},range:150,tilt:65,heading:hd},durationMillis:9000,rounds:1})}

function hide(){busy++;downM=null;if(map){try{map.stopCameraAnimation()}catch(e){}map.remove()}}

window.RNGC3D={show,hide,want,down,look,_downCam:downCam,can:m=>!!(m&&m.tc&&m.gc),_teeCam:teeCam};
})();
