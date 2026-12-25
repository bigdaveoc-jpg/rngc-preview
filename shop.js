/* Club collection: when the club server (CLUB_API in bucks.js) answers /shop/products, the print partner's real products and
   photos show on Home > Club shop. Buy opens the product on the club store, and a Raider Bucks trade asks for a shipping
   address; an admin's approval makes a draft order at the print partner. No products: the page shows only the club store's own
   items (the drawn mock-up with sample prices came out Dec 25 2026).
   Loads after the main script and bucks.js. */
(function(){
'use strict';
if(typeof shopHTML!=='function')return;

const CATS=[['all','All'],['apparel','Apparel'],['hats','Hats'],['golf','Golf'],['fan','Fan gear']];
/* ---------- styles ---------- */
(function(){const s=document.createElement('style');s.textContent=`
.rgx .mock{display:flex;gap:10px;align-items:flex-start;padding:12px 14px;margin-top:4px;font-size:14px;color:var(--muted);border-style:dashed}
.rgx .mock i{font-size:20px;color:var(--silver-2)}.rgx .mock b{color:var(--text)}
.rgx .cats{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:12px 0}.rgx .cats::-webkit-scrollbar{display:none}
.rgx .grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
@media (min-width:700px){.rgx .grid{grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}}
.rgx .it{display:flex;flex-direction:column;padding:0;overflow:hidden;text-align:left;width:100%;transition:transform .18s var(--ease),border-color .2s}
.rgx .it:hover{border-color:var(--silver-2)}.rgx .it:active{transform:scale(.98)}
.rgx .it .b{padding:10px 12px 12px}
.rgx .it b{display:block;font-size:15px;line-height:1.25}
.rgx .it .pr{display:flex;align-items:baseline;gap:8px;margin-top:6px;flex-wrap:wrap}
.rgx .it .usd{font-family:var(--display);font-size:22px;font-weight:800}
.rgx .it .rb{font-size:12px;color:var(--muted);font-weight:600}
.rgsheet .art{max-width:320px;margin:0 auto;border-radius:var(--r);overflow:hidden}
.rgsheet h3{font-family:var(--display);font-size:26px;text-transform:uppercase;margin-top:12px;line-height:1.05}
.rgsheet .opt{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.rgsheet .opt .chip{min-height:40px}
.rgsheet .lbl{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);font-weight:700;margin-top:14px}
.rgsheet .acts{display:flex;gap:8px;margin-top:16px;flex-wrap:wrap}.rgsheet .acts .btn{flex:1;min-width:140px}
`;document.head.appendChild(s)})();

/* ---------- page ---------- */
let cat='all',LIVE=null,lsel=null;
const _shop=window.shopHTML;
window.shopHTML=function(){
  const h=_shop(),i=h.indexOf('<h3 class="shophead">');
  return !LIVE?h:i<0?h+liveHTML():h.slice(0,i)+liveHTML()+h.slice(i);
};
const redraw=()=>{if(typeof S!=='undefined'&&S.tab==='home'&&S.hpage==='shop'&&typeof renderHome==='function'){const v=document.getElementById('v-home'),y=v?v.scrollTop:0;renderHome();if(v)v.scrollTop=y}};
document.addEventListener('click',e=>{
  const c=e.target.closest('[data-rgcat]');if(c){cat=c.dataset.rgcat;redraw();return}
});

/* ---------- connected: the club's Printful store ---------- */
const catOf=n=>/hat|cap|beanie|visor/i.test(n)?'hats':/polo|tee\b|t-shirt|shirt|hoodie|zip|pullover|jacket|crew/i.test(n)?'apparel':/ball|marker|towel|head ?cover|divot|tees/i.test(n)?'golf':'fan';
const uniq=a=>[...new Set(a.filter(Boolean))];
const pimg=u=>`<img src="${esc(u)}" alt="" loading="lazy" style="width:100%;aspect-ratio:1/1;object-fit:cover;background:#fff;display:block">`;
function liveHTML(){
  const list=LIVE.filter(p=>cat==='all'||catOf(p.name)===cat),rbOn=!!window.RNGCBUCKS&&!RNGCBUCKS.hidden&&typeof S!=='undefined'&&S.member;
  return `<div class="rgx"><h3 class="shophead">The club collection</h3>
   <div class="card mock"><i class="ph-bold ph-package"></i><span><b>Made to order</b> by our print partner and shipped to your door. Buy checks out on the club store${rbOn?'; members can also trade Raider Bucks':''}.</span></div>
   <div class="cats" role="tablist">${CATS.map(([k,t])=>`<button class="chip" data-rgcat="${k}" aria-pressed="${cat===k}">${t}</button>`).join('')}</div>
   <div class="grid">${list.map(p=>`<button class="card it" data-rlp="${esc(p.id)}">${pimg(p.image)}<div class="b"><b>${esc(p.name)}</b>
     <div class="pr"><span class="usd">$${Math.round(p.usd)}</span>${rbOn?`<span class="rb">or ${RNGCBUCKS.fmtN(p.rb)} RB</span>`:''}</div></div></button>`).join('')||'<p class="sub">Nothing in this group yet.</p>'}</div></div>`;
}
const lv=()=>{const p=LIVE.find(x=>x.id===lsel.id);const v=p.variants.find(x=>(x.color||'')===(lsel.c||'')&&(x.size||'')===(lsel.z||''))||null;return {p,v}};
function lsheet(){
  const {p,v}=lv(),colors=uniq(p.variants.map(x=>x.color)),sizes=uniq(p.variants.filter(x=>(x.color||'')===(lsel.c||'')).map(x=>x.size));
  const rbOn=!!window.RNGCBUCKS&&!RNGCBUCKS.hidden&&S.member,bal=rbOn?RNGCBUCKS.balance():0,img=(v&&v.image)||p.image,usd=v?v.usd:p.usd,rb=v?v.rb:p.rb;
  openSheet(`<div class="rgsheet"><div class="art">${pimg(img)}</div><h3>${esc(p.name)}</h3>
   ${colors.length>1?`<div class="lbl">Color${lsel.c?': '+esc(lsel.c):''}</div><div class="opt">${colors.map(k=>`<button class="chip" data-rlc="${esc(k)}" aria-pressed="${lsel.c===k}">${esc(k)}</button>`).join('')}</div>`:''}
   ${sizes.length>1?`<div class="lbl">Size</div><div class="opt">${sizes.map(z=>`<button class="chip" data-rlz="${esc(z)}" aria-pressed="${lsel.z===z}">${esc(z)}</button>`).join('')}</div>`:''}
   <div class="acts"><button class="btn" data-rlbuy><i class="ph-bold ph-shopping-cart"></i> Buy $${usd.toFixed(2).replace(/\.00$/,'')}</button>
    ${rbOn?`<button class="btn ghost" data-rltrade ${bal<rb?'disabled':''}><i class="ph-bold ph-coins"></i> ${bal<rb?RNGCBUCKS.fmtN(rb-bal)+' RB to go':'Trade '+RNGCBUCKS.fmtN(rb)+' RB'}</button>`:''}</div>
   <p class="meta" style="margin-top:12px">Made to order and shipped to you. Checkout is on the club store.</p></div>`);
}
const ST='AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');
function shipSheet(){
  const {p,v}=lv(),f=(id,l,ac,ex)=>`<label class="meta" for="${id}" style="display:block;margin:10px 0 4px">${l}</label><input class="field" id="${id}" autocomplete="${ac}" ${ex||''}>`;
  openSheet(`<div class="rgsheet"><h3 style="margin-top:0">Where should it go?</h3><p class="sub" style="margin:4px 0 8px">${esc(p.name)}${v.color||v.size?' - '+esc([v.color,v.size].filter(Boolean).join(', ')):''} for ${RNGCBUCKS.fmtN(v.rb)} RB. A club leader approves it, then it's made and shipped to you. We keep the address only until it ships.</p>
   <form id="rlShip">${f('shN','Name','name','maxlength="60" required')}${f('shA1','Street address','address-line1','maxlength="80" required')}${f('shA2','Apt or suite (optional)','address-line2','maxlength="80"')}${f('shC','City','address-level2','maxlength="40" required')}
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="meta" for="shS" style="display:block;margin:10px 0 4px">State</label><select class="field" id="shS" autocomplete="address-level1">${ST.map(x=>`<option ${x==='NV'?'selected':''}>${x}</option>`).join('')}</select></div>
   <div>${f('shZ','Zip','postal-code','inputmode="numeric" maxlength="10" required')}</div></div>
   <div class="acts"><button class="btn" type="submit"><i class="ph-bold ph-coins"></i> Trade ${RNGCBUCKS.fmtN(v.rb)} RB</button></div></form></div>`);
  const nm=$('#shN');if(nm&&S.name)nm.value=S.name;
}
document.addEventListener('click',e=>{
  if(!LIVE)return;
  const it=e.target.closest('[data-rlp]');if(it){const p=LIVE.find(x=>x.id===it.dataset.rlp);lsel={id:p.id,c:p.variants[0].color||'',z:''};
    const sz=uniq(p.variants.filter(x=>(x.color||'')===lsel.c).map(x=>x.size));if(sz.length<=1)lsel.z=sz[0]||'';lsheet();return}
  if(!lsel)return;
  const c=e.target.closest('[data-rlc]');if(c){lsel.c=c.dataset.rlc;const sz=uniq(LIVE.find(x=>x.id===lsel.id).variants.filter(x=>(x.color||'')===lsel.c).map(x=>x.size));if(!sz.includes(lsel.z))lsel.z=sz.length<=1?(sz[0]||''):'';lsheet();return}
  const z=e.target.closest('[data-rlz]');if(z){lsel.z=z.dataset.rlz;lsheet();return}
  if(e.target.closest('[data-rlbuy]')){const {p,v}=lv();if(!v){toast('Pick a size');return}if(p.buy)window.open(p.buy,'_blank','noopener');else toast('Checkout opens soon.');return}
  if(e.target.closest('[data-rltrade]')){const {v}=lv();if(!v){toast('Pick a size');return}shipSheet();return}
});
document.addEventListener('submit',e=>{
  if(!e.target||e.target.id!=='rlShip')return;e.preventDefault();
  const {v}=lv(),ship={name:$('#shN').value,address1:$('#shA1').value,address2:$('#shA2').value,city:$('#shC').value,state_code:$('#shS').value,zip:$('#shZ').value};
  RNGCBUCKS.redeemAsync('pf:'+v.id,{ship}).then(r=>{if(r.ok){closeSheet();toast('Requested. A club leader approves it, then it ships to you.');redraw()}else toast(r.why)});
});
if(window.RNGCBUCKS&&RNGCBUCKS.api())RNGCBUCKS.club('/shop/products').then(r=>{if(r&&Array.isArray(r.products)&&r.products.length){LIVE=r.products;redraw()}}).catch(()=>{});
})();
