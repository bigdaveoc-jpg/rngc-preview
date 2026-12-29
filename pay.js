/* Card payment in Elavon's pop-up card box, over our own page (David, Dec 4 2026).
   rngcPay(j, onBack, opt): j is the club server's /store/checkout answer {order, k, url}.
   opt = {api: club server address, email: buyer email for the invoice}.
   Elavon's url carries a one-time token; we open their pop-up with it. The card is typed into Elavon's box, never ours.
   On a big screen we show our own invoice on the left and Elavon's box a bit bigger on the right (David: "make the box
   2 times bigger along with more of a formal pay break down and invoice", then "make the credit card area smaller": 1.2x). We only move and scale Elavon's frame; we never
   touch what's inside it. Phones keep Elavon's normal box.
   Paid or declined: we go to /store/?o=..&k=..&ssl_txn_id=.. and the club server checks the payment with Elavon itself.
   Closed: onBack() puts the button back. Pop-up can't load: fall back to Elavon's full payment page, the old way. */
(function () {
  // Elavon's box inside its frame (measured Dec 4 2026): about 100px from the top, full width less ~10px a side.
  var FW = 520, FH = 572, CLIP = 88, CARD = 400, GAP = 40;
  var wrap = null, frame = null, onResize = null;

  // Converge's one Redirect URL brings buyers back to /store/back/ with the invoice number; the key stays in this browser.
  function full(j) { try { if (j.order && j.k) localStorage.setItem('rngc-k-' + j.order, j.k); } catch (e) {} location.href = j.url; }
  function receipt(j, r) {
    var txn = r && r.ssl_txn_id;
    try {   // Elavon's own answer rides along; the server trusts it only when order, amount and txn all match (Dec 5 2026)
      var keep = {};
      for (var key in (r || {})) if (/^ssl_/.test(key) && !/card_number$|token/.test(key) || key === 'ssl_card_number') keep[key] = String(r[key]).slice(0, 80);
      if (keep.ssl_card_number) keep.ssl_card_number = keep.ssl_card_number.slice(-4);
      sessionStorage.setItem('rngc-res-' + j.order, JSON.stringify(keep));
    } catch (e) {}
    close();
    location.href = '/store/?o=' + encodeURIComponent(j.order) + '&k=' + encodeURIComponent(j.k) +
      (txn ? '&ssl_txn_id=' + encodeURIComponent(txn) : '');
  }
  function load(src) {
    return new Promise(function (ok, no) {
      if (window.PayWithConverge) return ok();
      var s = document.createElement('script'), t = setTimeout(no, 8000);
      s.src = src; s.onload = function () { clearTimeout(t); window.PayWithConverge ? ok() : no(); };
      s.onerror = function () { clearTimeout(t); no(); };
      document.head.appendChild(s);
    });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function money(c) { return '$' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  function scale() {
    var W = innerWidth, H = innerHeight;
    return Math.min(1.2, (H - 40) / (FH - CLIP), (W - CARD - GAP - 48) / FW);
  }
  function close() {
    if (onResize) removeEventListener('resize', onResize);
    if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap);
    wrap = frame = onResize = null;
  }
  // An order's lines (shipping, sales tax, card processing) come worked out from the club server, never from the page.
  window.rngcLines = function (o) {
    var l = o.lines || [];
    return l.length || o.needAddress ? [{ label: 'Items', amt: o.subtotal }].concat(l) : [];
  };
  // Credit card or debit card, shown only when the club passes on the card fee. Debit never pays it (card company rule).
  window.rngcPayWith = function (pct) {
    return '<div class="paywith" role="group" aria-label="Pay with"><button type="button" data-paycard="credit" aria-pressed="true">Credit card</button>' +
      '<button type="button" data-paycard="debit" aria-pressed="false">Debit card</button></div><p class="muted help paynote">Credit cards add ' + pct + '% for card processing. Debit cards don\'t.</p>';
  };

  function invoice(o, opt) {
    var d = new Date((o.at || Date.now() / 1000) * (o.at > 1e12 ? 1 : 1000));
    var date = isNaN(d) ? new Date() : d;
    var rows = (o.items || []).map(function (i) {
      return '<tr><td>' + esc(i.name) + '</td><td class="q">' + (i.qty || 1) + '</td><td class="a">' + money(i.price * (i.qty || 1)) + '</td></tr>';
    }).join('');
    return '<div class="rp-head"><div class="rp-club">RAIDER NATION GOLF CLUB</div><div class="rp-title">Invoice</div></div>' +
      '<div class="rp-body">' +
      '<div class="rp-meta"><div><span>Invoice no.</span><b>' + esc(o.id) + '</b></div>' +
      '<div><span>Date</span><b>' + date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + '</b></div></div>' +
      '<div class="rp-to"><span>Billed to</span><b>' + esc(o.name) + '</b>' + (opt && opt.email ? '<div>' + esc(opt.email) + '</div>' : '') + '</div>' +
      '<table class="rp-t"><thead><tr><th>Item</th><th class="q">Qty</th><th class="a">Amount</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="rp-line"><span>Subtotal</span><span>' + money(o.subtotal == null ? o.total : o.subtotal) + '</span></div>' +
      (o.lines || []).map(function (l) { return '<div class="rp-line"><span>' + esc(l.label) + '</span><span>' + money(l.amt) + '</span></div>'; }).join('') +
      '<div class="rp-line rp-total"><span>Total due, USD</span><span>' + money(o.total) + '</span></div>' +
      '<p class="rp-note">Your card statement will show ALPHA TEAM GOLF. Card details go straight to Elavon, our card processor; the club never sees your card number.</p>' +
      '<p class="rp-foot">Powered by ATG</p></div>';
  }
  var CSS = '#rngcPayWrap{position:fixed;inset:0;z-index:2147483646;background:radial-gradient(ellipse at 30% 20%,#c3c9d1 0%,#8a929e 35%,#2b2f35 75%,#000 100%)}' +
    '#rngcPayWrap .rp-card{position:absolute;width:' + CARD + 'px;background:#fff;color:#1a1a1a;border-radius:4px;overflow:hidden;' +
    'font:15px/1.45 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.5)}' +
    '#rngcPayWrap .rp-head{background:#000;color:#fff;padding:18px 22px;border-bottom:3px solid #c3c9d1}' +
    '#rngcPayWrap .rp-club{font-weight:800;letter-spacing:.08em;font-size:14px}' +
    '#rngcPayWrap .rp-title{font-size:26px;font-weight:700;margin-top:2px}' +
    '#rngcPayWrap .rp-body{padding:18px 22px 16px}' +
    '#rngcPayWrap .rp-meta{display:flex;gap:24px;margin-bottom:14px}' +
    '#rngcPayWrap .rp-meta span,#rngcPayWrap .rp-to span{display:block;font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#666}' +
    '#rngcPayWrap .rp-to{margin-bottom:14px}#rngcPayWrap .rp-to div{color:#444;font-size:14px}' +
    '#rngcPayWrap .rp-t{width:100%;border-collapse:collapse;margin-bottom:8px}' +
    '#rngcPayWrap .rp-t th{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#666;text-align:left;border-bottom:1px solid #ccc;padding:6px 0}' +
    '#rngcPayWrap .rp-t td{padding:9px 0;border-bottom:1px solid #eee;vertical-align:top}' +
    '#rngcPayWrap .q{text-align:center;width:44px}#rngcPayWrap .a{text-align:right;width:90px}' +
    '#rngcPayWrap .rp-line{display:flex;justify-content:space-between;padding:5px 0}' +
    '#rngcPayWrap .rp-total{border-top:2px solid #000;margin-top:4px;padding-top:9px;font-weight:800;font-size:19px}' +
    '#rngcPayWrap .rp-note{font-size:13px;color:#555;margin:14px 0 0}' +
    '#rngcPayWrap .rp-rc{position:absolute;font:12px/1.4 system-ui,Segoe UI,Arial,sans-serif;color:#ddd;text-align:center}#rngcPayWrap .rp-rc a{color:#fff}#rngcPayWrap .rp-foot{font-size:12px;color:#888;margin:10px 0 0;letter-spacing:.04em}';

  // Elavon's white box starts ~100px down its frame and is ~338px tall (measured Dec 4 2026).
  // David: "make it the same height as the invoice to the left" -> scale the box to the invoice's height, tops lined up.
  var BOXTOP = 100, BOXH = 338, SIDE = 10;   // David: no black edge around the card box, clip to the white box only
  function layout() {
    if (!wrap || !frame) return;
    var W = innerWidth, H = innerHeight, card = wrap.firstChild, ch = card.offsetHeight;
    var s = Math.max(1, Math.min(ch / BOXH, (W - CARD - GAP - 48) / FW, (H - 40) / BOXH));
    var total = CARD + GAP + FW * s, x0 = Math.max(24, (W - total) / 2), top = Math.max(20, (H - Math.max(ch, BOXH * s)) / 2);
    card.style.left = x0 + 'px';
    card.style.top = top + 'px';
    var set = function (k, v) { frame.style.setProperty(k, v, 'important'); };
    set('width', FW + 'px'); set('height', FH + 'px');
    set('left', (x0 + CARD + GAP) + 'px'); set('top', (top - BOXTOP * s) + 'px');
    set('transform-origin', '0 0'); set('transform', 'scale(' + s.toFixed(3) + ')');
    set('clip-path', 'inset(' + BOXTOP + 'px ' + SIDE + 'px ' + (FH - BOXTOP - BOXH - 1) + 'px ' + SIDE + 'px)'); set('background', 'transparent');
    // the clip hides Elavon's reCAPTCHA badge, so Google's required notice goes under the box instead
    var rc = wrap.querySelector('.rp-rc');
    rc.style.left = (x0 + CARD + GAP + SIDE * s) + 'px'; rc.style.top = (top + BOXH * s + 10) + 'px'; rc.style.width = ((FW - 2 * SIDE) * s) + 'px';
  }
  function big(j, opt) {
    if (scale() < 1 || !opt || !opt.api) return;            // phone or small window: Elavon's normal box
    fetch(opt.api + '/store/order', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order: j.order, k: j.k }) }).then(function (r) { return r.json(); }).then(function (x) {
      var o = x && x.order; if (!o) return;
      var tries = 0;
      (function find() {
        var f = [].slice.call(document.querySelectorAll('iframe')).filter(function (f) { return /convergepay\.com\/hosted-payments/.test(f.src); })[0];
        if (!f) { if (++tries < 40) setTimeout(find, 150); return; }
        if (!document.getElementById('rngcPayCss')) {
          var st = document.createElement('style'); st.id = 'rngcPayCss'; st.textContent = CSS; document.head.appendChild(st);
        }
        wrap = document.createElement('div'); wrap.id = 'rngcPayWrap';
        wrap.innerHTML = '<div class="rp-card" role="region" aria-label="Invoice">' + invoice(o, opt) + '</div>' +
          '<div class="rp-rc">Protected by reCAPTCHA. Google <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Privacy Policy</a> and <a href="https://policies.google.com/terms" target="_blank" rel="noopener">Terms</a> apply.</div>';
        document.body.appendChild(wrap);
        frame = f; layout();
        onResize = function () { if (scale() < 1) { close(); location.reload(); } else layout(); };
        addEventListener('resize', onResize);
      })();
    }).catch(function () {});
  }

  // What Elavon said when the box declines or errors goes to our error log (no card numbers), so we can see why.
  function tell(opt, what, r) {
    try {
      var keep = [];
      if (r && typeof r === 'object') { for (var k in r) if (!/card|token|cvv|exp/i.test(k)) keep.push(k + ':' + String(r[k]).slice(0, 60)); }
      else if (r) keep.push(String(r).slice(0, 200));
      fetch(((opt && opt.api) || '') + '/log/error', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ msg: 'Elavon pop-up ' + what + ': ' + keep.join(' | ').slice(0, 280), src: 'pay.js', page: location.pathname, ua: navigator.userAgent }) });
    } catch (e) {}
  }

  window.rngcPay = function (j, onBack, opt) {
    var m = /^(https:\/\/api(?:\.demo)?\.convergepay\.com)\/hosted-payments\?ssl_txn_auth_token=([^&]+)$/.exec(j.url || '');
    if (!m || !j.order || !j.k) return full(j);   // test mode or anything else: same as before
    // Dec 5 2026 stopgap (David: "Full page + Ross"): Elavon's pop-up never reaches Elavon, so every payment goes to
    // Elavon's full card page and Ross marks it paid from the "check Converge" email. Delete this line once Elavon fixes the pop-up.
    if (window.RNGC_POPUP !== true) return full(j);
    var tok = decodeURIComponent(m[2]);
    load(m[1] + '/hosted-payments/PayWithConverge.js').then(function () {
      try {
        window.PayWithConverge.open({ ssl_txn_auth_token: tok }, {
          onApproval: function (r) { receipt(j, r); },
          onDeclined: function (r) { tell(opt, 'declined', r); receipt(j, r); },
          onCancelled: function () { close(); if (onBack) onBack(); },
          onError: function (e) { tell(opt, 'error', e); close(); full(j); }
        });
        // Dec 5 2026 (Elavon help study): Elavon's box stays stock size. Our scale + clip (big) hid its reCAPTCHA and
        // is the top suspect for declines that never reach Elavon. big() is kept but no longer called.
      } catch (e) { close(); full(j); }
    }, function () { full(j); });
  };
})();
