/* Thai Law Lab — ui/toast.js — การตอบกลับทุกการกระทำ */
(function () {
  'use strict';
  const TLL = (window.TLL = window.TLL || {});
  const U = TLL.util;

  let host = null;
  function ensure() {
    if (host) return host;
    host = document.getElementById('toast-host');
    if (!host) { host = U.h('div', { id: 'toast-host', 'aria-live': 'polite' }); document.body.appendChild(host); }
    return host;
  }

  const ICON = { ok: 'checkCircle', err: 'alert', info: 'info', warn: 'alert' };

  /**
   * @param {string} msg
   * @param {'ok'|'err'|'info'|'warn'} kind
   * @param {number} ms
   */
  TLL.toast = function (msg, kind, ms) {
    kind = kind || 'info';
    const el = U.h('div', { class: 'toast ' + kind, role: 'status' });
    el.appendChild(TLL.icon(ICON[kind] || 'info', 16));
    el.appendChild(U.h('span', { text: msg }));
    ensure().appendChild(el);
    const life = ms || (kind === 'err' ? 5200 : 2800);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 240);
    }, life);
    return el;
  };
})();
