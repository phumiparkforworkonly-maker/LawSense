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

  R.register = function (pattern, handler, opts) {
    routes.push({
      pattern, handler,
      // skeleton (ไม่บังคับ): ชื่อ preset ของ TLL.ui.skPage หรือ function ที่คืน Node
      // เมื่อระบุไว้ router จะวาดโครงร่างให้ paint ก่อนหนึ่งเฟรม แล้วค่อยเรนเดอร์หน้าจริง
      skeleton: opts && opts.skeleton || null,
      skeletonOpts: (opts && opts.skeletonOpts) || null,
    });
    return R;
  };
  R.fallback = function (handler) { notFound = handler; return R; };

  /** วาดโครงร่างลง #app-main — คืน false ถ้ายังไม่มีส่วนประกอบ (จะข้ามไปเรนเดอร์จริงทันที) */
  function paintSkeleton(sk, skOpts) {
    const main = document.getElementById('app-main');
    const UI = TLL.ui, U = TLL.util;
    if (!main || !UI || !UI.skPage) return false;
    while (main.firstChild) main.removeChild(main.firstChild);
    main.appendChild(typeof sk === 'function' ? sk(current) : UI.skPage(sk, skOpts));
    if (U && U.scrollToTop) U.scrollToTop(false);
    return true;
  }

  R.resolve = function () {
    const { path, query } = parseHash();
    const m = match(path);
    current = { path, query, params: m ? m.params : {}, name: m ? m.route.name : null };
    const route = m ? m.route : null;
    const handler = route ? route.handler : notFound;

    function run() {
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
    }

    // หน้าที่ประกาศ skeleton ไว้: ผ่อนการเรนเดอร์ไปหนึ่งเฟรมให้โครงร่างได้ paint ก่อน
    // จำเป็นกับหน้าที่สร้าง DOM หนัก — ไม่งั้นเบราว์เซอร์จะค้างหน้าเดิมจนเรนเดอร์เสร็จ
    if (route && route.skeleton && paintSkeleton(route.skeleton, route.skeletonOpts)) {
      // ห้ามพึ่ง requestAnimationFrame ลำพัง: rAF หยุดยิงเมื่อแท็บถูกซ่อน/อยู่พื้นหลัง
      // และในบางสภาพแวดล้อม headless — ถ้าไม่มีตัวสำรอง หน้าจะค้างเป็นโครงร่างตลอดไป
      // แท็บที่มองเห็น: double-rAF (~2 เฟรม) ชนะ ส่วน setTimeout เป็นตาข่ายรองรับ
      let ran = false;
      const go = () => { if (ran) return; ran = true; run(); };
      requestAnimationFrame(() => requestAnimationFrame(go));
      setTimeout(go, 80);
    } else {
      run();
    }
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
