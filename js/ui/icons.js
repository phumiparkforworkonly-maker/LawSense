/* Thai Law Lab — ui/icons.js
   ไอคอน SVG แบบ inline (stroke-based, ใช้ currentColor) */
(function () {
  'use strict';
  const TLL = (window.TLL = window.TLL || {});

  const P = {
    // navigation
    home: 'M3 10.5 12 3l9 7.5M5.5 9.5V20a1 1 0 0 0 1 1H10v-6h4v6h3.5a1 1 0 0 0 1-1V9.5',
    book: 'M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 0 4 22.5zM4 17.5A2.5 2.5 0 0 1 6.5 15H20',
    play: 'M6 4.5v15l13-7.5z',
    quiz: 'M9.1 9a3 3 0 1 1 4.2 2.8c-.8.4-1.3 1.2-1.3 2.1v.6M12 18h.01M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19',
    chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
    scale: 'M12 3v18M7 21h10M12 6 5 9m7-3 7 3M5 9 2 16a3.5 3.5 0 0 0 6 0zM19 9l-3 7a3.5 3.5 0 0 0 6 0z',
    // actions
    search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
    sun: 'M12 17.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM12 1.5v2M12 20.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1.5 12h2M20.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
    moon: 'M20.5 14.3A8.5 8.5 0 1 1 9.7 3.5a6.8 6.8 0 0 0 10.8 10.8',
    bookmark: 'M6 3.5h12v18l-6-4.2-6 4.2z',
    bookmarkFill: 'M6 3.5h12v18l-6-4.2-6 4.2z',
    check: 'M4.5 12.5 9.5 17.5 20 7',
    checkCircle: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0zM8 12.2l2.7 2.7L16.4 9',
    close: 'M6 6l12 12M18 6 6 18',
    chevRight: 'M9 5l7 7-7 7',
    chevLeft: 'M15 5l-7 7 7 7',
    chevDown: 'M5 9l7 7 7-7',
    arrowLeft: 'M19 12H5M11 6l-6 6 6 6',
    arrowRight: 'M5 12h14M13 6l6 6-6 6',
    external: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
    copy: 'M9 9h10v12H9zM5 15H4V3h12v1',
    refresh: 'M20.5 12a8.5 8.5 0 1 1-2.5-6M20.5 3.5V9H15',
    filter: 'M3 5h18l-7 8v6l-4 2v-8z',
    menu: 'M3 6h18M3 12h18M3 18h18',
    // status / info
    alert: 'M12 3 1.8 20.5h20.4zM12 9.5v5M12 17.8h.01',
    info: 'M12 21.5a9.5 9.5 0 1 0 0-19 9.5 9.5 0 0 0 0 19zM12 11v5.5M12 7.6h.01',
    shield: 'M12 2.5 4 6v6c0 5 3.4 8.6 8 9.5 4.6-.9 8-4.5 8-9.5V6z',
    heart: 'M12 20.5S3.5 15 3.5 9.2A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 8.5 2.8c0 5.8-8.5 11.3-8.5 11.3',
    box: 'M21 8.5 12 3.5 3 8.5v7l9 5 9-5zM3 8.5l9 5 9-5M12 13.5v7',
    unlock: 'M6 11h12v10H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0',
    lock: 'M6 11h12v10H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11',
    chat: 'M21 12a8 8 0 0 1-8 8H4l2-3.2A8 8 0 1 1 21 12z',
    file: 'M14 2.5H6.5v19h11V7zM14 2.5V7h3.5',
    globe: 'M12 21.5a9.5 9.5 0 1 0 0-19 9.5 9.5 0 0 0 0 19zM2.8 9.5h18.4M2.8 14.5h18.4M12 2.5c2.6 2.6 3.9 6 3.9 9.5s-1.3 6.9-3.9 9.5c-2.6-2.6-3.9-6-3.9-9.5s1.3-6.9 3.9-9.5',
    briefcase: 'M3 8h18v12H3zM9 8V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V8M3 13h18',
    cart: 'M2.5 3h2.6l2.4 12h11L21 7H6M9.5 20.5a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4zM17.5 20.5a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4z',
    car: 'M4.5 16.5h15M3 16.5v-4l2-5h14l2 5v4M6.5 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM17.5 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
    history: 'M3.5 12a8.5 8.5 0 1 0 2.6-6.1M3.5 4v4.5H8M12 7.5V12l3 1.8',
    list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
    target: 'M12 21.5a9.5 9.5 0 1 0 0-19 9.5 9.5 0 0 0 0 19zM12 16.8a4.8 4.8 0 1 0 0-9.6 4.8 4.8 0 0 0 0 9.6zM12 13.6a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2',
    sparkle: 'M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4zM18.5 16l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z',
    gavel: 'M13.5 3.5 20 10l-2.5 2.5L11 6zM9.5 7.5 16 14M3 21h9M11.5 12.5 6 18',
    tree: 'M6 4h4v16H6zM6 9h10v4H6',
  };

  /** คืน SVG element (ไม่ใช่ string) — size = px */
  TLL.icon = function (name, size, cls) {
    const d = P[name];
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.9');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    if (size) { svg.setAttribute('width', size); svg.setAttribute('height', size); }
    if (cls) svg.setAttribute('class', cls);
    if (!d) return svg;
    d.split(/(?=M(?=[^M]*$))/);
    // path ทั้งหมดในสตริงคั่นด้วย M — แตกเป็นหลาย path เพื่อความปลอดภัย
    const parts = d.split('M').filter(Boolean).map((s) => 'M' + s.trim());
    for (const pth of parts) {
      const el = document.createElementNS(ns, 'path');
      el.setAttribute('d', pth);
      svg.appendChild(el);
    }
    return svg;
  };

  /** เวอร์ชันคืน HTML string (ใช้ใน innerHTML) */
  TLL.iconHTML = function (name, size) {
    const d = P[name];
    if (!d) return '';
    const s = size || 20;
    const parts = d.split('M').filter(Boolean).map((x) => `<path d="M${x.trim()}"/>`).join('');
    return `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${parts}</svg>`;
  };

  TLL.ICON_NAMES = Object.keys(P);
})();
