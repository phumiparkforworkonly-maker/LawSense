/* Thai Law Lab — pages/codex.js
   หน้าประมวลกฎหมาย: ดัชนีกฎหมาย, tree + รายการมาตรา (virtual list), หน้ามาตราเต็ม, หน้าค้นหา */
(function () {
  'use strict';
  const TLL = (window.TLL = window.TLL || {});
  const U = TLL.util;
  const P = (TLL.pages = TLL.pages || {});
  const C = () => TLL.ui;
  const L = () => TLL.linkify;

  /* ============================================================
     หน้ามาตราเต็ม — 9 ส่วนตามข้อกำหนด
     ============================================================ */
  P.articleBody = function (a, opts) {
    opts = opts || {};
    const R = TLL.registry, st = TLL.store;
    const law = R.law(a.law);
    const wrap = U.h('div', { class: opts.compact ? '' : 'narrow' });

    /* 1) เลขมาตรา + ชื่อ + ป้ายสถานะ */
    const head = U.h('div', { class: 'row items-center gap-3 wrap-flex mb-3' });
    head.appendChild(U.h('h1', { class: 'mb-0', style: { fontSize: opts.compact ? '1.25rem' : undefined } },
      U.h('span', { class: 'mono', style: { color: 'var(--brand)' }, text: (law ? law.short + ' ' : '') + 'มาตรา ' + U.thaiToArabic(a.number) + (a.suffix ? ' ' + a.suffix : '') }),
      document.createTextNode(' ' + a.heading)));
    head.appendChild(C().statusBadge(a.status));
    if (a.category) head.appendChild(C().catChip(a.category));
    wrap.appendChild(head);

    const meta = U.h('div', { class: 'tiny muted mb-4' });
    const crumbs = [a.title_part, a.title_title, a.title_chapter, a.title_section].filter(Boolean);
    meta.appendChild(document.createTextNode(crumbs.join(' › ')));
    if (a.in_force_since) meta.appendChild(document.createTextNode(' · บังคับใช้ พ.ศ. ' + a.in_force_since));
    if (a.dika_citing_count) meta.appendChild(document.createTextNode(' · ฎีกาอ้างถึง ' + U.nf(a.dika_citing_count) + ' คดี'));
    wrap.appendChild(meta);

    /* ปุ่มกระทำ */
    const actions = U.h('div', { class: 'btn-row mb-4' });
    const bmBtn = U.h('button', { class: 'btn sm', type: 'button' });
    function paintBm() {
      U.clear(bmBtn);
      const on = st.isBookmarked('articles', a.id);
      bmBtn.appendChild(TLL.icon('bookmark', 15));
      bmBtn.appendChild(document.createTextNode(on ? 'บุ๊กมาร์กแล้ว' : 'บุ๊กมาร์ก'));
      bmBtn.classList.toggle('accent', on);
    }
    bmBtn.addEventListener('click', () => {
      const on = st.toggleBookmark('articles', a.id);
      paintBm(); TLL.toast(on ? 'เพิ่มบุ๊กมาร์กแล้ว' : 'นำบุ๊กมาร์กออกแล้ว', 'ok', 1600);
    });
    paintBm();
    actions.appendChild(bmBtn);

    const rdBtn = U.h('button', { class: 'btn sm', type: 'button' });
    function paintRd() {
      U.clear(rdBtn);
      const on = st.isRead(a.id);
      rdBtn.appendChild(TLL.icon(on ? 'checkCircle' : 'check', 15));
      rdBtn.appendChild(document.createTextNode(on ? 'อ่านแล้ว' : 'ทำเครื่องหมายว่าอ่านแล้ว'));
      rdBtn.classList.toggle('primary', on);
    }
    rdBtn.addEventListener('click', () => {
      if (st.isRead(a.id)) st.unmarkRead(a.id); else { st.markRead(a.id); TLL.toast('บันทึกว่าอ่านแล้ว', 'ok', 1500); }
      paintRd();
      document.dispatchEvent(new CustomEvent('tll:read-changed', { detail: a.id }));
    });
    paintRd();
    actions.appendChild(rdBtn);

    const sims = R.scenariosFor(a.id);
    if (sims.length) actions.appendChild(U.h('a', { class: 'btn sm', href: '#/sim?article=' + encodeURIComponent(a.id) }, TLL.icon('play', 15), document.createTextNode(`ดู Simulator ที่ใช้มาตรานี้ (${sims.length})`)));
    const qz = R.quizFor(a.id);
    if (qz.length) actions.appendChild(U.h('a', { class: 'btn sm', href: '#/quiz?article=' + encodeURIComponent(a.id) }, TLL.icon('quiz', 15), document.createTextNode(`ฝึก Quiz มาตรานี้ (${qz.length})`)));
    wrap.appendChild(actions);

    /* 2) ตัวบท */
    wrap.appendChild(C().lawTextBlock(a));
    /* 3) คำอธิบายภาษาง่าย */
    const pl = C().plainBlock(a); if (pl) wrap.appendChild(pl);
    /* 4) องค์ประกอบ */
    const el4 = C().elementsBlock(a); if (el4) wrap.appendChild(el4);
    /* 5) ตัวอย่าง */
    const ex = C().examplesBlock(a); if (ex) wrap.appendChild(ex);
    /* 6) ข้อสังเกต/เปรียบเทียบ */
    const nt = C().notesBlock(a); if (nt) wrap.appendChild(nt);

    /* โทษ/ผลทางกฎหมาย (สกัดจากตัวบท) */
    if (a.penalty && a.penalty.length) {
      const w = U.h('div', { class: 'section-block' });
      w.appendChild(C().sectionTitle('gavel', 'อัตราโทษที่ปรากฏในตัวบท'));
      const ul = U.h('ul', { class: 'small', style: { marginBottom: 0 } });
      a.penalty.forEach((p) => ul.appendChild(U.h('li', { text: p })));
      w.appendChild(ul);
      w.appendChild(U.h('p', { class: 'tiny muted mt-2', text: 'สกัดอัตโนมัติจากตัวบทด้านบน — เป็นอัตราที่เขียนไว้ในมาตรานี้เท่านั้น ไม่รวมบทเพิ่ม/ลดโทษทั่วไป' }));
      wrap.appendChild(w);
    }

    /* 7) หลักฐานอ้างอิง */
    wrap.appendChild(C().sourcesBlock(a.sources));

    /* 8) มาตราที่เกี่ยวข้อง + ประวัติแก้ไข */
    if ((a.related && a.related.length) || (a.amendment_history && a.amendment_history.length)) {
      const w = U.h('div', { class: 'section-block' });
      if (a.related && a.related.length) {
        w.appendChild(C().sectionTitle('link', 'มาตราที่เกี่ยวข้อง'));
        const row = U.h('div', { class: 'row tight' });
        a.related.forEach((rid) => {
          const rel = R.article(rid);
          if (rel) {
            row.appendChild(U.h('a', {
              class: 'chip', href: '#/law/' + rel.slug,
              onclick: (e) => {
                if (opts.onOpenRelated) { e.preventDefault(); opts.onOpenRelated(rel.id); }
              },
            }, document.createTextNode(U.thaiToArabic(rel.number) + (rel.suffix ? ' ' + rel.suffix : '') + ' ' + rel.heading)));
          } else {
            row.appendChild(U.h('span', { class: 'chip', title: 'ยังไม่ได้นำเข้าในชุดข้อมูลปัจจุบัน', style: { opacity: '.55', cursor: 'help' } },
              document.createTextNode(rid.replace(':', ' ม.'))));
          }
        });
        w.appendChild(row);
      }
      if (a.amendment_history && a.amendment_history.length) {
        w.appendChild(C().sectionTitle('history', 'ประวัติการแก้ไข / ยกเลิก'));
        const ul = U.h('ul', { class: 'small' });
        a.amendment_history.forEach((h) => ul.appendChild(U.h('li', { text: typeof h === 'string' ? h : (h.note || '') })));
        w.appendChild(ul);
      }
      wrap.appendChild(w);
    }

    if (a.repealed) {
      wrap.insertBefore(U.h('div', { class: 'callout danger' }, TLL.icon('alert', 19),
        U.h('div', { class: 'co-body' }, U.h('strong', { text: 'มาตรานี้ถูกยกเลิกแล้ว' }),
          U.h('p', { class: 'mb-0', text: a.repealed_by || 'ดูประวัติการแก้ไขด้านล่าง' }))), wrap.firstChild);
    }
    return wrap;
  };

  /* ============================================================
     ดัชนีกฎหมาย
     ============================================================ */
  P.lawIndex = function () {
    const R = TLL.registry;
    TLL.chrome.setActive('codex');
    TLL.chrome.sidebar(null); TLL.chrome.sidePanel(null);
    const out = [];
    out.push(C().breadcrumb([{ href: '#/', label: 'หน้าแรก' }, { label: 'ประมวลกฎหมาย' }]));
    out.push(U.h('h1', { text: 'ประมวลกฎหมาย' }));
    out.push(U.h('p', { class: 'muted', text: 'เลือกกฎหมายเพื่อดูโครงสร้าง บรรพ/ภาค → ลักษณะ → หมวด → ส่วน → มาตรา พร้อมสถานะการตรวจสอบตัวบท' }));

    const grid = U.h('div', { class: 'grid cols-2' });
    R.laws.forEach((law) => {
      const arts = R.articlesOfLaw(law.id);
      const st = R.stats.laws.find((x) => x.law === law.id) || { total: 0, byStatus: {} };
      const card = U.h('div', { class: 'card', style: { borderTop: '4px solid ' + (law.color || 'var(--brand)') } });
      const h = U.h('div', { class: 'card-head' });
      h.appendChild(U.h('h2', { class: 'mb-0' }, document.createTextNode(law.short + ' '), U.h('span', { class: 'small muted', style: { fontWeight: 500 }, text: law.name })));
      card.appendChild(h);
      if (law.planned) {
        card.appendChild(U.h('div', { class: 'callout info mb-3' }, TLL.icon('info', 18),
          U.h('div', { class: 'co-body small', text: 'ยังไม่ได้นำเข้าตัวบทในชุดนี้ — อยู่ในแผนงาน ' + (law.note || '') })));
      } else {
        card.appendChild(U.h('div', { class: 'row tight mb-3' },
          U.h('span', { class: 'badge verified', text: 'verified ' + (st.byStatus.verified || 0) }),
          U.h('span', { class: 'badge needs_verification', text: 'รอตรวจ ' + (st.byStatus.needs_verification || 0) }),
          U.h('span', { class: 'badge summary_only', text: 'สรุปสาระ ' + (st.byStatus.summary_only || 0) })));
      }
      card.appendChild(U.h('p', { class: 'small muted', text: law.note || '' }));
      const btns = U.h('div', { class: 'btn-row' });
      btns.appendChild(U.h('a', { class: 'btn sm primary', href: '#/law/' + law.id }, TLL.icon('book', 15), document.createTextNode('เปิดโครงสร้าง')));
      if (law.mirror_url) btns.appendChild(U.h('a', { class: 'btn sm ghost', href: law.mirror_url, target: '_blank', rel: 'noopener' }, TLL.icon('external', 14), document.createTextNode('ฐานข้อมูลต้นทาง')));
      card.appendChild(btns);
      grid.appendChild(card);
    });
    out.push(grid);
    TLL.chrome.setMain(out);
  };

  /* ============================================================
     มุมมองรายกฎหมาย: sidebar tree + รายการมาตรา
     ============================================================ */
  P.lawView = function (lawId, params) {
    const R = TLL.registry;
    const law = R.law(lawId);
    if (!law) { P.lawIndex(); return; }
    TLL.chrome.setActive('codex');
    TLL.chrome.sidePanel(null);

    const state = { nodeId: params.node || null, q: params.q || '', status: params.status || '', cat: '' };

    /* ---- sidebar ---- */
    const sb = U.h('div');
    sb.appendChild(U.h('div', { class: 'row justify-between items-center mb-3' },
      U.h('a', { class: 'btn sm ghost', href: '#/law' }, TLL.icon('arrowLeft', 15), document.createTextNode('ทุกประมวล')),
      U.h('span', { class: 'badge brand', text: law.short })));

    const jump = U.h('label', { class: 'field' },
      U.h('span', { class: 'lbl', text: 'ไปยังมาตรา…' }),
      U.h('input', {
        type: 'text', inputmode: 'numeric', placeholder: 'เช่น 288 หรือ 335 ทวิ',
        onkeydown: (e) => {
          if (e.key !== 'Enter') return;
          const p = U.parseArticleNo(e.target.value);
          if (!p) { TLL.toast('รูปแบบเลขมาตราไม่ถูกต้อง', 'err'); return; }
          const a = R.findArticle(lawId, p.base, p.suffix);
          if (!a) { TLL.toast('ไม่มีมาตรา ' + e.target.value + ' ใน ' + law.short + ' ชุดนี้', 'err'); return; }
          TLL.router.go('#/law/' + a.slug);
        },
      }));
    sb.appendChild(jump);

    const treeBox = U.h('div', { class: 'tree' });
    sb.appendChild(treeBox);

    const lawNode = R.tree.find((t) => t.id === lawId);
    renderTree(treeBox, lawNode, state, lawId, state.nodeId);
    TLL.chrome.sidebar(sb);

    /* ---- main ---- */
    const out = [];
    out.push(C().breadcrumb([{ href: '#/', label: 'หน้าแรก' }, { href: '#/law', label: 'ประมวลกฎหมาย' }, { label: law.short }]));
    out.push(U.h('h1', { text: law.name }));
    if (law.note) out.push(U.h('p', { class: 'muted small', text: law.note }));

    const filterRow = U.h('div', { class: 'row tight mb-4' });
    const qInput = U.h('input', { type: 'search', placeholder: 'กรองด้วยคำสำคัญในกฎหมายนี้…', value: state.q, style: { maxWidth: '300px' } });
    const applyFilter = U.debounce(() => { state.q = qInput.value; paintList(); }, 180);
    // จองโครงร่างไว้ทันทีที่พิมพ์ แล้วค่อยกรองจริงเมื่อหยุดพิมพ์
    // ถ้ากรองเสร็จก่อนครบเกณฑ์ paintList จะยกเลิกให้ จึงไม่มีอะไรกะพริบ
    qInput.addEventListener('input', () => { pendingListSkeleton(4); applyFilter(); });
    filterRow.appendChild(qInput);
    [''].concat(['verified', 'needs_verification', 'summary_only']).forEach((sVal) => {
      const b = U.h('button', { class: 'chip', type: 'button', 'aria-pressed': String(state.status === sVal), text: sVal ? U.STATUS_LABEL[sVal] : 'ทุกสถานะ' });
      b.addEventListener('click', () => { state.status = sVal; U.$$('.chip', filterRow).forEach((x) => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true'); paintList(); });
      filterRow.appendChild(b);
    });
    out.push(filterRow);

    const listHost = U.h('div', { style: { height: 'min(62vh, 620px)' } });
    out.push(U.h('div', { class: 'small muted mb-2', id: 'list-count' }));
    out.push(listHost);
    let vl = null;

    /* โครงร่างของรายการ — แสดงเฉพาะเมื่องานกินเวลาเกินเกณฑ์ "รู้สึกทันที" (90ms)
       ถ้ากรองเสร็จเร็วกว่านั้นจะไม่มีอะไรกะพริบเลย จึงได้ทั้ง feedback ตอนช้า
       และไม่รกตาตอนเร็ว (การกรองในเครื่องมักเร็วพอที่จะไม่เห็นโครงร่างเลย) */
    const SK_DELAY = 90;
    let skTimer = null;
    function pendingListSkeleton(rows) {
      clearTimeout(skTimer);
      skTimer = setTimeout(() => {
        if (!document.body.contains(listHost)) return;   // ผู้ใช้หนีไปหน้าอื่นแล้ว
        vl = null;
        U.clear(listHost);
        listHost.style.height = 'auto';
        listHost.appendChild(C().skArticleList(rows || 4));
      }, SK_DELAY);
    }
    function cancelListSkeleton() { clearTimeout(skTimer); }

    function currentArticles() {
      let list;
      if (state.nodeId) {
        const node = findNode(lawNode, state.nodeId);
        list = node ? collect(node) : R.articlesOfLaw(lawId);
      } else list = R.articlesOfLaw(lawId);
      if (state.status) list = list.filter((a) => a.status === state.status);
      if (state.q) {
        const q = U.norm(state.q);
        list = list.filter((a) => a._search.indexOf(q) >= 0 || String(a.number) === U.thaiToArabic(q));
      }
      return list;
    }

    function paintList() {
      cancelListSkeleton();          // ผลจริงมาแล้ว — ยกเลิกโครงร่างที่จองไว้ถ้ายังไม่แสดง
      const list = currentArticles();
      const cnt = document.getElementById('list-count');
      if (cnt) cnt.textContent = `แสดง ${list.length} จาก ${R.articlesOfLaw(lawId).length} มาตรา` + (state.nodeId ? ' ใน ' + (findNode(lawNode, state.nodeId) || {}).title : '');
      if (vl) vl.refresh(list);
      else {
        vl = TLL.vlist.mount(listHost, list, 86, (a) => C().articleRow(a));
      }
      if (!list.length) {
        U.clear(listHost); listHost.style.height = 'auto';
        listHost.appendChild(C().emptyState('search', 'ไม่พบมาตราที่ตรงเงื่อนไข', 'ลองล้างตัวกรองหรือคำค้น'));
      } else if (listHost.classList.contains('vlist') === false) {
        listHost.style.height = 'min(62vh, 620px)';
      }
    }
    paintList();
    const onTree = (e) => {
      if (!document.body.contains(listHost)) { document.removeEventListener('tll:tree-select', onTree); return; }
      state.nodeId = e.detail;
      listHost.style.height = 'min(62vh, 620px)';
      vl = null; U.clear(listHost);
      paintList();
    };
    document.addEventListener('tll:tree-select', onTree);
    TLL.chrome.setMain(out);
  };

  function findNode(node, id) {
    if (!node) return null;
    if (node.id === id) return node;
    for (const c of node.children || []) { const r = findNode(c, id); if (r) return r; }
    return null;
  }
  function collect(node) {
    let arr = (node.articles || []).slice();
    (node.children || []).forEach((c) => { arr = arr.concat(collect(c)); });
    return arr.sort((a, b) => a.order - b.order);
  }

  function pathTo(node, id, acc) {
    if (!node) return null;
    if (node.id === id) return acc.concat(node.id);
    for (const c of node.children || []) { const r = pathTo(c, id, acc.concat(node.id)); if (r) return r; }
    return null;
  }

  function renderTree(host, node, state, lawId, expandTo) {
    U.clear(host);
    const openSet = new Set(expandTo ? (pathTo(node, expandTo, []) || []) : []);
    const build = (n, depth) => {
      const frag = document.createDocumentFragment();
      const kids = (n.children || []);
      const hasKids = kids.length > 0;
      const row = U.h('button', {
        class: 'tree-row' + (state.nodeId === n.id ? ' active' : ''), type: 'button',
        style: { paddingLeft: (depth * 10 + 6) + 'px' },
        title: n.note || n.title,
      });
      const tw = TLL.icon('chevRight', 15, 'tw' + (hasKids ? '' : ' leaf') + (openSet.has(n.id) ? ' open' : ''));
      row.appendChild(tw);
      row.appendChild(U.h('span', { class: 'tl', text: n.title }));
      const cnt = n.kind === 'law' ? null : collect(n).length;
      if (cnt != null) row.appendChild(U.h('span', { class: 'tn', text: cnt ? String(cnt) : (n.placeholder ? '·' : '0') }));
      frag.appendChild(row);
      let childBox = null;
      if (hasKids) {
        childBox = U.h('div', { class: 'tree-children', hidden: !openSet.has(n.id) });
        kids.forEach((k) => childBox.appendChild(build(k, depth + 1)));
        frag.appendChild(childBox);
      }
      row.addEventListener('click', () => {
        if (childBox) { childBox.hidden = !childBox.hidden; tw.classList.toggle('open', !childBox.hidden); }
        const next = n.kind === 'law' ? null : (state.nodeId === n.id ? null : n.id);
        state.nodeId = next;
        U.$$('.tree-row', host).forEach((r) => r.classList.remove('active'));
        if (next) row.classList.add('active');
        document.dispatchEvent(new CustomEvent('tll:tree-select', { detail: next }));
      });
      return frag;
    };
    host.appendChild(build(node, 0));
  }

  /* ============================================================
     หน้ามาตราเต็ม (route)
     ============================================================ */
  P.articleView = function (lawId, slug) {
    const R = TLL.registry;
    const id = lawId + ':' + decodeURIComponent(slug).replace(lawId + ':', '').replace(/\//g, ' ').replace(/-/g, ' ').trim();
    let a = R.article(id);
    if (!a) {
      // slug อาจเป็น "288" หรือ "335-ทวิ"
      const m = decodeURIComponent(slug).match(/^(\d+)(?:-(.+))?$/);
      if (m) a = R.findArticle(lawId, parseInt(m[1], 10), m[2] ? decodeURIComponent(m[2]) : '');
    }
    if (!a) { P.lawIndex(); TLL.toast('ไม่พบมาตรานี้', 'err'); return; }
    TLL.chrome.setActive('codex');
    TLL.chrome.sidePanel(null);
    TLL.chrome.sidebar(buildLawSidebar(a));

    const out = [];
    out.push(C().breadcrumb([
      { href: '#/', label: 'หน้าแรก' },
      { href: '#/law', label: 'ประมวลกฎหมาย' },
      { href: '#/law/' + a.law, label: (R.law(a.law) || {}).short || a.law },
      ...(a.title_chapter ? [{ href: '#/law/' + a.law + '?node=' + encodeURIComponent(a.chapter || ''), label: a.title_chapter }] : []),
      { label: 'มาตรา ' + U.thaiToArabic(a.number) + (a.suffix ? ' ' + a.suffix : '') },
    ]));
    out.push(P.articleBody(a));

    /* prev / next */
    const list = R.articlesOfLaw(a.law);
    const i = list.findIndex((x) => x.id === a.id);
    const nav = U.h('div', { class: 'row justify-between mt-5' });
    if (i > 0) nav.appendChild(U.h('a', { class: 'btn', href: '#/law/' + list[i - 1].slug }, TLL.icon('arrowLeft', 16), document.createTextNode('มาตรา ' + U.thaiToArabic(list[i - 1].number) + (list[i - 1].suffix ? ' ' + list[i - 1].suffix : ''))));
    else nav.appendChild(U.h('span'));
    if (i >= 0 && i < list.length - 1) nav.appendChild(U.h('a', { class: 'btn', href: '#/law/' + list[i + 1].slug }, document.createTextNode('มาตรา ' + U.thaiToArabic(list[i + 1].number) + (list[i + 1].suffix ? ' ' + list[i + 1].suffix : '')), TLL.icon('arrowRight', 16)));
    out.push(nav);

    TLL.chrome.setMain(out);
    if (!TLL.store.isRead(a.id)) { /* ไม่ mark อัตโนมัติ — ผู้ใช้กดเอง */ }
  };

  function buildLawSidebar(a) {
    const R = TLL.registry;
    const sb = U.h('div');
    sb.appendChild(U.h('div', { class: 'row justify-between items-center mb-3' },
      U.h('a', { class: 'btn sm ghost', href: '#/law/' + a.law }, TLL.icon('arrowLeft', 15), document.createTextNode('สารบัญ')),
      U.h('span', { class: 'badge brand', text: (R.law(a.law) || {}).short || a.law })));
    const lawNode = R.tree.find((t) => t.id === a.law);
    const state = { nodeId: a.chapter || null };
    const box = U.h('div', { class: 'tree' });
    renderTree(box, lawNode, state, a.law, a.section || a.chapter);
    // ทำให้ node ปัจจุบันเปิดและ active
    U.$$('.tree-row', box).forEach((r) => {
      const tl = r.querySelector('.tl');
      if (tl && (tl.textContent === a.title_chapter || tl.textContent === a.title_section)) r.classList.add('active');
    });
    box.addEventListener('click', () => { });
    sb.appendChild(box);
    // เลือกจาก tree → ไปหน้า list
    document.addEventListener('tll:tree-select', function h(e) {
      if (!document.body.contains(sb)) { document.removeEventListener('tll:tree-select', h); return; }
      if (e.detail) TLL.router.go('#/law/' + a.law + '?node=' + encodeURIComponent(e.detail));
    });
    return sb;
  }

  /* ============================================================
     หน้าค้นหาเต็ม
     ============================================================ */
  P.searchPage = function (q) {
    const R = TLL.registry;
    TLL.chrome.setActive('');
    TLL.chrome.sidebar(null); TLL.chrome.sidePanel(null);
    const out = [];
    out.push(C().breadcrumb([{ href: '#/', label: 'หน้าแรก' }, { label: 'ค้นหา' }]));
    const input = U.h('input', { type: 'search', value: q || '', placeholder: 'ค้นเลขมาตรา คำสำคัญ ฐานความผิด…', 'aria-label': 'คำค้น' });
    out.push(U.h('h1', { text: 'ค้นหา' }));
    out.push(U.h('div', { class: 'row mb-4' }, input,
      U.h('button', { class: 'btn primary', type: 'button', onclick: () => TLL.router.go('#/search?q=' + encodeURIComponent(input.value.trim())) }, TLL.icon('search', 16), document.createTextNode('ค้นหา'))));
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') TLL.router.replace('#/search?q=' + encodeURIComponent(input.value.trim())); });

    const body = U.h('div');
    out.push(body);
    function paint() {
      U.clear(body);
      if (!q) { body.appendChild(C().emptyState('search', 'พิมพ์คำค้นเพื่อเริ่มค้นหา', 'ลอง: 288, ลักทรัพย์, ชำรุดบกพร่อง, นายจ้าง')); return; }
      const g = TLL.search.grouped(q, { limit: 120 });
      const total = Object.values(g).reduce((s, x) => s + x.length, 0);
      if (!total) { body.appendChild(C().emptyState('search', 'ไม่พบผลลัพธ์', 'ลองคำอื่น หรือดูหน้าความครอบคลุมเพื่อเช็คว่าช่วงมาตรานั้นนำเข้าหรือยัง')); return; }
      body.appendChild(U.h('p', { class: 'small muted', text: `พบ ${total} รายการ` }));
      const sections = [
        ['article', 'มาตรา', 'book'], ['scenario', 'เหตุการณ์', 'play'], ['quiz', 'โจทย์', 'quiz'], ['glossary', 'ศัพท์', 'sparkle'],
      ];
      sections.forEach(([type, label, icon]) => {
        const items = g[type] || [];
        if (!items.length) return;
        const w = U.h('div', { class: 'section-block' });
        w.appendChild(C().sectionTitle(icon, label + ` (${items.length})`));
        const list = U.h('div', { class: 'stack', style: { gap: '8px' } });
        items.slice(0, 40).forEach((r) => {
          const row = U.h('button', { class: 'art-row', type: 'button', onclick: () => goRes(r) });
          row.appendChild(U.h('span', { class: 'ar-no', text: type === 'article' ? U.thaiToArabic(r.num) + '' : '' }));
          const b = U.h('div', { class: 'ar-body' });
          const t = U.h('div', { class: 'ar-title', text: r.title });
          if (type === 'article') { const a = R.article(r.id); if (a) t.appendChild(document.createTextNode(' ')), t.appendChild(C().statusBadge(a.status, false)); }
          b.appendChild(t);
          b.appendChild(U.h('div', { class: 'ar-excerpt', text: (r.sub ? r.sub + ' — ' : '') + (r.snippet || '') }));
          row.appendChild(b);
          list.appendChild(row);
        });
        w.appendChild(list);
        body.appendChild(w);
      });
    }
    function goRes(r) {
      if (r.type === 'article') TLL.router.go('#/law/' + r.slug);
      else if (r.type === 'scenario') TLL.router.go('#/sim/' + r.id);
      else if (r.type === 'quiz') TLL.router.go('#/quiz/review/' + r.id);
      else TLL.router.go('#/sources#glossary-' + encodeURIComponent(r.id));
    }
    paint();
    TLL.chrome.setMain(out);
  };
})();
