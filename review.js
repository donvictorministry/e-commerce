/* Store review engine: per-product ratings, reviews, helpful votes and author replies.
   Mounted inside a product page with DVReviews.mount(host, { i: productId, t: title }).
   Reviews load when a visitor opens a product (an explicit action). Never on app open. */
(function () {
  'use strict';
  var DV = window.DV, h = DV.h;

  var css = '.rv{display:flex;flex-direction:column;gap:14px;width:100%}' +
    '.rv-h{color:#0A3F8F;font-size:23px;font-weight:900;line-height:1.3}' +
    '.rv-sum{display:flex;gap:16px;align-items:center}' +
    '.rv-avg{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:96px}' +
    '.rv-avg b{font-size:48px;line-height:1;color:#121212;font-weight:900}' +
    '.rv-avg small{font-size:17px;color:#303030}' +
    '.rv-bars{flex:1;display:flex;flex-direction:column;gap:6px;min-width:0}' +
    '.rv-bar{display:flex;align-items:center;gap:8px;font-size:17px;color:#303030}' +
    '.rv-bar i{flex:1;height:10px;border-radius:5px;background:#DDE5F2;overflow:hidden;display:block}' +
    '.rv-bar u{display:block;height:100%;background:#0A3F8F;text-decoration:none}' +
    '.rv-stars{display:inline-flex;gap:2px}' +
    '.rv-st{display:inline-flex;border:0;background:none;padding:0}' +
    '.rv-st svg{width:22px;height:22px;fill:#CBD3E1;display:block}.rv-st.on svg{fill:#E9B93C}' +
    '.rv-big .rv-st svg{width:42px;height:42px}' +
    '.rv-rate{display:flex;flex-direction:column;align-items:center;gap:8px}.rv-rate p{font-size:19px;font-weight:500;color:#303030}' +
    '.rv-card{background:#F0F4FA;border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:8px}' +
    '.rv-top{display:flex;align-items:center;gap:12px}' +
    '.rv-av{width:44px;height:44px;border-radius:50%;background:#0A3F8F;color:#E9B93C;font-weight:900;font-size:19px;display:flex;align-items:center;justify-content:center;flex-shrink:0}' +
    '.rv-who{display:flex;flex-direction:column;min-width:0}.rv-who b{font-size:19px;color:#121212}.rv-who small{font-size:17px;color:#303030}' +
    '.rv-meta .rv-st svg{width:18px;height:18px}' +
    '.rv-tx{font-size:19px;line-height:1.55;color:#121212;overflow-wrap:anywhere}' +
    '.rv-reply{background:#fff;border-left:4px solid #E9B93C;border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:4px}' +
    '.rv-reply b{font-size:17px;color:#0A3F8F}.rv-reply p{font-size:19px;line-height:1.5;overflow-wrap:anywhere}' +
    '.rv-help{align-self:flex-start;min-height:44px;border:2px solid #0A3F8F;background:#fff;color:#0A3F8F;border-radius:999px;padding:6px 18px;font-size:17px;font-weight:900;font-family:inherit;cursor:pointer;white-space:nowrap}' +
    '.rv-help.done{background:#0A3F8F;color:#fff}' +
    '.rv-pick{width:100%;min-height:52px;text-align:left;border:2px solid rgba(10,63,143,.25);border-radius:14px;background:#fff;font-family:inherit;font-size:19px;padding:10px 14px}';
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var STAR = '<svg viewBox="0 0 24 24"><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg>';
  function stars(n, cls) {
    var s = h('span', 'rv-stars ' + (cls || ''));
    for (var i = 0; i < 5; i++) { var x = h('span', 'rv-st' + (i < Math.round(n) ? ' on' : '')); x.innerHTML = STAR; s.appendChild(x); }
    return s;
  }
  var VOTED = DV.get('dv_voted') || {};
  var CACHE = DV.get('dv_rvc') || {};

  function mount(host, prod) {
    var S = CACHE[prod.i] || {};
    host.innerHTML = '';

    function save() { CACHE[prod.i] = { cfg: S.cfg, sum: S.sum, items: S.items, more: S.more }; DV.set('dv_rvc', CACHE); }
    function apply(r) {
      if (!r || !r.ok) return false;
      if (r.cfg) S.cfg = r.cfg;
      if (r.sum) S.sum = r.sum;
      if (r.items) { S.items = r.items; S.more = !!r.more; }
      save();
      return true;
    }

    function render() {
      host.innerHTML = '';
      var c = S.cfg || {};
      if (c.re === false) return;
      var w = h('div', 'rv'), all = S.sum || { n: 0, a: 0, d: [0, 0, 0, 0, 0] };
      w.appendChild(h('h2', 'rv-h', 'Ratings & Reviews'));
      var sum = h('div', 'rv-sum'), avg = h('div', 'rv-avg');
      avg.appendChild(h('b', '', all.n ? all.a.toFixed(1) : '0.0'));
      avg.appendChild(stars(all.a));
      avg.appendChild(h('small', '', all.n + (all.n === 1 ? ' rating' : ' ratings')));
      var bars = h('div', 'rv-bars');
      for (var i = 5; i >= 1; i--) {
        var row = h('div', 'rv-bar'), tr = h('i'), fl = h('u');
        fl.style.width = (all.n ? Math.round(all.d[i - 1] / all.n * 100) : 0) + '%';
        tr.appendChild(fl); row.appendChild(h('span', '', String(i))); row.appendChild(tr); bars.appendChild(row);
      }
      sum.appendChild(avg); sum.appendChild(bars); w.appendChild(sum);

      if (c.sub !== false || c.ra !== false) {
        var rate = h('div', 'rv-rate'), big = h('span', 'rv-stars rv-big');
        rate.appendChild(h('p', '', 'Tap a star to rate'));
        for (var k = 1; k <= 5; k++) (function (n) {
          var b = h('button', 'rv-st'); b.type = 'button'; b.innerHTML = STAR; b.setAttribute('aria-label', n + ' star');
          b.onclick = function () { openForm(n); };
          big.appendChild(b);
        })(k);
        rate.appendChild(big); w.appendChild(rate);
        var wb = h('button', 'dvb', 'Write a review'); wb.type = 'button';
        wb.onclick = function () { openForm(0); };
        w.appendChild(wb);
      }
      if (c.ur !== false) {
        if (!S.items) w.appendChild(h('p', 'rv-tx', 'Loading reviews...'));
        else {
          if (!S.items.length) w.appendChild(h('p', 'rv-tx', 'No reviews yet. Be the first to share your thoughts.'));
          S.items.forEach(function (x) { w.appendChild(card(x, c)); });
          if (S.more) {
            var mb = h('button', 'dvb ghost', 'Show more reviews'); mb.type = 'button';
            mb.onclick = function () { load(S.items.length); };
            w.appendChild(mb);
          }
        }
      }
      host.appendChild(w);
    }

    function card(x, c) {
      var d = h('div', 'rv-card'), top = h('div', 'rv-top'), who = h('div', 'rv-who');
      top.appendChild(h('div', 'rv-av', (x.u || 'R').charAt(0)));
      who.appendChild(h('b', '', 'Reader ' + x.u)); who.appendChild(h('small', '', x.d));
      top.appendChild(who); d.appendChild(top);
      var m = h('div', 'rv-meta'); m.appendChild(stars(x.s)); d.appendChild(m);
      d.appendChild(h('p', 'rv-tx', x.x));
      if (x.r) {
        var rp = h('div', 'rv-reply');
        rp.appendChild(h('b', '', "Author's reply")); rp.appendChild(h('p', '', x.r)); d.appendChild(rp);
      }
      if (c.vo !== false) {
        var b = h('button', 'rv-help' + (VOTED[x.i] ? ' done' : ''), (VOTED[x.i] ? 'Helpful ' : 'Helpful? ') + '(' + x.h + ')');
        b.type = 'button'; b.onclick = function () { vote(x); };
        d.appendChild(b);
      }
      return d;
    }

    async function load(off) {
      if (off) DV.spin(true);
      var r = await DV.send({ a: 'reviews', p: prod.i, o: off, n: off ? 8 : Math.max(8, Math.min(40, (S.items && S.items.length) || 8)) });
      if (off) DV.spin(false);
      if (r && r.ok) {
        if (off && r.items) r.items = (S.items || []).concat(r.items);
        apply(r); render();
      } else if (off && r) DV.notice('Reviews', r.msg || 'Unable to load reviews right now.');
    }

    async function vote(x) {
      if (VOTED[x.i]) { DV.toast('You already marked this as helpful.'); return; }
      DV.spin(true);
      var m = await DV.meta(), r = await DV.send({ a: 'vote', r: x.i, m: m });
      DV.spin(false);
      if (r && r.ok) { x.h = r.h; VOTED[x.i] = 1; DV.set('dv_voted', VOTED); save(); render(); DV.toast('Thanks for your feedback.'); }
      else if (r) DV.notice('Helpful vote', r.msg || 'Unable to record your vote.');
    }

    function openForm(pre) {
      var c = S.cfg || {}, max = c.max || 400, rating = pre || 0, body = h('div', 'dvm-b');
      body.appendChild(h('p', 'dvl', 'Your rating'));
      var sr = h('span', 'rv-stars rv-big'), sb = [];
      function paint() { sb.forEach(function (b, i) { b.className = 'rv-st' + (i < rating ? ' on' : ''); }); }
      for (var i = 1; i <= 5; i++) (function (n) {
        var b = h('button', 'rv-st'); b.type = 'button'; b.innerHTML = STAR; b.setAttribute('aria-label', n + ' star');
        b.onclick = function () { rating = n; paint(); };
        sb.push(b); sr.appendChild(b);
      })(i);
      paint(); body.appendChild(sr);
      body.appendChild(h('p', 'dvl', 'Your review (optional for a quick rating)'));
      var ta = h('textarea', 'dvi'); ta.maxLength = max; ta.placeholder = 'Share your thoughts about ' + prod.t;
      var cnt = h('p', '', '0/' + max); cnt.style.cssText = 'font-size:17px;text-align:right;color:#303030';
      ta.oninput = function () { cnt.textContent = ta.value.length + '/' + max; };
      body.appendChild(ta); body.appendChild(cnt);
      DV.modal({ title: 'Rate & Review', body: body, actions: [
        { t: 'Submit', f: function (close) { submit(close); return false; } },
        { t: 'Cancel', k: 'ghost' }] });

      async function submit(close) {
        var txt = ta.value.trim();
        if (!rating) { DV.toast('Please tap a star rating.'); return; }
        if (txt && txt.length < 5) { DV.toast('Please write a little more.'); return; }
        DV.spin(true);
        var m = await DV.meta(), isRev = !!txt;
        var r = await DV.send({ a: isRev ? 'review' : 'rate', p: prod.i, s: rating, x: txt, m: m });
        DV.spin(false);
        if (r && r.ok) {
          close(); apply(r); render();
          var b2 = h('div', 'dvm-b');
          b2.appendChild(h('p', '', isRev ? r.msg : 'Thank you for rating.'));
          if (isRev && r.status === 'Pending') b2.appendChild(h('p', '', 'It will appear once it has been approved.'));
          DV.modal({ title: 'Thank you', body: b2 });
        } else if (r) DV.notice('Unable to submit', r.msg || 'Something went wrong. Please try again.');
      }
    }

    render();
    load(0);
  }

  window.DVReviews = { mount: mount };
})();
