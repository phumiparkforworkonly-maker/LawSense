/* Thai Law Lab — core/vlist.js
   Virtual list สำหรับรายการยาว (มาตราหลายร้อยรายการ) — เรนเดอร์เฉพาะที่มองเห็น */
(function () {
  'use strict';
  const TLL = (window.TLL = window.TLL || {});
  const U = TLL.util;
  const V = (TLL.vlist = {});

  /**
   * @param {HTMLElement} host  คอนเทนเนอร์ที่มี height คงที่ + overflow:auto
   * @param {Array} items
   * @param {number} rowH ความสูงแถว (px)
   * @param {function(item, index): Node} render
   * @param {object} opt { overscan }
   */
  V.mount = function (host, items, rowH, render, opt) {
    opt = opt || {};
    const overscan = opt.overscan || 6;
    U.clear(host);
    host.classList.add('vlist');
    const inner = U.h('div', { class: 'vlist-inner' });
    inner.style.height = (items.length * rowH) + 'px';
    host.appendChild(inner);

    let rendered = { from: -1, to: -1 };
    const pool = [];

    function paint() {
      const scrollTop = host.scrollTop;
      const viewH = host.clientHeight;
      let from = Math.floor(scrollTop / rowH) - overscan;
      let to = Math.ceil((scrollTop + viewH) / rowH) + overscan;
      from = U.clamp(from, 0, items.length);
      to = U.clamp(to, 0, items.length);
      if (from === rendered.from && to === rendered.to) return;
      rendered = { from, to };
      U.clear(inner);
      inner.style.height = (items.length * rowH) + 'px';
      const frag = document.createDocumentFragment();
      for (let i = from; i < to; i++) {
        const node = render(items[i], i);
        if (!node) continue;
        node.classList.add('vlist-item');
        node.style.top = (i * rowH) + 'px';
        node.style.height = rowH + 'px';
        frag.appendChild(node);
      }
      inner.appendChild(frag);
    }

    host.addEventListener('scroll', U.throttle(paint, 40), { passive: true });
    window.addEventListener('resize', U.throttle(paint, 80));
    paint();
    return {
      refresh(newItems) { items = newItems; rendered = { from: -1, to: -1 }; paint(); },
      scrollToIndex(i) { host.scrollTop = i * rowH; },
      destroy() { U.clear(host); },
    };
  };
})();
