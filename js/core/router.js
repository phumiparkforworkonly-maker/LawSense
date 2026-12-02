/* Thai Law Lab — core/router.js
   Hash router แบบง่าย: #/path/seg?query=value */
(function () {
  'use strict';
  const TLL = (window.TLL = window.TLL || {});
  const R = (TLL.router = {});

  let routes = [];
  let notFound = null;
  let current = { path: '/', params: {}, query: {} };
  const subs = new Set();

  function parseHash() {
    let h = location.hash || '#/';
    if (h[0] === '#') h = h.slice(1);
    const qi = h.indexOf('?');
    const path = (qi >= 0 ? h.slice(0, qi) : h) || '/';
    const query = {};
    if (qi >= 0) {
      new URLSearchParams(h.slice(qi + 1)).forEach((v, k) => { query[k] = v; });
    }
    return { path: path.replace(/\/+$/, '') || '/', query };
  }

  function match(path) {
    const segs = path.split('/').filter(Boolean);
    for (const r of routes) {
      const ps = r.pattern.split('/').filter(Boolean);
      if (ps.length !== segs.length) continue;
      const params = {};
      let ok = true;
      for (let i = 0; i < ps.length; i++) {
        if (ps[i][0] === ':') params[ps[i].slice(1)] = decodeURIComponent(segs[i]);
        else if (ps[i] !== segs[i]) { ok = false; break; }
      }
      if (ok) return { route: r, params };
    }
    return null;
  }

  R.register = function (pattern, handler) { routes.push({ pattern, handler }); return R; };
  R.fallback = function (handler) { notFound = handler; return R; };

  R.resolve = function () {
    const { path, query } = parseHash();
    const m = match(path);
    current = { path, query, params: m ? m.params : {}, name: m ? m.route.name : null };
    const handler = m ? m.route.handler : notFound;
    try {
      if (handler) handler(current);
      else if (routes.length) routes[0].handler(current);
    } catch (e) {
      console.error('[router]', path, e);
      const main = document.getElementById('app-main');
      if (main) main.innerHTML = '<div class="empty-state"><p>เกิดข้อผิดพลาดในการแสดงหน้านี้</p><p class="small muted">' +
        String(e && e.message || e).replace(/</g, '&lt;') + '</p></div>';
    }
    subs.forEach((f) => { try { f(current); } catch (e) { } });
    return current;
  };

  R.go = function (hash) {
    const target = hash[0] === '#' ? hash : '#' + hash;
    if (location.hash === target) R.resolve();
    else location.hash = target;
  };
  R.replace = function (hash) {
    const target = hash[0] === '#' ? hash : '#' + hash;
    history.replaceState(null, '', target);
    R.resolve();
  };
  R.current = () => current;
  R.onChange = (fn) => { subs.add(fn); return () => subs.delete(fn); };

  R.start = function () {
    window.addEventListener('hashchange', () => R.resolve());
    R.resolve();
  };
})();
