/* Card payment in Elavon's pop-up card box, over our own page (David, Dec 4 2026).
   rngcPay(j, onBack): j is the club server's /store/checkout answer {order, k, url}.
   Elavon's url carries a one-time token; we open their pop-up with it. The card is typed into Elavon's box, never ours.
   Paid or declined: we go to /store/?o=..&k=..&ssl_txn_id=.. and the club server checks the payment with Elavon itself.
   Closed: onBack() puts the button back. Pop-up can't load: fall back to Elavon's full payment page, the old way. */
(function () {
  function full(j) { location.href = j.url; }
  function receipt(j, txn) {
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
  window.rngcPay = function (j, onBack) {
    var m = /^(https:\/\/api(?:\.demo)?\.convergepay\.com)\/hosted-payments\?ssl_txn_auth_token=([^&]+)$/.exec(j.url || '');
    if (!m || !j.order || !j.k) return full(j);   // test mode or anything else: same as before
    var tok = decodeURIComponent(m[2]);
    load(m[1] + '/hosted-payments/PayWithConverge.js').then(function () {
      try {
        window.PayWithConverge.open({ ssl_txn_auth_token: tok }, {
          onApproval: function (r) { receipt(j, r && r.ssl_txn_id); },
          onDeclined: function (r) { receipt(j, r && r.ssl_txn_id); },
          onCancelled: function () { if (onBack) onBack(); },
          onError: function () { full(j); }
        });
      } catch (e) { full(j); }
    }, function () { full(j); });
  };
})();
