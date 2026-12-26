/* The flat hole map, drawn (David, Dec 25 2026: the overhead photo looked "like it's old really old sky photos"). No photo: the course's own
   shapes (OpenStreetMap and the club's course map), to scale, tee at the bottom. Holes next door show faintly where they really are, so the
   drawing never invents a tree or a path. Used by the hole viewer (holes.html) and the in-round map (holemap.js). Drawing only, no yards math
   except the 100 / 150 / 200 marks, which are plain distance to the middle of the green. */
(function(){
'use strict';
const YD=1.0936133,ORDER=['water','fairway','tee','bunker','green'],num=v=>(+v).toFixed(1);
/* the traced corners joined by a smooth line that still goes through every traced point, so edges stay where they were measured */
const SM=new Map();
function clean(d){d=String(d);if(SM.has(d))return SM.get(d);let out='';
  for(const part of d.split(/Z/i)){const a=(part.match(/-?[\d.]+/g)||[]).map(Number),p=[];for(let i=0;i+1<a.length;i+=2)if(!p.length||Math.hypot(a[i]-p[p.length-1][0],a[i+1]-p[p.length-1][1])>.05)p.push([a[i],a[i+1]]);
    if(p.length>3&&Math.hypot(p[0][0]-p[p.length-1][0],p[0][1]-p[p.length-1][1])<.1)p.pop();if(p.length<3)continue;const n=p.length;out+='M'+num(p[0][0])+' '+num(p[0][1]);
    for(let i=0;i<n;i++){const q=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n],e=p[(i+2)%n],L=Math.hypot(c[0]-b[0],c[1]-b[1]),t=(u,v)=>{const x=(v[0]-u[0])/6,y=(v[1]-u[1])/6,l=Math.hypot(x,y)||1,k=Math.min(1,L/3/l);return[x*k,y*k]},f=t(q,c),g=t(b,e);
      out+=`C${num(b[0]+f[0])} ${num(b[1]+f[1])} ${num(c[0]-g[0])} ${num(c[1]-g[1])} ${num(c[0])} ${num(c[1])}`}out+='Z'}
  SM.set(d,out);return out}
/* how a hole's turned frame lines up with north, same math as holeLocal */
function turn(m){const[ta,tn]=m.tc,kx=111320*Math.cos(ta*Math.PI/180),ky=110540,G=m.greenAt,gx=(m.gc[1]-tn)*kx,gy=(m.gc[0]-ta)*ky,phi=Math.atan2(-G[1],G[0])-Math.atan2(gy,gx);return{ta,tn,kx,ky,c:Math.cos(phi),s:Math.sin(phi)}}
/* another hole's drawing placed in this hole's frame: a turn and a slide, never a stretch */
function place(m,o){const a=turn(m),b=turn(o),dx=(b.tn-a.tn)*a.kx,dy=(b.ta-a.ta)*a.ky;
  const f=(X,Y)=>{const e=X*b.c-Y*b.s+dx,n=-X*b.s-Y*b.c+dy;return[e*a.c-n*a.s,-(e*a.s+n*a.c)]},p=f(0,0),x=f(1,0),y=f(0,1);
  return{f,tf:`matrix(${[x[0]-p[0],x[1]-p[1],y[0]-p[0],y[1]-p[1],p[0],p[1]].map(v=>v.toFixed(5)).join(' ')})`}}
/* ground: 'desert' in the course file = sandy ground between the holes (Stallion Mountain, seen in the USGS photo of June 10, 2022), green rough otherwise */
const LOOK={water:['url(#hdWater)','#a9d4ee',.9],fairway:['url(#hdFair)','#79b56a',1.1],tee:['#86c777','#d8efcf',.7],bunker:['url(#hdSand)','#fffaf0',.7],green:['url(#hdGreen)','#e6f7d8',1.1]};
const DEFS=`<defs>
 <linearGradient id="hdRough" gradientUnits="userSpaceOnUse" x1="0" y1="-450" x2="0" y2="60"><stop offset="0" stop-color="#2f6440"/><stop offset="1" stop-color="#27553a"/></linearGradient>
 <linearGradient id="hdDesert" gradientUnits="userSpaceOnUse" x1="0" y1="-450" x2="0" y2="60"><stop offset="0" stop-color="#94775a"/><stop offset="1" stop-color="#7d634a"/></linearGradient>
 <pattern id="hdFair" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#4f9550"/><rect width="24" height="12" fill="#5aa35a"/></pattern>
 <radialGradient id="hdGreen" cx=".42" cy=".36" r=".75"><stop offset="0" stop-color="#b4ec95"/><stop offset="1" stop-color="#83cf6d"/></radialGradient>
 <linearGradient id="hdWater" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#58a9d6"/><stop offset="1" stop-color="#2b6fa8"/></linearGradient>
 <radialGradient id="hdSand" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#fff6d8"/><stop offset="1" stop-color="#efdba6"/></radialGradient></defs>`;
function layer(m,main){return ORDER.map(k=>m.shapes.filter(s=>s[0]===k).map(([,d])=>{d=clean(d);const[f,s,w]=LOOK[k];
  return(main&&k!=='water'?`<path d="${d}" fill="#0c2414" fill-opacity=".38" fill-rule="evenodd" transform="translate(${k==='green'?'1.6 2.2':'1.1 1.5'})"/>`:'')
    +(k==='fairway'?`<path d="${d}" fill="none" stroke="#3f7d45" stroke-width="9" stroke-linejoin="round"/>`:'')
    +(main&&k==='green'?`<path d="${d}" fill="none" stroke="#5fa95b" stroke-width="7" stroke-linejoin="round"/>`:'')
    +`<path class="hd-${k}" d="${d}" fill="${f}" fill-rule="evenodd" stroke="${s}" stroke-width="${w*1.4}" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`}).join('')).join('')}
/* maps = every hole of the course, n = this one, m = this one as shown (a leader's flag may have moved it) */
function under(maps,n,m,ground){let near='';if(m.tc&&m.gc)for(const k in maps||{}){const o=maps[k];if(+k===+n||!o||!o.tc||!o.gc||!o.greenAt)continue;
    const p=place(m,o),v=o.vb,cs=[[v[0],v[1]],[v[0]+v[2],v[1]],[v[0],v[1]+v[3]],[v[0]+v[2],v[1]+v[3]]].map(q=>p.f(q[0],q[1])),x=cs.map(q=>q[0]),y=cs.map(q=>q[1]),b=m.vb,g=220;
    if(Math.min(...x)>b[0]+b[2]+g||Math.max(...x)<b[0]-g||Math.min(...y)>b[1]+b[3]+g||Math.max(...y)<b[1]-g)continue;near+=`<g transform="${p.tf}">${layer(o,false)}</g>`}
  const b=m.vb;return`${DEFS}<rect x="${num(b[0]-1500)}" y="${num(b[1]-1500)}" width="3000" height="${num(b[3]+3000)}" fill="url(#${ground==='desert'?'hdDesert':'hdRough'})"/><g class="hd-near" opacity="${ground==='desert'?.5:.34}">${near}</g>${layer(m,true)}`}
/* 100, 150, 200 (and 250 on the long ones) to the middle of the green: an arc across the hole, its number at the side */
function marks(m,v,k,side){const G=m.greenAt,L=Math.hypot(G[0],G[1])*YD;let h='';
  
  for(const y of[100,150,200,250]){if(y>L-25)continue;const r=y/YD,sd=side==='left'?-1:1,dx=sd*Math.min(r*.82,sd<0?G[0]-v.x-30*k:v.x+v.w-30*k-G[0]),px=G[0]+dx;const yy=G[1]+Math.sqrt(r*r-dx*dx),x0=Math.max(v.x,G[0]-r*.94),x1=Math.min(v.x+v.w,G[0]+r*.94),f=x=>G[1]+Math.sqrt(Math.max(0,r*r-(x-G[0])*(x-G[0])));
    h+=`<path d="M${num(x0)} ${num(f(x0))}A${num(r)} ${num(r)} 0 0 0 ${num(x1)} ${num(f(x1))}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="${(1.3*k).toFixed(2)}"/><g class="hd-mark"><rect x="${num(px-19*k)}" y="${num(yy-12*k)}" width="${num(38*k)}" height="${num(24*k)}" rx="${(3*k).toFixed(2)}" fill="#fff"/><text x="${num(px)}" y="${num(yy+6.6*k)}" font-size="${num(19*k)}" text-anchor="middle" font-family="'Barlow Condensed',Barlow,sans-serif" font-weight="700" fill="#12301c">${y}</text></g>`}
  return h}
window.RNGCDRAW={under,marks,turn,place};
/* the old saved photos are dead weight on the phone now */
try{if(window.caches)caches.delete('rngc-photos').catch(()=>{})}catch(e){}
})();
