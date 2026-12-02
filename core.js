/* Store core: shared UI kit (modal, spinner, toast), device identity and the backend client.
   Backend rules: every request is plain text (Content-Type text/plain) so the browser never sends a CORS preflight. */
(function () {
  'use strict';
  var DV = window.DV = {};

  /* PASTE YOUR GOOGLE APPS SCRIPT WEB APP URL HERE (the one ending in /exec) */
  DV.API = 'PASTE_WEB_APP_URL_HERE';

  var css = '.dvm-ov{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:3000;display:flex;align-items:center;justify-content:center}' +
    '.dvm-box{width:92%;max-height:88dvh;overflow-y:auto;background:#fff;border-radius:20px;padding:22px;display:flex;flex-direction:column;gap:14px;color:#121212}' +
    '.dvm-t{color:#0A3F8F;font-size:23px;font-weight:900;line-height:1.3}' +
    '.dvm-b{font-size:19px;line-height:1.55;display:flex;flex-direction:column;gap:12px}' +
    '.dvm-a{display:flex;flex-direction:column;gap:10px}' +
    '.dvb{width:100%;min-height:56px;border:3px solid #E9B93C;border-radius:999px;background:#0A3F8F;color:#fff;font-family:inherit;font-size:clamp(17px,4.9vw,20px);font-weight:900;line-height:1.2;padding:10px 16px;white-space:nowrap;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px;text-decoration:none;-webkit-tap-highlight-color:transparent}' +
    '.dvb:active{transform:scale(.97)}.dvb:disabled{opacity:.55}' +
    '.dvb.ghost{background:#fff;color:#0A3F8F;border-color:#0A3F8F}.dvb.gold{background:#E9B93C;color:#0A3F8F;border-color:#0A3F8F}.dvb.red{background:#C62828;border-color:#C62828}.dvb.wa{background:#25D366;border-color:#fff}' +
    '.dvb svg{width:24px;height:24px;flex-shrink:0}' +
    '.dvi{width:100%;border:2px solid rgba(10,63,143,.25);border-radius:14px;padding:12px 14px;background:#fff;color:#121212;font-family:inherit;font-size:19px}' +
    'textarea.dvi{min-height:90px;resize:vertical;line-height:1.5}' +
    '.dvl{font-size:17px;font-weight:700;color:#0A3F8F}' +
    '.dvsp{position:fixed;inset:0;z-index:4000;background:rgba(255,255,255,.55);display:flex;align-items:center;justify-content:center}' +
    '.dvsp i{width:56px;height:56px;border:6px solid #DDE5F2;border-top-color:#0A3F8F;border-radius:50%;animation:dvsp .8s linear infinite}' +
    '@keyframes dvsp{to{transform:rotate(360deg)}}' +
    '.dvto{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:5000;background:#323232;color:#fff;font-size:17px;border-radius:999px;padding:12px 22px;width:max-content;max-width:92%;text-align:center;box-shadow:0 4px 14px rgba(0,0,0,.3)}';
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  DV.h = function (tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  var h = DV.h;
  DV.get = function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  DV.set = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  DV.wat = function () { return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' }); };

  DV.toast = function (msg) {
    var t = h('div', 'dvto', msg);
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3000);
  };
  var spEl = null;
  DV.spin = function (on) {
    if (on && !spEl) { spEl = h('div', 'dvsp'); spEl.appendChild(h('i')); document.body.appendChild(spEl); }
    if (!on && spEl) { spEl.parentNode.removeChild(spEl); spEl = null; }
  };
  /* one reusable modal for confirmations, warnings, selections and forms */
  DV.modal = function (o) {
    var ov = h('div', 'dvm-ov'), bx = h('div', 'dvm-box'), mb = h('div', 'dvm-b'), ac = h('div', 'dvm-a');
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    if (o.title) bx.appendChild(h('h3', 'dvm-t', o.title));
    if (typeof o.body === 'string') mb.appendChild(h('p', '', o.body)); else if (o.body) mb.appendChild(o.body);
    bx.appendChild(mb);
    function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
    (o.actions || [{ t: 'OK' }]).forEach(function (a) {
      var b = h('button', 'dvb ' + (a.k || ''), a.t);
      b.type = 'button';
      b.onclick = function () { if (a.f && a.f(close) === false) return; close(); };
      ac.appendChild(b);
    });
    bx.appendChild(ac); ov.appendChild(bx); document.body.appendChild(ov);
    return close;
  };
  DV.notice = function (title, msg) { DV.modal({ title: title, body: msg }); };

  /* the store accepts Nigerian Naira only */
  DV.money = function (n) { return '\u20A6' + (Number(n) || 0).toLocaleString('en-NG', { maximumFractionDigits: 2 }); };
  DV.copy = async function (text) {
    try { await navigator.clipboard.writeText(text); DV.toast('Copied.'); return; } catch (e) {}
    var t = document.createElement('textarea');
    t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); DV.toast('Copied.'); } catch (e) { DV.toast('Press and hold to copy.'); }
    document.body.removeChild(t);
  };

  /* device identity: rebuilt on every visit, so clearing browser storage cannot reset daily limits */
  var idCache = null;
  async function fingerprint() {
    var n = navigator, c = '', g = '';
    try {
      var cv = document.createElement('canvas'); cv.width = 200; cv.height = 40;
      var x = cv.getContext('2d'); x.textBaseline = 'top'; x.font = '16px Arial'; x.fillStyle = '#069'; x.fillText('store 1234', 4, 4);
      c = cv.toDataURL().slice(-80);
    } catch (e) {}
    try {
      var gl = document.createElement('canvas').getContext('webgl'), ex = gl && gl.getExtension('WEBGL_debug_renderer_info');
      g = ex ? gl.getParameter(ex.UNMASKED_RENDERER_WEBGL) : '';
    } catch (e) {}
    var s = [n.userAgent, n.language, (n.languages || []).join(','), n.platform, n.hardwareConcurrency, n.deviceMemory, n.maxTouchPoints,
      Math.max(screen.width, screen.height) + 'x' + Math.min(screen.width, screen.height), screen.colorDepth, window.devicePixelRatio,
      (Intl.DateTimeFormat().resolvedOptions() || {}).timeZone, c, g].join('|');
    if (window.crypto && crypto.subtle) {
      var b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
      return 'D' + Array.from(new Uint8Array(b)).map(function (v) { return v.toString(16).padStart(2, '0'); }).join('').slice(0, 40);
    }
    var k = 5381; for (var i = 0; i < s.length; i++) k = ((k << 5) + k + s.charCodeAt(i)) | 0;
    return 'D' + Math.abs(k).toString(36) + s.length;
  }
  DV.ident = async function () {
    if (idCache) return idCache;
    var d = await fingerprint(), u = null;
    try { u = localStorage.getItem('dv_uid'); } catch (e) {}
    if (!u) {
      u = 'U' + Array.from(crypto.getRandomValues(new Uint8Array(10))).map(function (v) { return v.toString(16).padStart(2, '0'); }).join('');
      try { localStorage.setItem('dv_uid', u); } catch (e) {}
    }
    idCache = { u: u, d: d };
    return idCache;
  };
  /* visitor details for analytics, fetched only when a visitor does something (ipapi) */
  DV.meta = async function () {
    try { var m = sessionStorage.getItem('dv_meta'); if (m) return JSON.parse(m); } catch (e) {}
    var o = { la: navigator.language || '', pl: navigator.platform || '', sc: screen.width + 'x' + screen.height, ua: navigator.userAgent || '' };
    try {
      var ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, 2500);
      var r = await fetch('https://ipapi.co/json/', { signal: ac.signal });
      clearTimeout(t);
      var j = await r.json();
      o.ci = j.city || ''; o.re = j.region || ''; o.co = j.country_name || ''; o.isp = j.org || ''; o.tz = j.timezone || '';
    } catch (e) {}
    try { sessionStorage.setItem('dv_meta', JSON.stringify(o)); } catch (e) {}
    return o;
  };

  /* plain-text POST: no custom headers, so no CORS preflight */
  DV.post = async function (body) {
    if (!DV.API || DV.API.indexOf('PASTE') === 0) return null;
    try {
      var r = await fetch(DV.API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' });
      return await r.json();
    } catch (e) { return { ok: false, msg: 'Network problem. Please check your connection and try again.' }; }
  };
  /* buyer-intent events wait on the phone and travel with the next request */
  DV.queue = function (ev, pid) {
    var q = DV.get('dv_q') || [];
    q.push([ev, pid || '']);
    DV.set('dv_q', q.slice(-30));
  };
  DV.send = async function (body) {
    var id = await DV.ident(), q = DV.get('dv_q') || [], n = Math.min(q.length, 10), mt = null;
    body.u = id.u; body.d = id.d;
    if (n) body.ev = q.slice(0, n);
    try { mt = JSON.parse(sessionStorage.getItem('dv_meta')); } catch (e) {}
    if (mt && !body.m) body.mt = mt;
    var r = await DV.post(body);
    if (n && r && r.ok) DV.set('dv_q', (DV.get('dv_q') || []).slice(n));
    return r;
  };
})();
