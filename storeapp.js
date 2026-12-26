/* The App Store and Google Play version of the club app (David, Dec 26 2026). The store apps open this same live site, and this file says so:
   window.RNGCSTORE is 'ios' or 'android' inside them and '' everywhere else, so the website never changes.
   Left out of the store version only: ESPN's scores, news and team logos, and the "put the app on your phone" steps.
   iPhone: the app adds RNGCApp to the browser name. Android: the app starts at ?store=android, remembered for that tab only. */
(function(){
'use strict';
var v='';
try{
  if(/\bRNGCApp\//.test(navigator.userAgent))v='ios';
  else{
    var q=(new URLSearchParams(location.search)).get('store');
    if(q==='android'||q==='ios')sessionStorage.setItem('rngc-store',q);
    else if(/^android-app:\/\/com\.raidernationgolfclub\.app/.test(document.referrer))sessionStorage.setItem('rngc-store','android');
    v=sessionStorage.getItem('rngc-store')||'';
  }
}catch(e){}
window.RNGCSTORE=v;
/* BETTING OFF EVERYWHERE, website too (David, Dec 26 2026: "That's a feature we can bring back in later if we want to"): side bets, skins
   pots, money in old rounds and the Raiders betting line. Only hidden: nothing saved is deleted, and rounds keep storing what they did.
   true brings it back on the website; the store version should stay without it. Raider Bucks: HIDDEN in bucks.js. Fantasy: FANTASY_ON in index.html */
window.RNGCBETS=false;
/* the fantasy code isn't loaded now, so clear its old saved copy off the phone (the app only clears files that were replaced) */
addEventListener('load',function(){try{
  if(window.caches&&!document.querySelector('script[src*="fantasy.js"]'))caches.keys().then(function(k){k.forEach(function(n){caches.open(n).then(function(c){c.delete('/fantasy.js?v=3')})})}).catch(function(){})
}catch(e){}});
if(v){
  document.documentElement.classList.add('storeapp');
  /* the iPhone app can't take the site's web alerts yet, so version 1 shows no alert switches there */
  if(v==='ios'){var s=document.createElement('style');s.textContent='[data-rl="alerts"],.mnudge,.rl-card,[data-storehide]{display:none!important}';document.head.appendChild(s)}
}
})();
