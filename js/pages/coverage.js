/* Thai Law Lab — pages/coverage.js — หน้าความครอบคลุม + รายการที่ต้องตรวจสอบ */
(function () {
  'use strict';
  const TLL = (window.TLL = window.TLL || {});
  const U = TLL.util;
  const P = (TLL.pages = TLL.pages || {});
  const C = () => TLL.ui;

  const STATE_LABEL = {
    complete: ['✓ ครบ', 'verified'],
    partial: ['◐ บางส่วน', 'needs_verification'],
    gap: ['✗ ขาด', 'danger'],
    planned: ['· ยังไม่ได้นำเข้า', 'neutral'],
    'planned-placeholder': ['· รอตรวจโครงสร้าง', 'neutral'],
  };

  P.coverage = function () {
    const R = TLL.registry;
    TLL.chrome.setActive('coverage');
    TLL.chrome.sidebar(null); TLL.chrome.sidePanel(null);

    const out = [];
    out.push(C().breadcrumb([{ href: '#/', label: 'หน้าแรก' }, { label: 'ความครอบคลุม' }]));
    out.push(U.h('h1', { text: 'รายงานความครอบคลุม' }));
    out.push(U.h('p', { class: 'muted', text: 'สร้างอัตโนมัติจากโครงสร้างใน data/structure.js เทียบกับมาตราที่มีอยู่จริงในฐาน · ตรวจเลขมาตราขาดหายทุกช่วง' }));

    /* สรุปภาพรวม */
    const st = R.stats;
    out.push(U.h('div', { class: 'stat-grid mb-5' },
      U.h('div', { class: 'stat-card' }, U.h('div', { class: 'sv', text: String(st.articles) }), U.h('div', { class: 'sl', text: 'มาตราในฐาน' })),
      U.h('div', { class: 'stat-card' }, U.h('div', { class: 'sv', text: String(st.scenarios) }), U.h('div', { class: 'sl', text: 'เหตุการณ์' })),
      U.h('div', { class: 'stat-card' }, U.h('div', { class: 'sv', text: String(st.quiz) }), U.h('div', { class: 'sl', text: 'ข้อสอบ' })),
      U.h('div', { class: 'stat-card accent' }, U.h('div', { class: 'sv', text: String(st.errors) }), U.h('div', { class: 'sl', text: 'ปัญหาข้อมูลที่ตรวจพบ' }))));

    /* ตารางรายกฎหมาย */
    out.push(U.h('h2', { text: 'รายกฎหมาย' }));
    const tw = U.h('div', { class: 'table-wrap mb-6' });
    const tb = U.h('table', { class: 'data-table' });
    tb.appendChild(U.h('thead', {}, U.h('tr', {},
      U.h('th', { text: 'กฎหมาย' }), U.h('th', { class: 'num', text: 'ใส่แล้ว' }),
      U.h('th', { class: 'num', text: 'verified' }), U.h('th', { class: 'num', text: 'รอตรวจ' }), U.h('th', { class: 'num', text: 'สรุปสาระ' }),
      U.h('th', { text: 'สถานะ' }))));
    const tbody = U.h('tbody');
    st.laws.forEach((l) => {
      const law = R.law(l.law);
      tbody.appendChild(U.h('tr', {},
        U.h('td', {}, U.h('strong', { text: law.short }), U.h('span', { class: 'tiny muted', text: ' ' + law.name })),
        U.h('td', { class: 'num', text: String(l.total) }),
        U.h('td', { class: 'num', style: { color: 'var(--ok)' }, text: String(l.byStatus.verified || 0) }),
        U.h('td', { class: 'num', style: { color: 'var(--warn)' }, text: String(l.byStatus.needs_verification || 0) }),
        U.h('td', { class: 'num', style: { color: 'var(--info)' }, text: String(l.byStatus.summary_only || 0) }),
        U.h('td', {}, law.planned ? U.h('span', { class: 'badge neutral', text: 'ยังไม่ได้นำเข้า' }) : U.h('span', { class: 'badge verified', text: 'นำเข้าแล้ว' }))));
    });
    tb.appendChild(tbody);
    tw.appendChild(tb);
    out.push(tw);

    /* ตารางรายช่วง (gap checker) */
    out.push(U.h('h2', { text: 'รายช่วงโครงสร้าง (gap checker)' }));
    out.push(U.h('p', { class: 'small muted', text: '“ครบ” = มีครบทุกเลขมาตราในช่วง · “บางส่วน” = เป็นช่วงแม่ที่ยังนำเข้าไม่หมดทั้งช่วง · “ขาด” = มีเลขมาตราหายในช่วงใบ ซึ่งต้องแก้' }));
    const gaps = computeGaps(R);
    const tw2 = U.h('div', { class: 'table-wrap mb-6' });
    const tb2 = U.h('table', { class: 'data-table' });
    tb2.appendChild(U.h('thead', {}, U.h('tr', {},
      U.h('th', { text: 'ช่วง' }), U.h('th', { class: 'num', text: 'มี/ควร' }), U.h('th', { text: 'สถานะ' }), U.h('th', { text: 'เลขที่ขาด' }))));
    const tb2b = U.h('tbody');
    gaps.forEach((g) => {
      const [lbl, cls] = STATE_LABEL[g.state] || [g.state, 'neutral'];
      tb2b.appendChild(U.h('tr', {},
        U.h('td', {}, U.h('span', { class: 'tiny muted', text: (R.law(g.law) || {}).short + ' · ' }), document.createTextNode(g.title)),
        U.h('td', { class: 'num', text: g.have + '/' + g.expected }),
        U.h('td', {}, U.h('span', { class: 'badge ' + cls, text: lbl })),
        U.h('td', { class: 'tiny', text: g.state === 'complete' ? '—' : (g.missing.length ? g.missing.slice(0, 24).join(', ') + (g.missing.length > 24 ? ' …' : '') : (g.note || '—')) })));
    });
    tb2.appendChild(tb2b);
    tw2.appendChild(tb2);
    out.push(tw2);

    /* เลขมาตราที่ไม่มีในฉบับปัจจุบัน (จาก inventory จริงของฐานข้อมูล) */
    const inv = (window.TLL_RAW || {}).known_inventory || {};
    const invKeys = Object.keys(inv);
    if (invKeys.length) {
      out.push(U.h('h2', { class: 'mt-6', text: 'เลขมาตราที่ไม่มีในฉบับปัจจุบัน' }));
      out.push(U.h('p', { class: 'small muted', text: 'ได้มาจากบัญชี URL จริงของฐานข้อมูล (sitemap) — เลขที่หายไปคือมาตราที่ถูกยกเลิกหรือตัดออกในการตรวจชำระ จึงไม่ถือเป็น "ช่องว่าง" ที่ต้องเติม' }));
      invKeys.forEach((k) => {
        const v = inv[k];
        out.push(U.h('div', { class: 'card flat mb-3', style: { background: 'var(--surface-2)' } },
          U.h('div', { class: 'row tight mb-2' }, U.h('strong', { class: 'small', text: (R.law(k) || {}).short || k }),
            U.h('span', { class: 'tiny muted', text: `ช่วง ม.${v.min}–${v.max} · มีอยู่จริง ${v.distinct_numbers} เลข` })),
          U.h('p', { class: 'small mb-0', text: (v.note || '') + ' · แหล่ง: ' + (v.source || '') })));
      });
    }

    /* รายการที่ต้องตรวจสอบเพิ่ม */
    out.push(U.h('h2', { text: 'รายการที่ต้องตรวจสอบเพิ่ม' }));
    const need = R.articles.filter((a) => a.status !== 'verified');
    const noAnn = R.articles.filter((a) => !a.plain_explanation);
    const cards = U.h('div', { class: 'grid cols-2' });

    const c1 = U.h('div', { class: 'card' });
    c1.appendChild(U.h('div', { class: 'card-head' }, TLL.icon('alert', 18), U.h('h3', { class: 'mb-0', text: `มาตราที่ไม่ใช่ verified (${need.length})` })));
    if (!need.length) c1.appendChild(U.h('p', { class: 'small', style: { color: 'var(--ok)' }, text: 'ทุกมาตรามีตัวบทที่ตรวจสอบแล้ว' }));
    need.slice(0, 60).forEach((a) => c1.appendChild(U.h('div', { class: 'row tight mb-2' }, C().statusBadge(a.status, false), U.h('a', { class: 'small', href: '#/law/' + a.slug, text: 'มาตรา ' + U.thaiToArabic(a.number) + (a.suffix ? ' ' + a.suffix : '') + ' ' + a.heading }))));
    cards.appendChild(c1);

    const c2 = U.h('div', { class: 'card' });
    c2.appendChild(U.h('div', { class: 'card-head' }, TLL.icon('sparkle', 18), U.h('h3', { class: 'mb-0', text: `มาตราที่ยังไม่มีคำอธิบายภาษาง่าย (${noAnn.length})` })));
    if (!noAnn.length) c2.appendChild(U.h('p', { class: 'small', style: { color: 'var(--ok)' }, text: 'ครบทุกมาตรา' }));
    else c2.appendChild(U.h('p', { class: 'small muted', text: 'รายการต่อไปนี้มีเฉพาะตัวบท ยังไม่มีคำอธิบาย/องค์ประกอบ/ตัวอย่าง — จะเพิ่มในชุดเนื้อหาถัดไป' }));
    noAnn.slice(0, 60).forEach((a) => c2.appendChild(U.h('div', { class: 'row tight mb-2' }, U.h('span', { class: 'tiny mono muted', text: a.id }), U.h('a', { class: 'small', href: '#/law/' + a.slug, text: a.heading }))));
    cards.appendChild(c2);
    out.push(cards);

    /* ปัญหาที่ validator ตรวจพบในเบราว์เซอร์ */
    out.push(U.h('h2', { class: 'mt-6', text: 'ผลการตรวจข้อมูลในเบราว์เซอร์' }));
    const issues = R.issues;
    if (!issues.length) out.push(U.h('div', { class: 'callout ok' }, TLL.icon('checkCircle', 18), U.h('div', { class: 'co-body', text: 'ไม่พบปัญหา: ทุกรายการมี sources, id ไม่ซ้ำ, การอ้างมาตราทั้งหมดชี้ถึงของจริง' })));
    else {
      const box = U.h('div', { class: 'card' });
      issues.slice(0, 120).forEach((i) => box.appendChild(U.h('div', { class: 'small mb-2' },
        U.h('span', { class: 'badge ' + (i.sev === 'error' ? 'danger' : 'needs_verification'), text: i.sev }),
        document.createTextNode(' ' + i.code + ': ' + i.msg))));
      out.push(box);
    }

    /* ความสมบูรณ์ตัวบท */
    out.push(U.h('div', { class: 'callout info mt-5' }, TLL.icon('shield', 18),
      U.h('div', { class: 'co-body' },
        U.h('strong', { text: 'ความสมบูรณ์ของตัวบท' }),
        U.h('p', { class: 'mb-0 small', text: `ตัวบททั้งหมดคัดจาก ThaiDeka (ฐานข้อมูลกฎหมาย สำนักงานศาลยุติธรรม) เมื่อ ${U.verifiedDateRange() || 'วันที่ระบุไว้ในแต่ละมาตรา'} · การจัดวรรคเพื่อการอ่านผ่านการตรวจแล้วว่าไม่ทำให้ตัวอักษรสูญหายหรือเปลี่ยนแปลง (tools/build-data.mjs) · ก่อนใช้อ้างอิงทางการควรเทียบเคียงกับราชกิจจานุเบกษาและระบบกฎหมายกลางกฤษฎีกา` }))));

    /* roadmap */
    out.push(U.h('h2', { class: 'mt-6', text: 'แผนนำเข้าถัดไป' }));
    const road = U.h('ul', { class: 'small' });
    [
      'ป.อ. ลักษณะ 11 ความผิดต่อเสรีภาพและชื่อเสียง (ม.309–333) — จำเป็นสำหรับหมวดเหตุการณ์เสรีภาพ/ชื่อเสียง',
      'ป.พ.พ. บรรพ 3 ลักษณะ 4 เช่าทรัพย์สิน (ม.537–571/9) — เคสเช่าห้อง/เช่าบ้านที่พบบ่อย',
      'ป.พ.พ. บรรพ 2 ลักษณะ 1–2 (หนี้/สัญญา: ม.194–232, 354–397) — พื้นฐานที่ข้อวิเคราะห์อ้างถึงบ่อย',
      'ป.พ.พ. บรรพ 5 ครอบครัว และ บรรพ 6 มรดก',
      'พ.ร.บ.คุ้มครองแรงงาน, พ.ร.บ.คอมพิวเตอร์ฯ, PDPA, พ.ร.บ.คุ้มครองผู้บริโภค (P2)',
    ].forEach((t) => road.appendChild(U.h('li', { text: t })));
    out.push(road);

    TLL.chrome.setMain(out);
  };

  /** คำนวณ gap แบบเดียวกับ tools/validate.mjs แต่รันในเบราว์เซอร์ */
  function computeGaps(R) {
    const ranges = [];
    (function walk(nodes, trail) {
      for (const n of nodes) {
        const here = n.from != null ? [...trail, n] : trail;
        if (n.from != null && n.to != null) ranges.push({ node: n, trail: here });
        walk(n.children || [], here);
      }
    })(window.TLL_RAW.structure || [], []);
    const hasRangeKids = (n) => (n.children || []).some((c) => c.from != null && c.to != null);
    return ranges.map((r) => {
      const law = r.node.law || r.trail[0].law;
      const suf = r.node.suffixes || {};
      const exp = [];
      for (let n = r.node.from; n <= r.node.to; n++) {
        exp.push(law + ':' + n);
        (suf[n] || []).forEach((s) => exp.push(law + ':' + n + ' ' + s));
      }
      const missing = exp.filter((x) => !R.article(x));
      const have = exp.length - missing.length;
      let state;
      if (have === 0) state = r.node.placeholder ? 'planned-placeholder' : 'planned';
      else if (!missing.length) state = 'complete';
      else state = hasRangeKids(r.node) ? 'partial' : 'gap';
      return {
        law, title: r.node.title, have, expected: r.node.expected != null ? r.node.expected : exp.length,
        state, missing: missing.map((m) => m.replace(law + ':', '')), note: r.node.note,
      };
    });
  }
})();
