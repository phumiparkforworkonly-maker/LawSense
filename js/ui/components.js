/* Thai Law Lab — ui/components.js
   ชิ้นส่วน UI ที่ใช้ซ้ำ: ป้ายสถานะ, บล็อกตัวบท, บล็อกหลักฐานอ้างอิง, การ์ดมาตรา ฯลฯ */
(function () {
  'use strict';
  const TLL = (window.TLL = window.TLL || {});
  const U = TLL.util;
  const L = () => TLL.linkify;
  const C = (TLL.ui = {});

  /* ---------- ป้าย ---------- */
  C.statusBadge = function (status, withIcon) {
    const map = { verified: 'checkCircle', needs_verification: 'alert', summary_only: 'info' };
    const b = U.h('span', { class: 'badge ' + status, title: U.STATUS_HINT[status] || '' });
    if (withIcon !== false) b.appendChild(TLL.icon(map[status] || 'info', 12));
    b.appendChild(document.createTextNode(U.STATUS_LABEL[status] || status));
    return b;
  };

  C.diffPill = function (d) {
    const lbl = { easy: 'ง่าย', medium: 'กลาง', hard: 'ยาก' }[d] || d;
    return U.h('span', { class: 'diff-pill diff-' + d, text: lbl });
  };

  C.catChip = function (catId, count) {
    const cat = TLL.registry.category(catId);
    const el = U.h('span', { class: 'chip', style: { borderColor: cat ? cat.color : undefined, color: cat ? cat.color : undefined } });
    if (cat && cat.icon && TLL.ICON_NAMES.indexOf(cat.icon) >= 0) el.appendChild(TLL.icon(cat.icon, 14));
    else el.appendChild(U.h('i', { class: 'dot', style: { background: cat ? cat.color : 'currentColor' } }));
    el.appendChild(document.createTextNode(cat ? cat.name : catId));
    if (count != null) el.appendChild(U.h('span', { class: 'tiny muted', text: ' ' + count }));
    return el;
  };

  /* ---------- ตัวบท ---------- */
  /** บล็อกตัวบทกฎหมาย พร้อมป้ายแยก "ตัวบท" ออกจาก "คำอธิบาย" */
  C.lawTextBlock = function (article) {
    const wrap = U.h('div', { class: 'section-block' });
    wrap.appendChild(C.sectionTitle('scale', 'ตัวบทกฎหมาย', [
      U.h('span', { class: 'badge brand', text: 'ตัวบท' }),
      C.statusBadge(article.status),
    ]));
    if (article.status === 'verified' && article.text) {
      const box = U.h('div', { class: 'law-text' });
      (article.paragraphs || [article.text]).forEach((p) => {
        box.appendChild(U.h('div', { html: L().render(p) , style: { marginBottom: '2px' } }));
      });
      wrap.appendChild(box);
      wrap.appendChild(U.h('p', { class: 'tiny muted', style: { marginTop: '-8px' },
        text: `คัดจาก ${article.verified_via || 'ฐานข้อมูลกฎหมาย'} เมื่อ ${article.verified_at || ''} · การจัดวรรคเพื่อการอ่าน ตัวอักษรตรงตามต้นฉบับ` }));
    } else if (article.text_draft) {
      const box = U.h('div', { class: 'law-text draft' });
      U.splitParagraphs(article.text_draft).forEach((p) => box.appendChild(U.h('div', { html: L().render(p) })));
      wrap.appendChild(box);
      wrap.appendChild(U.h('div', { class: 'callout warn' },
        TLL.icon('alert', 19),
        U.h('div', { class: 'co-body' }, U.h('strong', { text: 'ตัวบทนี้ยังไม่ผ่านการยืนยัน' }),
          U.h('p', { class: 'mb-0', text: 'ข้อความด้านบนเป็นร่างตัวบทจากการทำงานภายใน ยังไม่ได้ตรวจเทียบกับราชกิจจานุเบกษาในเซสชันนี้' }))));
    } else {
      wrap.appendChild(U.h('div', { class: 'callout warn' },
        TLL.icon('alert', 19),
        U.h('div', { class: 'co-body' },
          U.h('strong', { text: 'ยังไม่มีตัวบทในส่วนนี้' }),
          U.h('p', { class: 'mb-0', text: 'มีเพียงสรุปสาระสำคัญด้านล่าง โปรดเปิดตัวบทฉบับทางการจากลิงก์ในหลักฐานอ้างอิง' }))));
    }
    return wrap;
  };

  C.sectionTitle = function (icon, text, extra) {
    const el = U.h('div', { class: 'sb-title' });
    el.appendChild(TLL.icon(icon || 'info', 15));
    el.appendChild(U.h('span', { text }));
    (extra || []).forEach((x) => el.appendChild(x));
    return el;
  };

  /** คำอธิบายภาษาง่าย — ติดป้าย "คำอธิบายเพิ่มเติม" ชัดเจน */
  C.plainBlock = function (article) {
    if (!article.plain_explanation) return null;
    const wrap = U.h('div', { class: 'section-block' });
    wrap.appendChild(C.sectionTitle('sparkle', 'คำอธิบายภาษาง่าย', [U.h('span', { class: 'badge accent', text: 'คำอธิบายเพิ่มเติม' })]));
    const box = U.h('div', { class: 'law-summary' });
    L().into(box, article.plain_explanation);
    wrap.appendChild(box);
    if (article.explanation_status === 'needs_verification') {
      wrap.appendChild(U.h('div', { class: 'callout warn', style: { marginTop: '10px' } },
        TLL.icon('alert', 17),
        U.h('div', { class: 'co-body small' },
          U.h('strong', { text: 'คำอธิบายส่วนนี้รอตรวจสอบเพิ่มเติม' }),
          U.h('div', { text: 'ตัวบทด้านบนยืนยันแล้ว แต่ผู้เขียนคำอธิบายทำเครื่องหมายว่าประเด็นตีความบางจุดยังควรเทียบเคียงกับคำพิพากษา/ตำราเพิ่มก่อนนำไปใช้อ้างอิง' }))));
    }
    return wrap;
  };

  C.elementsBlock = function (article) {
    if (!article.elements || !article.elements.length) return null;
    const wrap = U.h('div', { class: 'section-block' });
    wrap.appendChild(C.sectionTitle('list', 'องค์ประกอบ / เงื่อนไข'));
    const ol = U.h('ol', { class: 'elements-list' });
    article.elements.forEach((e) => {
      const li = U.h('li');
      if (e.label) li.appendChild(U.h('span', { class: 'el-label', text: e.label }));
      L().into(U.h('div', {}, ''), e.text || '');
      const d = U.h('div'); L().into(d, e.text || '');
      li.appendChild(d);
      ol.appendChild(li);
    });
    wrap.appendChild(ol);
    return wrap;
  };

  C.examplesBlock = function (article) {
    if (!article.examples || !article.examples.length) return null;
    const wrap = U.h('div', { class: 'section-block' });
    wrap.appendChild(C.sectionTitle('target', 'ตัวอย่างสถานการณ์'));
    article.examples.forEach((ex) => {
      const card = U.h('div', { class: 'card flat', style: { background: 'var(--surface-2)', marginBottom: '10px' } });
      card.appendChild(U.h('h4', { class: 'mb-2', text: ex.title || 'ตัวอย่าง' }));
      const d = U.h('div', { class: 'small' }); L().into(d, ex.text || '');
      card.appendChild(d);
      wrap.appendChild(card);
    });
    return wrap;
  };

  C.notesBlock = function (article) {
    const parts = [];
    if (article.notes) parts.push(['alert', 'ข้อสังเกต / จุดที่มักสับสน', article.notes]);
    if (article.compare) parts.push(['scale', 'เปรียบเทียบกับมาตราใกล้เคียง', article.compare]);
    if (!parts.length) return null;
    const wrap = U.h('div', { class: 'section-block' });
    parts.forEach(([ic, title, body]) => {
      wrap.appendChild(C.sectionTitle(ic, title));
      const d = U.h('div', { class: 'small', style: { lineHeight: '1.85' } });
      L().into(d, body);
      wrap.appendChild(d);
      wrap.appendChild(U.h('div', { style: { height: '10px' } }));
    });
    return wrap;
  };

  /* ---------- หลักฐานอ้างอิง ---------- */
  const SRC_ICON = { statute: 'book', case: 'gavel', textbook: 'file', article: 'file' };
  const SRC_LABEL = { statute: 'ตัวบทกฎหมาย', case: 'คำพิพากษา', textbook: 'ตำรา', article: 'บทความ/ข้อมูล' };

  C.sourceItem = function (s) {
    const el = U.h('div', { class: 'source-item' });
    el.appendChild(U.h('div', { class: 'si-ico ' + (s.type || 'article') }, TLL.icon(SRC_ICON[s.type] || 'file', 16)));
    const body = U.h('div', { class: 'si-body' });
    const cite = U.h('div', { class: 'si-cite' });
    cite.appendChild(U.h('span', { class: 'badge neutral', style: { marginRight: '6px' }, text: SRC_LABEL[s.type] || s.type }));
    if (s.checked) cite.appendChild(U.h('span', { class: 'badge verified', style: { marginRight: '6px' }, title: 'เปิดตรวจสอบจริงเมื่อ ' + (s.checked_at || '') }, TLL.icon('check', 11), document.createTextNode('ตรวจแล้ว')));
    cite.appendChild(document.createTextNode(s.citation || s.url || ''));
    body.appendChild(cite);
    if (s.note) body.appendChild(U.h('div', { class: 'si-note' }, document.createTextNode(s.note)));
    if (s.url) {
      const row = U.h('div', { class: 'row tight', style: { marginTop: '6px' } });
      row.appendChild(U.h('a', { class: 'btn sm ghost', href: s.url, target: '_blank', rel: 'noopener noreferrer' }, TLL.icon('external', 14), document.createTextNode('เปิดแหล่ง')));
      row.appendChild(U.h('button', {
        class: 'btn sm ghost', type: 'button',
        onclick: async () => {
          const ok = await U.copyText(formatCitation(s));
          TLL.toast(ok ? 'คัดลอกการอ้างอิงแล้ว' : 'คัดลอกไม่สำเร็จ', ok ? 'ok' : 'err');
        },
      }, TLL.icon('copy', 14), document.createTextNode('คัดลอกอ้างอิง')));
      body.appendChild(row);
    }
    el.appendChild(body);
    return el;
  };

  function formatCitation(s) {
    const bits = [];
    if (s.citation) bits.push(s.citation);
    if (s.number) bits.push('ที่ ' + s.number);
    if (s.url) bits.push('<' + s.url + '>');
    if (s.checked_at) bits.push('(ตรวจสอบเมื่อ ' + s.checked_at + ')');
    return bits.join(' ');
  }

  C.sourcesBlock = function (sources, title) {
    if (!sources || !sources.length) {
      return U.h('div', { class: 'callout warn' }, TLL.icon('alert', 19),
        U.h('div', { class: 'co-body' }, U.h('strong', { text: 'ยังไม่มีแหล่งอ้างอิงเพิ่มเติม' }),
          U.h('p', { class: 'mb-0', text: 'รายการนี้ยังไม่มีหลักฐานที่ตรวจสอบได้ — โปรดถือเป็นข้อมูลที่ต้องตรวจสอบเพิ่ม' })));
    }
    const wrap = U.h('div', { class: 'section-block' });
    wrap.appendChild(C.sectionTitle('link', title || 'หลักฐานอ้างอิง', [U.h('span', { class: 'tiny muted', text: sources.length + ' รายการ' })]));
    const box = U.h('div');
    sources.forEach((s) => box.appendChild(C.sourceItem(s)));
    wrap.appendChild(box);
    return wrap;
  };

  /* ---------- การ์ด/แถว ---------- */
  C.articleRow = function (a, opts) {
    opts = opts || {};
    const R = TLL.registry;
    const st = TLL.store;
    const row = U.h('button', {
      class: 'art-row' + (st.isRead(a.id) ? ' read' : '') + (st.isBookmarked('articles', a.id) ? ' bookmarked' : ''),
      type: 'button',
      onclick: () => { if (opts.onPick) opts.onPick(a); else TLL.router.go('#/law/' + a.slug); },
    });
    row.appendChild(U.h('span', { class: 'ar-no', text: U.thaiToArabic(a.number) + (a.suffix ? ' ' + a.suffix : '') }));
    const b = U.h('div', { class: 'ar-body' });
    const t = U.h('div', { class: 'ar-title' });
    t.appendChild(document.createTextNode(a.heading));
    t.appendChild(document.createTextNode(' '));
    t.appendChild(C.statusBadge(a.status, false));
    b.appendChild(t);
    b.appendChild(U.h('div', { class: 'ar-excerpt', text: U.excerpt(a.plain_explanation || a.text || '', 150) }));
    row.appendChild(b);
    return row;
  };

  C.scoreRow = function (label, value, max) {
    max = max || 100;
    const pctv = U.clamp(Math.round((value / max) * 100), 0, 100);
    const cls = pctv >= 70 ? 'good' : (pctv >= 40 ? 'mid' : 'bad');
    return U.h('div', { class: 'score-row' },
      U.h('div', { class: 'sr-label', text: label }),
      U.h('div', { class: 'score-bar' }, U.h('i', { class: cls, style: { width: pctv + '%' } })),
      U.h('div', { class: 'sr-val', text: Math.round(value) + (max === 100 ? '%' : '/' + max) }));
  };

  C.emptyState = function (icon, title, desc, action) {
    const el = U.h('div', { class: 'empty-state' });
    el.appendChild(TLL.icon(icon || 'search', 54));
    el.appendChild(U.h('h3', { text: title || 'ไม่พบข้อมูล' }));
    if (desc) el.appendChild(U.h('p', { class: 'small muted', text: desc }));
    if (action) el.appendChild(action);
    return el;
  };

  C.breadcrumb = function (items) {
    const el = U.h('nav', { class: 'breadcrumb', 'aria-label': 'เส้นทาง' });
    items.forEach((it, i) => {
      if (i) el.appendChild(U.h('span', { class: 'sep', text: '/' }));
      if (it.href) el.appendChild(U.h('a', { href: it.href, text: it.label }));
      else el.appendChild(U.h('span', { class: 'cur', text: it.label }));
    });
    return el;
  };

  C.spinner = (label) => U.h('div', { class: 'loading-block' }, U.h('div', { class: 'spinner' }), label ? U.h('p', { class: 'small mt-3', text: label }) : null);

  /* ---------- skeleton loading ----------
     โครงร่างต้องเลียนแบบ "รูปร่างของเนื้อหาจริง" ไม่ใช่กล่องเทา generic
     (มิติของแต่ละ variant อยู่ใน css/app.css หัวข้อ skeleton loading)

     การเข้าถึง: ทุกก้อนถูกครอบด้วย role="status" + aria-busy="true" และมีข้อความ
     สถานะแบบ sr-only เพียงประโยคเดียว ส่วนแถบเทาทุกชิ้นถูก aria-hidden เพราะไม่มี
     สาระให้อ่าน — ถ้าไม่ทำอย่างนี้ screen reader จะอ่าน element ว่างทีละสิบกว่าชิ้น */

  function skBar(cls) { return U.h('div', { class: 'skeleton ' + cls, 'aria-hidden': 'true' }); }

  /** ครอบด้วยสถานะโหลด — ทุก skeleton preset ต้องผ่านที่นี่ */
  C.skWrap = function (node, label) {
    return U.h('div', { class: 'sk-wrap', role: 'status', 'aria-busy': 'true' },
      U.h('span', { class: 'sr-only', text: label || 'กำลังโหลด…' }),
      node);
  };

  /** แถวมาตราปลอม — คัดโครงจาก C.articleRow (เลข + ชื่อ/badge + excerpt สองบรรทัด) */
  C.skArticleRow = function () {
    return U.h('div', { class: 'sk-art-row', 'aria-hidden': 'true' },
      skBar('sk-art-no'),
      U.h('div', { class: 'sk-art-body' },
        U.h('div', { class: 'sk-row' }, skBar('sk-title sk-w50'), skBar('sk-badge')),
        skBar('sk-line sk-w100'),
        skBar('sk-line s sk-w70')));
  };

  /** รายการมาตรา — ใช้กับหน้าประมวลกฎหมายและผลค้นหา */
  C.skArticleList = function (n) {
    const box = U.h('div', { class: 'sk-stack md' });
    for (let i = 0; i < (n || 6); i++) box.appendChild(C.skArticleRow());
    return C.skWrap(box, 'กำลังโหลดรายการมาตรา');
  };

  /** การ์ดปลอม — ใช้กับหน้า Simulator / Quiz ที่เป็น grid ของการ์ด */
  C.skCard = function () {
    return U.h('div', { class: 'sk-card', 'aria-hidden': 'true' },
      U.h('div', { class: 'sk-stack' },
        skBar('sk-title sk-w60'),
        skBar('sk-line sk-w100'),
        skBar('sk-line s sk-w85'),
        U.h('div', { class: 'sk-row mt-2' }, skBar('sk-chip'), skBar('sk-chip'))));
  };

  C.skCards = function (n, label) {
    const box = U.h('div', { class: 'sk-stack lg' });
    for (let i = 0; i < (n || 4); i++) box.appendChild(C.skCard());
    return C.skWrap(box, label || 'กำลังโหลดรายการ');
  };

  /** หน้ามาตราเดียว — breadcrumb → หัวเรื่อง/ป้ายสถานะ → ตัวบท → คำอธิบาย → องค์ประกอบ */
  C.skArticlePage = function () {
    return C.skWrap(U.h('div', { class: 'sk-stack lg', 'aria-hidden': 'true' },
      skBar('sk-line s sk-w30'),
      U.h('div', { class: 'sk-stack' },
        skBar('sk-title sk-w60'),
        U.h('div', { class: 'sk-row' }, skBar('sk-badge'), skBar('sk-chip'))),
      skBar('sk-block'),
      U.h('div', { class: 'sk-stack' },
        skBar('sk-line sk-w100'), skBar('sk-line sk-w100'), skBar('sk-line sk-w85')),
      U.h('div', { class: 'sk-stack' },
        skBar('sk-line s sk-w40'), skBar('sk-line sk-w100'), skBar('sk-line sk-w70'))),
      'กำลังโหลดเนื้อหามาตรา');
  };

  /** จุดเรียกแบบเดียวสำหรับ router/เพจ: C.skPage('articleList' | 'articlePage' | 'cards', {count, label}) */
  C.skPage = function (kind, opts) {
    opts = opts || {};
    if (kind === 'articlePage') return C.skArticlePage();
    if (kind === 'cards') return C.skCards(opts.count, opts.label);
    return C.skArticleList(opts.count);
  };

  /** สถานะ pending ของปุ่มระหว่างรอ async — ใช้กับ action ที่เขียนลง store/IndexedDB
      คืน promise ของงานเพื่อให้เรียกต่อได้: C.withPending(btn, () => store.saveNow()) */
  C.withPending = function (btn, task, pendingHTML) {
    if (!btn || btn.dataset.pending === '1') return Promise.resolve();
    const html = btn.innerHTML;
    btn.dataset.pending = '1';
    btn.disabled = true;
    btn.classList.add('is-pending');
    if (pendingHTML) btn.innerHTML = pendingHTML;
    return Promise.resolve()
      .then(task)
      .finally(() => {
        delete btn.dataset.pending;
        btn.disabled = false;
        btn.classList.remove('is-pending');
        btn.innerHTML = html;
      });
  };

  C.ring = function (value, label, size) {
    size = size || 92;
    const r = (size - 12) / 2, c = 2 * Math.PI * r;
    const pctv = U.clamp(value, 0, 100);
    const el = U.h('div', { class: 'ring' });
    const svg = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <circle class="bg" cx="${size / 2}" cy="${size / 2}" r="${r}"/>
      <circle class="fg" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - pctv / 100)).toFixed(1)}"/>
    </svg>`;
    const holder = U.h('div', { style: { position: 'relative', width: size + 'px', height: size + 'px' } });
    holder.innerHTML = svg;
    holder.appendChild(U.h('div', { class: 'rv', style: { position: 'absolute', inset: '0', display: 'flex', alignItems: 'center', justifyContent: 'center' }, text: Math.round(pctv) + '%' }));
    el.appendChild(holder);
    if (label) el.appendChild(U.h('div', { class: 'rl', text: label }));
    return el;
  };
})();
