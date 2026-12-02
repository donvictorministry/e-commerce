/* E-commerce & Education Store: home, categories, search, product pages, cart, QR payment, order tracking and help.
   Everything sold here is digital. There is no delivery: once a payment is confirmed, the buyer's links appear in My Orders.
   Backend traffic: the catalog loads once on a first visit, then refreshes when the visitor taps or scrolls
   (at most every 10 seconds) and once an hour while the app stays open. Everything else is an explicit action. */
(function () {
  'use strict';
  var DV = window.DV, h = DV.h;

  var STEPS = [
    'Choose what you need and add it to your cart.',
    'Place your order, then pay by scanning the QR code.',
    'Submit your payment details on WhatsApp.',
    'Once we confirm, your links appear in My Orders.'
  ];

  function ic(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; }
  var I = {
    home: ic('<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>'),
    grid: ic('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'),
    cart: ic('<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/>'),
    orders: ic('<path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'),
    help: ic('<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4"/><circle cx="12" cy="17.5" r=".6" fill="currentColor"/>'),
    search: ic('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'),
    arrow: ic('<path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/>').replace('stroke-width="2"', 'stroke-width="2.6"'),
    chev: ic('<path d="M9 18l6-6-6-6"/>'),
    star: '<svg viewBox="0 0 24 24"><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg>',
    wa: ic('<path d="M3 21l1.6-4.8A9 9 0 1 1 8 19.4L3 21z"/><path d="M9 9c0 3 3 6 6 6l1.5-1.5-2-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-2L9 9z"/>')
  };

  var S = DV.get('dv_shop') || { items: null, banners: [], faq: [], cfg: null, v: null };
  var DET = DV.get('dv_det') || {};
  var cart = DV.get('dv_cart') || [];          /* [{ i, a }]  a = amount for pay-what-you-wish items */
  var ORD = DV.get('dv_orders') || [];         /* orders kept on this phone: no account needed */
  var tab = 'home', $top = document.getElementById('top'), $view = document.getElementById('view'), $tabs = document.getElementById('tabs');
  var el = {}, timers = {};

  function cfg() { return S.cfg || {}; }
  function money(n) { return DV.money(n); }
  function prod(id) { return (S.items || []).filter(function (p) { return p.i === id; })[0]; }
  function priceText(p) { return p.pt === 'Free' ? 'Free' : p.pt === 'Donation' ? (p.p > 0 ? 'From ' + money(p.p) : 'Choose amount') : money(p.p); }
  function amountOf(l, p) { return p.pt === 'Free' ? 0 : p.pt === 'Donation' ? (Number(l.a) || 0) : p.p; }
  function cartTotal() { var t = 0; cart.forEach(function (l) { var p = prod(l.i); if (p) t += amountOf(l, p); }); return t; }
  function saveCart() { DV.set('dv_cart', cart); badge(); }
  function waLink(text) { var n = cfg().wa; return n ? 'https://wa.me/' + n + (text ? '?text=' + encodeURIComponent(text) : '') : ''; }
  function discount(p) { return p.op > p.p && p.p > 0 ? Math.round((1 - p.p / p.op) * 100) : 0; }
  function btn(text, cls, fn) { var b = h('button', 'dvb ' + (cls || ''), text); b.type = 'button'; if (fn) b.onclick = fn; return b; }
  function iconBtn(svg, text, cls, fn) { var b = btn('', cls, fn); b.innerHTML = svg; b.appendChild(h('span', '', text)); return b; }

  /* ---------- pictures with a safe fallback ---------- */
  function pic(src, label, cls) {
    var box = h('div', cls || 'pim'), letter = (label || '?').charAt(0).toUpperCase();
    if (src) {
      var i = h('img'); i.src = src; i.alt = label; i.loading = 'lazy';
      i.onerror = function () { if (i.parentNode) i.parentNode.removeChild(i); box.textContent = letter; };
      box.appendChild(i);
    } else box.textContent = letter;
    return box;
  }

  /* ---------- product card ---------- */
  function pcard(p) {
    var c = h('article', 'pcd'), im = h('button', 'pim'); im.type = 'button';
    var inner = pic(p.im, p.t, 'pim'); while (inner.firstChild) im.appendChild(inner.firstChild); if (!p.im) im.textContent = p.t.charAt(0).toUpperCase();
    var d = discount(p); if (d) im.appendChild(h('span', 'off', '-' + d + '%'));
    im.onclick = function () { openProduct(p); };
    c.appendChild(im);
    var b = h('div', 'pbd'), n = h('button', 'pn', p.t); n.type = 'button'; n.onclick = function () { openProduct(p); };
    b.appendChild(n);
    var pr = h('div', 'pr', priceText(p)); if (p.op > p.p && p.p > 0) pr.appendChild(h('span', 'po', money(p.op)));
    b.appendChild(pr);
    if (p.rn) { var r = h('div', 'rt'); r.innerHTML = I.star; r.appendChild(h('span', '', p.ra.toFixed(1) + ' (' + p.rn + ')')); b.appendChild(r); }
    var inCart = cart.some(function (l) { return l.i === p.i; });
    var a = h('button', 'ab', p.so ? 'Full' : inCart ? 'In cart' : 'Add to cart'); a.type = 'button'; a.disabled = !!p.so;
    a.onclick = function () { add(p); a.textContent = 'In cart'; };
    b.appendChild(a); c.appendChild(b);
    return c;
  }
  function row(title, list, onAll, extra) {
    var s = h('section', 'sec' + (extra ? ' ' + extra : '')), hd = h('div', 'sh');
    hd.appendChild(h('h2', '', title));
    if (extra === 'deal' && deadline() > Date.now()) { var cd = h('span', 'cd'); hd.appendChild(cd); countdown(cd); }
    else if (onAll) { var a = h('button', '', 'See all'); a.type = 'button'; a.onclick = onAll; hd.appendChild(a); }
    s.appendChild(hd);
    var r = h('div', 'hrow'); list.slice(0, 12).forEach(function (p) { r.appendChild(pcard(p)); });
    s.appendChild(r);
    return s;
  }
  function deadline() { var d = cfg().de; return d ? Date.parse(d.replace(' ', 'T') + ':00+01:00') || 0 : 0; }
  function countdown(node) {
    function tick() {
      var s = Math.max(0, Math.floor((deadline() - Date.now()) / 1000));
      if (!s) { node.textContent = 'Ended'; return; }
      node.textContent = 'Ends in ' + String(Math.floor(s / 3600)).padStart(2, '0') + ':' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    }
    tick(); clearInterval(timers.cd); timers.cd = setInterval(tick, 1000);
  }

  /* ---------- categories ---------- */
  function cats() {
    var m = {}, out = [];
    (S.items || []).forEach(function (p) { var k = p.c || 'General'; if (!m[k]) { m[k] = { n: k, c: 0, im: p.im }; out.push(m[k]); } m[k].c++; if (!m[k].im) m[k].im = p.im; });
    return out;
  }

  /* ---------- chrome: top bar and bottom tabs ---------- */
  function buildChrome() {
    $top.innerHTML = '';
    var tt = h('div', 'tt'); el.title = h('h1');
    el.cb = h('button', 'cb'); el.cb.type = 'button'; el.cb.innerHTML = I.cart; el.cb.setAttribute('aria-label', 'Cart');
    el.cb.onclick = function () { showTab('cart'); };
    tt.appendChild(el.title); tt.appendChild(el.cb);
    var sb = h('button', 'sb'); sb.type = 'button'; sb.innerHTML = I.search; sb.appendChild(h('span', '', 'Search books, courses, programs'));
    sb.onclick = openSearch;
    $top.appendChild(tt); $top.appendChild(sb);

    $tabs.innerHTML = '';
    el.tabBtn = {};
    [['home', 'Home', I.home], ['cats', 'Categories', I.grid], ['cart', 'Cart', I.cart], ['orders', 'My Orders', I.orders], ['help', 'Help', I.help]].forEach(function (t) {
      var b = h('button'); b.type = 'button'; b.innerHTML = t[2]; b.appendChild(h('span', '', t[1]));
      b.onclick = function () { showTab(t[0]); };
      el.tabBtn[t[0]] = b; $tabs.appendChild(b);
    });
    el.tabBadge = h('span', 'bdg'); el.tabBtn.cart.appendChild(el.tabBadge);
  }
  function badge() {
    var n = cart.filter(function (l) { return S.items === null || prod(l.i); }).length;
    [el.cbBadge, el.tabBadge].forEach(function (b) { if (b && b.parentNode) b.parentNode.removeChild(b); });
    el.cbBadge = null;
    el.tabBadge = h('span', 'bdg', String(n)); el.tabBadge.style.display = n ? '' : 'none'; el.tabBtn.cart.appendChild(el.tabBadge);
    if (n) { el.cbBadge = h('span', 'bdg', String(n)); el.cb.appendChild(el.cbBadge); }
  }
  function showTab(t) {
    tab = t; clearInterval(timers.cd); clearInterval(timers.ban);
    Object.keys(el.tabBtn).forEach(function (k) { el.tabBtn[k].className = k === t ? 'on' : ''; });
    $view.innerHTML = '';
    ({ home: renderHome, cats: renderCats, cart: renderCart, orders: renderOrders, help: renderHelp })[t]($view);
    window.scrollTo && window.scrollTo(0, 0);
  }
  function renderCurrent() { el.title.textContent = cfg().sn || 'Store'; document.title = cfg().sn || 'Store'; badge(); showTab(tab); }

  /* ---------- home ---------- */
  function msg(t) { var c = h('section', 'sec pad'); c.appendChild(h('p', 'empty', t)); return c; }
  function renderHome(v) {
    if (S.items === null) { v.appendChild(msg('Loading...')); return; }
    if (S.banners && S.banners.length) v.appendChild(slider(S.banners));
    var cs = cats();
    if (cs.length) {
      var s = h('section', 'sec'), hd = h('div', 'sh'), r = h('div', 'crow');
      hd.appendChild(h('h2', '', 'Shop by category'));
      var all = h('button', '', 'See all'); all.type = 'button'; all.onclick = function () { showTab('cats'); }; hd.appendChild(all);
      cs.forEach(function (c) { r.appendChild(catButton(c, 'cat')); });
      s.appendChild(hd); s.appendChild(r); v.appendChild(s);
    }
    if (!S.items.length) { v.appendChild(msg('Products will appear here soon.')); return; }
    var deals = S.items.filter(function (p) { return discount(p); });
    if (deals.length) v.appendChild(row('Flash Deals', deals, function () { openList('Flash Deals', function (p) { return discount(p); }); }, 'deal'));
    var feat = S.items.filter(function (p) { return p.f; });
    if (feat.length) v.appendChild(row('Top picks', feat, function () { openList('Top picks', function (p) { return p.f; }); }));
    cs.slice(0, 6).forEach(function (c) {
      var list = S.items.filter(function (p) { return (p.c || 'General') === c.n; });
      v.appendChild(row(c.n, list, function () { openCategory(c.n); }));
    });
    var al = h('section', 'sec'), hd2 = h('div', 'sh'); hd2.appendChild(h('h2', '', 'All products'));
    var g = h('div', 'pgrid'); S.items.slice(0, 20).forEach(function (p) { g.appendChild(pcard(p)); });
    al.appendChild(hd2); al.appendChild(g);
    if (S.items.length > 20) al.appendChild(btn('See all products', 'ghost', function () { openList('All products', function () { return true; }); }));
    v.appendChild(al);
  }
  function catButton(c, cls) {
    var b = h('button', cls); b.type = 'button';
    var ci = pic(c.im, c.n, 'ci'); b.appendChild(ci); b.appendChild(h('span', '', c.n));
    b.onclick = function () { openCategory(c.n); };
    return b;
  }
  function slider(list) {
    var w = h('div'), box = h('div', 'ban'), dots = h('div', 'dots'), ds = [];
    list.forEach(function (b, i) {
      var s = h('button', 'bs'); s.type = 'button';
      if (b.im) { var im = h('img'); im.src = b.im; im.alt = b.t || 'Offer'; im.onerror = function () { if (im.parentNode) im.parentNode.removeChild(im); }; s.appendChild(im); }
      if (b.t) s.appendChild(h('span', '', b.t));
      s.onclick = function () { bannerGo(b); };
      box.appendChild(s); var d = h('i', i ? '' : 'on'); ds.push(d); dots.appendChild(d);
    });
    w.appendChild(box);
    if (list.length > 1) {
      w.appendChild(dots);
      var idx = 0, hold = 0;
      box.addEventListener('scroll', function () { idx = Math.round(box.scrollLeft / Math.max(1, box.clientWidth)); ds.forEach(function (d, i) { d.className = i === idx ? 'on' : ''; }); });
      box.addEventListener('pointerdown', function () { hold = Date.now() + 8000; });
      timers.ban = setInterval(function () {
        if (Date.now() < hold || !box.scrollTo) return;
        idx = (idx + 1) % list.length; box.scrollTo({ left: idx * box.clientWidth, behavior: 'smooth' });
      }, 4500);
    }
    return w;
  }
  function bannerGo(b) {
    var g = b.g || '';
    if (g.indexOf('product:') === 0) { var p = prod(g.slice(8)); if (p) openProduct(p); }
    else if (g.indexOf('category:') === 0) openCategory(g.slice(9));
  }
  function renderCats(v) {
    var s = h('section', 'sec'), l = h('div', 'clist');
    s.appendChild(h('div', 'sh')).appendChild(h('h2', '', 'All categories'));
    var cs = cats(); if (!cs.length) s.appendChild(h('p', 'empty', 'Categories will appear here soon.'));
    cs.forEach(function (c) {
      var b = h('button', 'cl'); b.type = 'button'; b.appendChild(pic(c.im, c.n, 'ci'));
      var t = h('div'); t.style.cssText = 'flex:1;min-width:0;display:flex;flex-direction:column'; t.appendChild(h('b', '', c.n)); t.appendChild(h('small', '', c.c + (c.c === 1 ? ' item' : ' items')));
      b.appendChild(t); var ch = h('span'); ch.innerHTML = I.chev; ch.style.cssText = 'width:22px;height:22px;display:flex'; b.appendChild(ch);
      b.onclick = function () { openCategory(c.n); }; l.appendChild(b);
    });
    s.appendChild(l); v.appendChild(s);
  }

  /* ---------- full pages with a custom back arrow (the Android back button is not used) ---------- */
  var stack = [];
  function openPage(title, buildFn) {
    var pg = h('section', 'page'), hd = h('header', 'ph'), back = h('button', 'pback');
    back.type = 'button'; back.innerHTML = I.arrow; back.setAttribute('aria-label', 'Back'); back.onclick = closePage;
    hd.appendChild(back); hd.appendChild(h('h2', '', title)); pg.appendChild(hd);
    pg.style.zIndex = 100 + stack.length; pg.setAttribute('role', 'dialog'); pg.setAttribute('aria-modal', 'true');
    buildFn(pg);
    stack.push(pg); document.body.appendChild(pg); document.body.classList.add('lock');
    return pg;
  }
  function closePage() {
    var pg = stack.pop();
    if (pg && pg.parentNode) pg.parentNode.removeChild(pg);
    if (!stack.length) document.body.classList.remove('lock');
  }
  function closeAll() { while (stack.length) closePage(); }

  /* ---------- lists: category, deals, search (sort and filter) ---------- */
  function openCategory(name) { openList(name, function (p) { return (p.c || 'General') === name; }); }
  function openList(title, base, withSearch) {
    openPage(title, function (pg) {
      var sort = 'pop', type = 'All', q = '', min = 0, max = 0;
      var ctl = h('div', 'ctl'), sc = h('div', 'chips'), tc = h('div', 'chips'), grid = h('div', 'pgrid'), cnt = h('p', 'empty');
      if (withSearch) {
        var inp = h('input', 'dvi'); inp.type = 'search'; inp.placeholder = 'Search books, courses, programs'; inp.style.cssText = 'margin:0 12px;width:calc(100% - 24px);border-radius:999px';
        inp.oninput = function () { q = inp.value.trim().toLowerCase(); draw(); }; ctl.appendChild(inp);
        setTimeout(function () { try { inp.focus(); } catch (e) {} }, 50);
      }
      var types = []; (S.items || []).forEach(function (p) { if (base(p) && p.ty && types.indexOf(p.ty) < 0) types.push(p.ty); });
      [['pop', 'Popular'], ['lo', 'Price: low to high'], ['hi', 'Price: high to low'], ['top', 'Top rated']].forEach(function (s) {
        var c = h('button', 'chip' + (s[0] === sort ? ' on' : ''), s[1]); c.type = 'button';
        c.onclick = function () { sort = s[0]; Array.prototype.forEach.call(sc.children, function (x) { x.className = 'chip'; }); c.className = 'chip on'; draw(); }; sc.appendChild(c);
      });
      ctl.appendChild(sc);
      if (types.length > 1) ['All'].concat(types).forEach(function (t) {
        var c = h('button', 'chip' + (t === type ? ' on' : ''), t); c.type = 'button';
        c.onclick = function () { type = t; Array.prototype.forEach.call(tc.children, function (x) { x.className = 'chip'; }); c.className = 'chip on'; draw(); }; tc.appendChild(c);
      });
      if (types.length > 1) ctl.appendChild(tc);
      var pf = h('button', 'chip', 'Price filter'); pf.type = 'button'; pf.style.alignSelf = 'flex-start'; pf.style.marginLeft = '12px';
      pf.onclick = function () {
        var b = h('div', 'dvm-b'), a = h('input', 'dvi'), z = h('input', 'dvi');
        a.type = 'number'; z.type = 'number'; a.placeholder = 'Lowest price'; z.placeholder = 'Highest price'; a.value = min || ''; z.value = max || '';
        b.appendChild(a); b.appendChild(z);
        DV.modal({ title: 'Price filter', body: b, actions: [
          { t: 'Apply', f: function () { min = Number(a.value) || 0; max = Number(z.value) || 0; pf.textContent = (min || max) ? 'Price filter on' : 'Price filter'; draw(); } },
          { t: 'Clear', k: 'ghost', f: function () { min = 0; max = 0; pf.textContent = 'Price filter'; draw(); } }] });
      };
      ctl.appendChild(pf);
      pg.appendChild(ctl); pg.appendChild(cnt); pg.appendChild(grid);
      function draw() {
        var list = (S.items || []).filter(function (p) {
          return base(p) && (type === 'All' || p.ty === type) && (!q || (p.t + ' ' + p.s + ' ' + p.c + ' ' + p.ty).toLowerCase().indexOf(q) > -1) && (!min || p.p >= min) && (!max || p.p <= max);
        });
        if (sort === 'lo') list.sort(function (a, b) { return a.p - b.p; });
        else if (sort === 'hi') list.sort(function (a, b) { return b.p - a.p; });
        else if (sort === 'top') list.sort(function (a, b) { return (b.ra || 0) - (a.ra || 0) || (b.rn || 0) - (a.rn || 0); });
        else list.sort(function (a, b) { return (b.f ? 1 : 0) - (a.f ? 1 : 0); });
        cnt.textContent = list.length + (list.length === 1 ? ' result' : ' results');
        grid.innerHTML = ''; list.forEach(function (p) { grid.appendChild(pcard(p)); });
      }
      draw();
    });
  }
  function openSearch() { openList('Search', function () { return true; }, true); }

  /* ---------- cart ---------- */
  function add(p) {
    if (p.so) { DV.toast('Sorry, this one is full.'); return false; }
    if (cart.some(function (l) { return l.i === p.i; })) { DV.toast('Already in your cart.'); return true; }
    cart.push({ i: p.i, a: p.pt === 'Donation' ? p.p : 0 });
    saveCart(); DV.queue('AddToCart', p.i); DV.toast('Added to cart.');
    return true;
  }
  function renderCart(v) {
    cart = cart.filter(function (l) { return prod(l.i); }); DV.set('dv_cart', cart); badge();
    var s = h('section', 'sec pad');
    if (!cart.length) {
      s.appendChild(h('p', 'empty', 'Your cart is empty.'));
      s.appendChild(btn('Start shopping', '', function () { showTab('home'); }));
      v.appendChild(s); return;
    }
    cart.forEach(function (l) {
      var p = prod(l.i), ln = h('div', 'line'), lb = h('div', 'lb');
      var th = pic(p.im, p.t, 'th'); ln.appendChild(th);
      lb.appendChild(h('b', '', p.t));
      if (p.pt === 'Donation') {
        lb.appendChild(h('p', 'lbl', 'Your amount'));
        var inp = h('input', 'dvi'); inp.type = 'number'; inp.min = '0'; inp.inputMode = 'numeric'; inp.value = l.a ? String(l.a) : '';
        inp.oninput = function () { l.a = Math.max(0, Number(inp.value) || 0); DV.set('dv_cart', cart); tot.textContent = money(cartTotal()); };
        lb.appendChild(inp);
      } else lb.appendChild(h('p', 'pr', priceText(p)));
      var rm = btn('Remove', 'ghost sm', function () { cart = cart.filter(function (x) { return x !== l; }); saveCart(); showTab('cart'); });
      lb.appendChild(rm); ln.appendChild(lb); v.appendChild(ln);
    });
    var sum = h('section', 'card'), tr = h('div', 'tot'), tot = h('span', '', money(cartTotal()));
    tr.appendChild(h('span', '', 'Total')); tr.appendChild(tot); sum.appendChild(tr);
    sum.appendChild(h('p', 'info', 'Everything here is digital. There is no delivery: your links appear in My Orders once your payment is confirmed.'));
    sum.appendChild(btn('Checkout', 'gold', openCheckout));
    v.appendChild(sum);
  }

  /* ---------- product page ---------- */
  function openProduct(p) {
    DV.queue('ProductView', p.i);
    openPage(p.t, function (pg) {
      var gal = h('div', 'gal');
      function paintGallery() {
        gal.innerHTML = '';
        var d = DET[p.i], ims = d && d.ims && d.ims.length ? d.ims : (p.im ? [p.im] : []);
        if (!ims.length) { var z = h('div'); z.appendChild(pic('', p.t, 'pim')); gal.appendChild(z); }
        ims.forEach(function (u) { var z = h('div'); z.appendChild(pic(u, p.t, 'pim')); z.firstChild.style.cssText = 'aspect-ratio:auto;width:100%;height:100%'; gal.appendChild(z); });
      }
      paintGallery(); pg.appendChild(gal);

      var c = h('section', 'card');
      if (p.ty) c.appendChild(h('span', 'tag', p.ty));
      c.appendChild(h('h2', 'pt', p.t));
      var pb = h('p', 'pbig', priceText(p)); var d0 = discount(p);
      if (p.op > p.p && p.p > 0) { pb.appendChild(h('s', '', money(p.op))); pb.appendChild(h('em', '', '-' + d0 + '%')); }
      c.appendChild(pb);
      if (p.rn) { var r = h('div', 'rt'); r.innerHTML = I.star; r.appendChild(h('span', '', p.ra.toFixed(1) + ' (' + p.rn + ' ratings)')); c.appendChild(r); }
      pg.appendChild(c);

      var det = h('section', 'card'), hl = h('ul', 'hl'), desc = h('div');
      desc.style.cssText = 'display:flex;flex-direction:column;gap:10px';
      function paintDetails() {
        var d = DET[p.i] || {};
        hl.innerHTML = ''; (d.hl || []).forEach(function (x) { hl.appendChild(h('li', '', x)); });
        hl.style.display = (d.hl && d.hl.length) ? '' : 'none'; hlTitle.style.display = hl.style.display;
        desc.innerHTML = ''; String(d.d || p.s || '').split('\n').forEach(function (line) { if (line.trim()) desc.appendChild(h('p', 'note', line.trim())); });
      }
      var hlTitle = h('h3', 'lbl', 'What you get');
      det.appendChild(hlTitle); det.appendChild(hl); det.appendChild(h('h3', 'lbl', 'Description')); det.appendChild(desc);
      det.appendChild(h('p', 'info', 'How you get it: pay by QR code, submit your payment details on WhatsApp, and your link appears in My Orders once we confirm. No account is needed.'));
      paintDetails(); pg.appendChild(det);

      if (cfg().re !== false) {
        var rv = h('section', 'card'), host = h('div'); rv.appendChild(host); pg.appendChild(rv);
        if (window.DVReviews) window.DVReviews.mount(host, { i: p.i, t: p.t });
      }
      var sim = (S.items || []).filter(function (x) { return x.i !== p.i && x.c === p.c; });
      if (sim.length) pg.appendChild(row('More like this', sim, null));

      var bar = h('div', 'bar');
      bar.appendChild(btn(p.so ? 'Full' : 'Add to cart', 'ghost', function () { add(p); }));
      bar.appendChild(btn('Buy now', 'gold', function () { if (add(p)) openCheckout(); }));
      pg.appendChild(bar);

      if (!DET[p.i]) DV.send({ a: 'product', i: p.i }).then(function (res) {
        if (res && res.ok) { DET[p.i] = { d: res.d, hl: res.hl, ims: res.ims }; DV.set('dv_det', DET); paintGallery(); paintDetails(); }
      });
    });
  }

  /* ---------- checkout and QR payment ---------- */
  function openCheckout() {
    if (cfg().or === false) { DV.notice('Orders paused', 'Orders are paused right now. Please try again later.'); return; }
    var items = cart.filter(function (l) { return prod(l.i); });
    if (!items.length) { DV.toast('Your cart is empty.'); return; }
    DV.queue('CheckoutStart', items[0].i);
    openPage('Checkout', function (pg) {
      var saved = DV.get('dv_cust') || {}, f = h('section', 'card');
      function field(label, type, val, ph) {
        f.appendChild(h('p', 'lbl', label));
        var i = h(type === 'textarea' ? 'textarea' : 'input', 'dvi'); if (type !== 'textarea') i.type = type;
        i.value = val || ''; i.placeholder = ph || ''; f.appendChild(i); return i;
      }
      var fn = field('Your name', 'text', saved.n, 'Full name');
      var fp = field('WhatsApp or phone number', 'tel', saved.p, 'e.g. 08031234567');
      var fe = field('Email (optional)', 'email', saved.e, 'name@example.com');
      var ft = field('Note (optional)', 'textarea', '', 'Anything we should know?');
      pg.appendChild(f);
      var sm = h('section', 'card'); sm.appendChild(h('h3', 'lbl', 'Order summary'));
      items.forEach(function (l) { var p = prod(l.i), r = h('div', 'tot'); r.style.fontSize = '18px'; r.appendChild(h('span', '', p.t)); r.appendChild(h('span', '', money(amountOf(l, p)))); sm.appendChild(r); });
      var tr = h('div', 'tot'); tr.appendChild(h('span', '', 'Total')); tr.appendChild(h('span', '', money(cartTotal()))); sm.appendChild(tr);
      sm.appendChild(btn('Place order and get QR', 'gold', async function () {
        var n = fn.value.trim(), p = fp.value.trim(), e = fe.value.trim(), t = ft.value.trim();
        if (n.length < 2) { DV.toast('Please enter your name.'); return; }
        if (p.replace(/\D/g, '').length < 7) { DV.toast('Please enter a valid phone number.'); return; }
        DV.spin(true);
        var m = await DV.meta();
        var r = await DV.send({ a: 'order', n: n, ph: p, em: e, nt: t, m: m, items: items.map(function (l) { return { i: l.i, a: l.a }; }) });
        DV.spin(false);
        if (r && r.ok) {
          DV.set('dv_cust', { n: n, p: p, e: e });
          var rec = { id: r.id, ph: p, d: new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' }), tot: r.total, st: 'New', items: r.items.map(function (i) { return { i: i.i, t: i.t, im: i.im, a: i.a }; }), pay: r.bank, wa: r.wa };
          ORD.unshift(rec); DV.set('dv_orders', ORD.slice(0, 30));
          cart = []; saveCart(); closeAll(); showTab('orders'); openPay(rec);
        } else if (r) {
          DV.notice('Unable to place order', r.msg || 'Something went wrong. Please try again.');
          if (r.code === 'GONE' || r.code === 'STOCK') refresh(true);
        }
      }));
      pg.appendChild(sm);
    });
  }

  function openPay(o) {
    openPage('Pay for order', function (pg) {
      var c = h('section', 'card');
      c.appendChild(h('h2', 'pt', 'Order ' + o.id + ' placed'));
      c.appendChild(h('p', 'pbig', money(o.tot)));
      var acct = o.pay && (o.pay.b || o.pay.n || o.pay.a);
      if (o.tot > 0 && acct) {
        c.appendChild(h('p', 'lbl', 'Scan this QR code to see our payment details'));
        var qb = h('div', 'qrbox'), clip = function (s) { return String(s || '').slice(0, 40); };
        var text = 'PAY ' + money(o.tot) + '\nBank: ' + clip(o.pay.b) + '\nName: ' + clip(o.pay.n) + '\nAcct: ' + clip(o.pay.a) + '\nRef: ' + o.id;
        var svg = window.dvQR ? window.dvQR.render(text, '#0A3F8F', '#FFFFFF') : null;
        if (svg) qb.innerHTML = svg; else qb.appendChild(h('p', 'note', 'The QR code could not be drawn. Please message us on WhatsApp for the payment details.'));
        c.appendChild(qb);
        c.appendChild(h('p', 'info', 'Using one phone? Take a screenshot of this QR code, then scan it from your gallery or with Google Lens.'));
        if (cfg().pn) c.appendChild(h('p', 'info', cfg().pn));
      } else if (o.tot === 0) c.appendChild(h('p', 'info', 'No payment is needed for this order. Send us a message on WhatsApp and we will confirm it.'));
      else c.appendChild(h('p', 'info', 'We will send you the payment details on WhatsApp shortly.'));
      pg.appendChild(c);
      var s2 = h('section', 'card'); s2.appendChild(h('h3', 'lbl', 'Next steps'));
      var ol = h('ol', 'stp'); ['Scan the QR code and pay the exact amount.', 'Submit your payment details on WhatsApp.', 'Once we confirm, open My Orders and tap Check status to see your links.'].forEach(function (t) { ol.appendChild(h('li', '', t)); });
      s2.appendChild(ol);
      var items = o.items.map(function (i) { return i.t; }).join(', ');
      var w = (o.wa || cfg().wa) ? 'https://wa.me/' + (o.wa || cfg().wa) + '?text=' + encodeURIComponent('Hello, I have paid for order ' + o.id + ' (' + items + '). Amount: ' + money(o.tot) + '. Here are my payment details.') : '';
      if (w) { var a = h('a', 'dvb wa'); a.href = w; a.target = '_blank'; a.rel = 'noopener'; a.innerHTML = I.wa; a.appendChild(h('span', '', 'Submit payment details on WhatsApp')); a.addEventListener('click', function () { DV.queue('WhatsAppClick', ''); }); s2.appendChild(a); }
      s2.appendChild(btn('Go to My Orders', 'ghost', function () { closeAll(); showTab('orders'); }));
      pg.appendChild(s2);
    });
  }

  /* ---------- My Orders: no account, found by order number and phone ---------- */
  function renderOrders(v) {
    var s = h('section', 'sec pad'); s.appendChild(h('h2', 'sec-h', 'My Orders')); s.firstChild.style.cssText = 'color:#0A3F8F;font-size:21px;font-weight:900';
    if (!ORD.length) s.appendChild(h('p', 'empty', 'No orders on this phone yet. Ordered on another phone? Use Find my order below.'));
    v.appendChild(s);
    ORD.forEach(function (o) { v.appendChild(orderCard(o)); });
    var f = h('section', 'card'); f.appendChild(h('h3', 'lbl', 'Find my order'));
    var id = h('input', 'dvi'); id.placeholder = 'Order number'; id.autocapitalize = 'characters';
    var ph = h('input', 'dvi'); ph.type = 'tel'; ph.placeholder = 'Phone number used for the order';
    f.appendChild(id); f.appendChild(ph);
    f.appendChild(btn('Find order', '', async function () {
      if (!id.value.trim() || ph.value.replace(/\D/g, '').length < 7) { DV.toast('Enter your order number and phone number.'); return; }
      DV.spin(true); var r = await DV.send({ a: 'track', id: id.value, ph: ph.value }); DV.spin(false);
      if (r && r.ok) { saveTrack({ id: r.id, ph: ph.value, d: r.d, tot: r.tot, items: [] }, r); showTab('orders'); }
      else if (r) DV.notice('Order not found', r.msg || 'Please check the details and try again.');
    }));
    v.appendChild(f);
  }
  function saveTrack(o, r) {
    var cur = ORD.filter(function (x) { return x.id === r.id; })[0];
    if (!cur) { cur = o; ORD.unshift(cur); }
    cur.st = r.st; cur.tot = r.tot; cur.d = r.d;
    cur.items = r.items.map(function (i) { return { i: i.i, t: i.t, im: i.im, a: i.a, l: i.l, n: i.n }; });
    DV.set('dv_orders', ORD.slice(0, 30));
  }
  function orderCard(o) {
    var c = h('section', 'card');
    c.appendChild(h('h3', 'pt', 'Order ' + o.id)); c.firstChild.style.fontSize = '19px';
    c.appendChild(h('span', 'st ' + o.st, o.st === 'New' ? 'Awaiting payment confirmation' : o.st === 'Paid' ? 'Payment confirmed' : o.st === 'Delivered' ? 'Completed' : o.st));
    c.appendChild(h('p', 'note', o.d + ' - ' + money(o.tot)));
    var conf = o.st === 'Paid' || o.st === 'Delivered';
    (o.items || []).forEach(function (i) {
      var ln = h('div', 'line'); ln.style.padding = '8px 0'; ln.appendChild(pic(i.im, i.t, 'th')); var lb = h('div', 'lb'); lb.appendChild(h('b', '', i.t));
      if (conf && i.l) { var a = h('a', 'dvb gold'); a.href = i.l; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open my link'; lb.appendChild(a); }
      if (conf && i.n) lb.appendChild(h('p', 'note', i.n));
      ln.appendChild(lb); c.appendChild(ln);
    });
    if (o.st === 'New') {
      if (o.pay) c.appendChild(btn('Show payment QR', 'ghost', function () { openPay(o); }));
      var w = o.wa || cfg().wa;
      if (w) { var a2 = h('a', 'dvb wa'); a2.href = 'https://wa.me/' + w + '?text=' + encodeURIComponent('Hello, I have paid for order ' + o.id + '. Amount: ' + money(o.tot) + '. Here are my payment details.'); a2.target = '_blank'; a2.rel = 'noopener'; a2.innerHTML = I.wa; a2.appendChild(h('span', '', 'Submit payment details')); c.appendChild(a2); }
    }
    if (o.st !== 'Cancelled') c.appendChild(btn('Check status', 'ghost', async function () {
      DV.spin(true); var r = await DV.send({ a: 'track', id: o.id, ph: o.ph }); DV.spin(false);
      if (r && r.ok) { saveTrack(o, r); showTab('orders'); DV.toast(r.st === 'New' ? 'Still awaiting payment confirmation.' : 'Status updated.'); }
      else if (r) DV.notice('Unable to check', r.msg || 'Please try again.');
    }));
    c.appendChild(btn('Remove from this phone', 'ghost sm', function () { ORD = ORD.filter(function (x) { return x !== o; }); DV.set('dv_orders', ORD); showTab('orders'); }));
    return c;
  }

  /* ---------- Help: how it works, general FAQ, WhatsApp ---------- */
  function renderHelp(v) {
    var a = h('section', 'sec pad'); a.appendChild(h('h2', '', 'About us')); a.firstChild.style.cssText = 'color:#0A3F8F;font-size:21px;font-weight:900';
    a.appendChild(h('p', 'note', cfg().ab || cfg().tg || 'Welcome. Browse our digital products and order in minutes.')); v.appendChild(a);
    var hw = h('section', 'sec pad'); hw.appendChild(h('h2', '', 'How it works')); hw.firstChild.style.cssText = 'color:#0A3F8F;font-size:21px;font-weight:900';
    var ol = h('ol', 'stp'); STEPS.forEach(function (t) { ol.appendChild(h('li', '', t)); }); hw.appendChild(ol); v.appendChild(hw);
    var f = h('section', 'sec pad'); f.appendChild(h('h2', '', 'Frequently asked questions')); f.firstChild.style.cssText = 'color:#0A3F8F;font-size:21px;font-weight:900';
    (S.faq || []).forEach(function (q) {
      var it = h('div', 'fq'), b = h('button'); b.type = 'button'; b.appendChild(h('span', '', q.q)); var ch = h('span'); ch.innerHTML = I.chev; ch.style.cssText = 'width:22px;height:22px;display:flex'; b.appendChild(ch);
      it.appendChild(b); it.appendChild(h('p', '', q.a));
      b.onclick = function () { it.className = it.className.indexOf('on') > -1 ? 'fq' : 'fq on'; };
      f.appendChild(it);
    });
    if (!(S.faq || []).length) f.appendChild(h('p', 'empty', 'Questions and answers will appear here soon.'));
    v.appendChild(f);
    if (cfg().wa) {
      var c = h('section', 'sec pad'), w = h('a', 'dvb wa'); w.href = waLink(''); w.target = '_blank'; w.rel = 'noopener'; w.innerHTML = I.wa; w.appendChild(h('span', '', 'Chat with us on WhatsApp'));
      w.addEventListener('click', function () { DV.queue('WhatsAppClick', ''); }); c.appendChild(w); v.appendChild(c);
    }
  }

  /* ---------- keeping the catalog fresh ---------- */
  async function refresh(force) {
    var r = await DV.send({ a: 'catalog', v: force ? null : S.v });
    if (!r || !r.ok) return;
    var before = JSON.stringify([S.cfg, S.items, S.banners, S.faq]);
    if (r.cfg) S.cfg = r.cfg;
    if (r.items) { S.items = r.items; S.banners = r.banners || []; S.faq = r.faq || []; }
    S.v = r.v; DV.set('dv_shop', S);
    if (JSON.stringify([S.cfg, S.items, S.banners, S.faq]) !== before && !stack.length) renderCurrent();
    else if (JSON.stringify([S.cfg, S.items]) !== before) { el.title.textContent = cfg().sn || 'Store'; badge(); }
    announce();
  }
  var lastFresh = 0, busy = false;
  function interact() {
    if (busy || document.hidden || !navigator.onLine) return;
    try { if (!sessionStorage.getItem('dv_viewed')) { sessionStorage.setItem('dv_viewed', '1'); DV.send({ a: 'view' }); } } catch (e) {}
    if (Date.now() - lastFresh < 10000) return;
    busy = true; lastFresh = Date.now();
    refresh().then(function () { busy = false; }, function () { busy = false; });
  }
  function announce() {
    var a = cfg().an; if (!a || !a.x) return;
    if (DV.get('dv_ann') === a.i) return;
    DV.set('dv_ann', a.i); DV.modal({ title: 'Announcement', body: a.x });
  }

  buildChrome(); renderCurrent(); announce();
  if (S.items === null) { lastFresh = Date.now(); refresh(); }
  window.addEventListener('pointerdown', interact, true);
  window.addEventListener('scroll', interact, { capture: true, passive: true });
  setInterval(function () { if (navigator.onLine) refresh(); }, 3600000);
  if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
})();
