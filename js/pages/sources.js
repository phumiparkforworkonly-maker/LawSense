/* Thai Law Lab — pages/sources.js — หน้าแหล่งอ้างอิง + อรรถาภิธาน */
(function () {
  'use strict';
  const TLL = (window.TLL = window.TLL || {});
  const U = TLL.util;
  const P = (TLL.pages = TLL.pages || {});
  const C = () => TLL.ui;

  P.sources = function (params) {
    const R = TLL.registry;
    TLL.chrome.setActive('sources');
    TLL.chrome.sidebar(null); TLL.chrome.sidePanel(null);

    const all = R.allUsedSources();
    const out = [];
    out.push(C().breadcrumb([{ href: '#/', label: 'หน้าแรก' }, { label: 'แหล่งอ้างอิง' }]));
    out.push(U.h('h1', { text: 'แหล่งอ้างอิง' }));
    out.push(U.h('p', { class: 'muted', text: `รายการแหล่งทั้งหมดที่ถูกใช้ในเว็บนี้ แยกประเภทและค้นหาได้ · เครื่องหมาย “ตรวจแล้ว” หมายถึงเปิดตรวจสอบจริงในเซสชันพัฒนา (${U.verifiedDateRange() || 'ดูวันที่ตรวจของแต่ละแหล่งในรายการ'})` }));

    const fRow = U.h('div', { class: 'row tight mb-4 wrap-flex' });
    const q = U.h('input', { type: 'search', placeholder: 'ค้นหาแหล่งอ้างอิง…', style: { maxWidth: '320px' } });
    fRow.appendChild(q);
    let typeF = '';
    [''].concat(['statute', 'case', 'textbook', 'article']).forEach((t) => {
      const b = U.h('button', { class: 'chip', type: 'button', 'aria-pressed': String(typeF === t), text: t ? ({ statute: 'ตัวบท', case: 'คำพิพากษา', textbook: 'ตำรา', article: 'บทความ' }[t]) : 'ทั้งหมด' });
      b.addEventListener('click', () => { typeF = t; U.$$('.chip', fRow).forEach((x) => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true'); paint(); });
      fRow.appendChild(b);
    });
    out.push(fRow);

    const host = U.h('div');
    out.push(U.h('div', { class: 'small muted mb-2', id: 'src-count' }));
    out.push(host);

    function paint() {
      const qq = U.norm(q.value);
      let list = all.slice();
      if (typeF) list = list.filter((s) => s.type === typeF);
      if (qq) list = list.filter((s) => U.norm([s.citation, s.note, s.number].join(' ')).indexOf(qq) >= 0);
      list.sort((a, b) => (a.type === b.type ? String(a.number || a.citation).localeCompare(String(b.number || b.citation), 'th') : a.type.localeCompare(b.type)));
      const cnt = document.getElementById('src-count');
      if (cnt) cnt.textContent = `${list.length} รายการ จากทั้งหมด ${all.length}`;
      U.clear(host);
      if (!list.length) { host.appendChild(C().emptyState('link', 'ไม่พบแหล่งอ้างอิง', 'ลองคำค้นอื่น')); return; }
      const box = U.h('div', { class: 'card' });
      let shown = 0;
      let moreBtn = null;
      const STEP = 100;
      const more = () => {
        list.slice(shown, shown + STEP).forEach((s) => box.appendChild(C().sourceItem(s)));
        shown = Math.min(list.length, shown + STEP);
        if (moreBtn) moreBtn.hidden = shown >= list.length;
        if (moreBtn) moreBtn.textContent = `แสดงเพิ่ม (อีก ${list.length - shown})`;
      };
      more();
      host.appendChild(box);
      moreBtn = U.h('button', { class: 'btn mt-3', type: 'button', onclick: more });
      moreBtn.hidden = shown >= list.length;
      host.appendChild(moreBtn);
    }
    q.addEventListener('input', U.debounce(paint, 180));
    paint();

    /* glossary */
    out.push(U.h('h2', { class: 'mt-6', text: 'อรรถาภิธานศัพท์กฎหมาย' }));
    out.push(U.h('p', { class: 'small muted', text: 'ศัพท์เหล่านี้จะถูกขีดเส้นใต้และแสดงคำอธิบายเมื่อชี้เมาส์ในทุกหน้าของเว็บ' }));
    const gq = U.h('input', { type: 'search', placeholder: 'กรองศัพท์…', style: { maxWidth: '320px' }, class: 'mb-3' });
    out.push(gq);
    const gHost = U.h('div', { class: 'grid cols-2' });
    out.push(gHost);
    function paintG() {
      const qq = U.norm(gq.value);
      U.clear(gHost);
      const list = R.glossary.filter((g) => !qq || U.norm(g.term + ' ' + g.def).indexOf(qq) >= 0);
      if (!list.length) { gHost.appendChild(C().emptyState('sparkle', 'ไม่พบศัพท์')); return; }
      list.forEach((g) => {
        const card = U.h('div', { class: 'card flat', id: 'glossary-' + encodeURIComponent(g.term), style: { background: 'var(--surface-2)' } });
        card.appendChild(U.h('h4', { class: 'mb-2', text: g.term }));
        card.appendChild(U.h('p', { class: 'small mb-2', text: g.def }));
        if (g.example) card.appendChild(U.h('p', { class: 'tiny muted mb-2', text: 'เช่น ' + g.example }));
        if (g.article_ids && g.article_ids.length) {
          card.appendChild(U.h('div', { class: 'row tight' }, ...g.article_ids.map((aid) => {
            const a = R.article(aid);
            return a ? U.h('a', { class: 'chip', href: '#/law/' + a.slug, style: { fontSize: '.74rem', padding: '3px 9px' }, text: 'ม.' + U.thaiToArabic(a.number) + (a.suffix ? ' ' + a.suffix : '') }) : null;
          }).filter(Boolean)));
        }
        gHost.appendChild(card);
      });
    }
    gq.addEventListener('input', U.debounce(paintG, 180));
    paintG();

    TLL.chrome.setMain(out);
  };
})();
