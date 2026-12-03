/* Thai Law Lab — ui/chrome.js
   โครงเว็บ: header, nav, bottom-nav, sidebar, slide panel, กล่องค้นหา, footer */
(function () {
  'use strict';
  const TLL = (window.TLL = window.TLL || {});
  const U = TLL.util;
  const CH = (TLL.chrome = {});

  const NAV = [
    { id: 'home', href: '#/', label: 'หน้าแรก', icon: 'home' },
    { id: 'codex', href: '#/law', label: 'ประมวลกฎหมาย', icon: 'book' },
    { id: 'sim', href: '#/sim', label: 'Simulator', icon: 'play' },
    { id: 'quiz', href: '#/quiz', label: 'Quiz', icon: 'quiz' },
    { id: 'progress', href: '#/progress', label: 'ความคืบหน้า', icon: 'chart' },
    { id: 'sources', href: '#/sources', label: 'แหล่งอ้างอิง', icon: 'link' },
    { id: 'coverage', href: '#/coverage', label: 'ความครอบคลุม', icon: 'target' },
  ];

  let headerEl, mainEl, sidebarEl, sidePanelEl, bottomNavEl, searchWrap, searchInput, searchResults;

  CH.build = function () {
    headerEl = document.getElementById('app-header');
    mainEl = document.getElementById('app-main');
    sidebarEl = document.getElementById('app-sidebar');
    sidePanelEl = document.getElementById('app-side-panel');
    bottomNavEl = document.getElementById('bottom-nav');

    /* header */
    U.clear(headerEl);
    const brand = U.h('a', { class: 'brand-mark', href: '#/', 'aria-label': 'หน้าแรก Thai Law Lab' });
    brand.appendChild(TLL.icon('scale', 30));
    brand.appendChild(U.h('span', { class: 'brand-name' },
      document.createTextNode('Thai Law Lab'),
      U.h('small', { text: 'เรียนกฎหมายไทยแบบโต้ตอบ' })));
    headerEl.appendChild(brand);

    const nav = U.h('nav', { id: 'desktop-nav', 'aria-label': 'เมนูหลัก' });
    NAV.forEach((n) => nav.appendChild(U.h('a', { href: n.href, 'data-nav': n.id, text: n.label })));
    headerEl.appendChild(nav);

    const tools = U.h('div', { class: 'header-tools' });
    searchWrap = U.h('div', { id: 'global-search-wrap' });
    searchWrap.appendChild(TLL.icon('search', 17, 'search-icon'));
    searchInput = U.h('input', {
      id: 'global-search', type: 'search', placeholder: 'ค้นหา…',
      'aria-label': 'ค้นหากฎหมาย เหตุการณ์ และโจทย์', autocomplete: 'off',
    });
    searchResults = U.h('div', { id: 'search-results', hidden: true, role: 'listbox' });
    searchWrap.appendChild(searchInput);
    searchWrap.appendChild(searchResults);
    tools.appendChild(searchWrap);

    const themeBtn = U.h('button', { class: 'icon-btn', type: 'button', id: 'theme-btn', 'aria-label': 'สลับธีมสว่าง/มืด', title: 'สลับธีม' });
    themeBtn.appendChild(TLL.icon(TLL.store.effectiveTheme() === 'dark' ? 'sun' : 'moon', 20));
    themeBtn.addEventListener('click', () => {
      const t = TLL.store.toggleTheme();
      U.clear(themeBtn);
      themeBtn.appendChild(TLL.icon(t === 'dark' ? 'sun' : 'moon', 20));
      TLL.toast(t === 'dark' ? 'เปิดโหมดมืดแล้ว' : 'เปิดโหมดสว่างแล้ว', 'info', 1600);
    });
    tools.appendChild(themeBtn);
    headerEl.appendChild(tools);

    /* bottom nav (มือถือ) */
    U.clear(bottomNavEl);
    NAV.slice(0, 5).forEach((n) => {
      const a = U.h('a', { href: n.href, 'data-nav': n.id });
      a.appendChild(TLL.icon(n.icon, 21));
      a.appendChild(U.h('span', { text: n.label }));
      bottomNavEl.appendChild(a);
    });

    wireSearch();

    /* Netlify แผน free ฉีด badge "Powered by Netlify" แบบ fixed ที่มุมล่างขวา
       ซึ่งทับปุ่มสุดท้ายของ bottom nav บนมือถือพอดี — ตรวจจับแล้วยก nav ขึ้นเหนือมัน
       ตรวจจาก <script> ที่ถูกฉีดเข้ามา ไม่ใช่จาก hostname เพื่อให้เครื่อง dev ไม่โดนด้วย */
    if (document.querySelector('script[src*="/.netlify/scripts/hud"]')) {
      document.body.classList.add('has-nf-badge');
    }
  };

  CH.setActive = function (id) {
    U.$$('[data-nav]').forEach((a) => a.classList.toggle('active', a.getAttribute('data-nav') === id));
  };

  CH.main = () => mainEl;
  CH.setMain = function (node) {
    U.clear(mainEl);
    const wrap = U.h('div', { class: 'page-enter' });
    U.append(wrap, node);
    mainEl.appendChild(wrap);
    U.scrollToTop(false);
  };

  CH.sidebar = function (node) {
    if (!node) { document.body.classList.remove('has-sidebar'); U.clear(sidebarEl); return; }
    document.body.classList.add('has-sidebar');
    U.clear(sidebarEl);
    sidebarEl.appendChild(node);
  };

  CH.sidePanel = function (node, title) {
    if (!node) { document.body.classList.remove('has-side-panel'); U.clear(sidePanelEl); return; }
    document.body.classList.add('has-side-panel');
    U.clear(sidePanelEl);
    if (title) sidePanelEl.appendChild(U.h('h3', { class: 'mb-3', text: title }));
    sidePanelEl.appendChild(node);
  };

  /* ---------- slide panel (เปิดมาตราแบบ popup) ---------- */
  let panelEl = null, panelOverlay = null, panelStack = [];
  function ensurePanel() {
    if (panelEl) return;
    panelOverlay = U.h('div', { id: 'panel-overlay' });
    panelEl = U.h('aside', { id: 'slide-panel', role: 'dialog', 'aria-modal': 'false', 'aria-label': 'ดูมาตราย่อ' });
    panelOverlay.addEventListener('click', closePanel);
    document.body.appendChild(panelOverlay);
    document.body.appendChild(panelEl);
  }
  function closePanel() {
    if (!panelEl) return;
    panelEl.classList.remove('open');
    panelOverlay.classList.remove('open');
    panelStack = [];
  }
  CH.closePanel = closePanel;

  /* ---------- keyboard ---------- */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closePanel(); hideSearchResults(); }
    // กด "/" เพื่อโฟกัสกล่องค้นหา (เมื่อไม่ได้อยู่ในช่องกรอก)
    if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
      e.preventDefault();
      if (searchInput) { searchInput.focus(); searchWrap.classList.add('expanded'); }
    }
  });
  function hideSearchResults() { if (searchResults) searchResults.hidden = true; }

  /** เปิดหน้ามาตราย่อใน side panel พร้อมปุ่มย้อนกลับและ breadcrumb */
  CH.openArticlePanel = function (articleId, opts) {
    opts = opts || {};
    ensurePanel();
    const R = TLL.registry;
    const a = R.article(articleId);
    U.clear(panelEl);

    const head = U.h('div', { class: 'sp-head' });
    const backBtn = U.h('button', {
      class: 'icon-btn', type: 'button', 'aria-label': 'ย้อนกลับ',
      onclick: () => {
        panelStack.pop();
        const prev = panelStack[panelStack.length - 1];
        if (prev) CH.openArticlePanel(prev, { _noPush: true });
        else closePanel();
      },
    }, TLL.icon('arrowLeft', 20));
    backBtn.disabled = panelStack.length === 0;
    head.appendChild(backBtn);
    const law = a ? R.law(a.law) : null;
    head.appendChild(U.h('div', { class: 'breadcrumb', style: { margin: '0', flex: '1' } },
      U.h('a', { href: '#/law', text: 'ประมวล' }),
      U.h('span', { class: 'sep', text: '/' }),
      U.h('a', { href: '#/law/' + (a ? a.law : ''), text: law ? law.short : '' }),
      U.h('span', { class: 'sep', text: '/' }),
      U.h('span', { class: 'cur', text: a ? (U.thaiToArabic(a.number) + (a.suffix ? ' ' + a.suffix : '')) : articleId })));
    head.appendChild(U.h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'ปิด', onclick: closePanel }, TLL.icon('close', 20)));
    panelEl.appendChild(head);

    const body = U.h('div', { class: 'sp-body' });
    if (!a) {
      body.appendChild(TLL.ui.emptyState('alert', 'ไม่พบมาตรา ' + articleId, 'มาตรานี้อาจยังไม่ได้นำเข้าในชุดข้อมูลปัจจุบัน'));
    } else {
      body.appendChild(TLL.pages.articleBody(a, { compact: true, onOpenRelated: (id) => { panelStack.push(a.id); CH.openArticlePanel(id, { _noPush: true }); } }));
    }
    body.appendChild(U.h('div', { class: 'btn-row mt-4' },
      U.h('a', { class: 'btn primary', href: a ? '#/law/' + a.slug : '#/law', onclick: closePanel }, TLL.icon('book', 16), document.createTextNode('เปิดหน้าเต็ม'))));
    panelEl.appendChild(body);

    if (!opts._noPush) panelStack = panelStack.slice(0, 12);
    panelEl.classList.add('open');
    panelOverlay.classList.add('open');
  };

  /* ---------- ค้นหา ---------- */
  function wireSearch() {
    const show = () => searchWrap.classList.add('expanded');
    const hideResults = () => { searchResults.hidden = true; };
    searchInput.addEventListener('focus', show);
    searchInput.addEventListener('blur', () => setTimeout(hideResults, 180));
    searchInput.addEventListener('input', U.debounce(() => {
      const q = searchInput.value.trim();
      if (q.length < 1) { hideResults(); return; }
      const res = TLL.search.suggest(q, 10);
      U.clear(searchResults);
      if (!res.length) {
        searchResults.appendChild(U.h('div', { class: 'small muted', style: { padding: '10px 12px' }, text: 'ไม่พบผลลัพธ์สำหรับ “' + q + '”' }));
      } else {
        res.forEach((r) => {
          const row = U.h('button', {
            class: 'art-row', type: 'button', style: { marginBottom: '4px' },
            onclick: () => { hideResults(); searchInput.blur(); goResult(r); },
          });
          const ic = { article: 'book', scenario: 'play', quiz: 'quiz', glossary: 'sparkle' }[r.type] || 'file';
          row.appendChild(U.h('span', { class: 'ar-no', style: { minWidth: '30px' } }, TLL.icon(ic, 17)));
          const b = U.h('div', { class: 'ar-body' });
          b.appendChild(U.h('div', { class: 'ar-title', text: r.title }));
          b.appendChild(U.h('div', { class: 'ar-excerpt', text: (r.sub ? r.sub + ' — ' : '') + (r.snippet || '') }));
          row.appendChild(b);
          searchResults.appendChild(row);
        });
        searchResults.appendChild(U.h('button', {
          class: 'btn sm ghost', type: 'button', style: { width: '100%', marginTop: '4px' },
          onclick: () => { hideResults(); TLL.router.go('#/search?q=' + encodeURIComponent(searchInput.value.trim())); },
        }, TLL.icon('search', 14), document.createTextNode('ดูผลค้นหาทั้งหมด')));
      }
      searchResults.hidden = false;
    }, 160));
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { hideResults(); TLL.router.go('#/search?q=' + encodeURIComponent(searchInput.value.trim())); }
      if (e.key === 'Escape') { hideResults(); searchInput.blur(); }
    });
  }
  function goResult(r) {
    if (r.type === 'article') TLL.router.go('#/law/' + r.slug);
    else if (r.type === 'scenario') TLL.router.go('#/sim/' + r.id);
    else if (r.type === 'quiz') TLL.router.go('#/quiz/review/' + r.id);
    else TLL.router.go('#/sources#glossary-' + encodeURIComponent(r.id));
  }

  /* ---------- footer ---------- */
  CH.buildFooter = function () {
    const f = document.getElementById('app-footer');
    if (!f) return;
    U.clear(f);
    f.appendChild(U.h('div', { class: 'disclaimer' },
      TLL.icon('alert', 18),
      U.h('div', {},
        U.h('strong', { text: 'เนื้อหาเพื่อการศึกษาเท่านั้น ไม่ใช่คำปรึกษาทางกฎหมาย' }),
        U.h('p', { class: 'mb-0', text: 'กรุณาตรวจสอบตัวบทฉบับล่าสุดจากราชกิจจานุเบกษาและระบบกฎหมายกลางของสำนักงานคณะกรรมการกฤษฎีกาก่อนนำไปใช้อ้างอิง' }))));
    const stats = TLL.registry.stats;
    f.appendChild(U.h('div', { class: 'row justify-between wrap-flex' },
      U.h('div', {},
        U.h('div', { class: 'strong', text: 'Thai Law Lab' }),
        U.h('div', { class: 'tiny', text: `มาตรา ${stats.articles} · เหตุการณ์ ${stats.scenarios} · โจทย์ ${stats.quiz} · ศัพท์ ${stats.glossary}` })),
      U.h('div', { class: 'tiny', style: { textAlign: 'right' } },
        U.h('div', {}, U.h('a', { href: '#/coverage', text: 'รายงานความครอบคลุม' }), ' · ', U.h('a', { href: '#/sources', text: 'แหล่งอ้างอิง' })),
        U.h('div', { text: `ตัวบทตรวจสอบเมื่อ ${U.verifiedDateRange() || 'วันที่ระบุไว้ในแต่ละมาตรา'} ผ่าน ThaiDeka (สำนักงานศาลยุติธรรม)` }))));
  };
})();
