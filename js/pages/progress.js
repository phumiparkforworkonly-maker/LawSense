/* Thai Law Lab — pages/progress.js — dashboard ความคืบหน้า */
(function () {
  'use strict';
  const TLL = (window.TLL = window.TLL || {});
  const U = TLL.util;
  const P = (TLL.pages = TLL.pages || {});
  const C = () => TLL.ui;

  P.progress = function () {
    const R = TLL.registry, st = TLL.store;
    TLL.chrome.setActive('progress');
    TLL.chrome.sidebar(null); TLL.chrome.sidePanel(null);

    const out = [];
    out.push(C().breadcrumb([{ href: '#/', label: 'หน้าแรก' }, { label: 'ความคืบหน้า' }]));
    out.push(U.h('h1', { text: 'ความคืบหน้าของคุณ' }));
    out.push(U.h('p', { class: 'small muted', text: 'บันทึกในเครื่องของคุณเองผ่าน IndexedDB (ไม่ใช้ localStorage) — ข้อมูลอยู่เฉพาะในเบราว์เซอร์นี้' }));

    const qs = st.quizStats();
    out.push(U.h('div', { class: 'stat-grid mb-5' },
      U.h('div', { class: 'stat-card' }, U.h('div', { class: 'sv', text: st.readCount() + '/' + R.articles.length }), U.h('div', { class: 'sl', text: 'มาตราที่อ่านแล้ว' })),
      U.h('div', { class: 'stat-card' }, U.h('div', { class: 'sv', text: st.scenarioCount() + '/' + R.scenarios.length }), U.h('div', { class: 'sl', text: 'เหตุการณ์ที่ผ่านแล้ว' })),
      U.h('div', { class: 'stat-card accent' }, U.h('div', { class: 'sv', text: qs.pct + '%' }), U.h('div', { class: 'sl', text: 'คะแนน Quiz รวม' })),
      U.h('div', { class: 'stat-card' }, U.h('div', { class: 'sv', text: qs.unlockedLevel + '/5' }), U.h('div', { class: 'sl', text: 'ระดับที่ปลดล็อก' })),
      U.h('div', { class: 'stat-card' }, U.h('div', { class: 'sv', text: (st.all().bookmarks.articles || []).length }), U.h('div', { class: 'sl', text: 'บุ๊กมาร์ก' }))));

    const grid = U.h('div', { class: 'grid cols-2' });

    /* อ่านรายหมวด/กฎหมาย */
    const readCard = U.h('div', { class: 'card' });
    readCard.appendChild(U.h('div', { class: 'card-head' }, TLL.icon('book', 18), U.h('h3', { class: 'mb-0', text: 'การอ่านรายกฎหมาย' })));
    const rb = U.h('div', { class: 'bar-chart' });
    R.laws.filter((l) => !l.planned).forEach((law) => {
      const arts = R.articlesOfLaw(law.id);
      const read = arts.filter((a) => st.isRead(a.id)).length;
      rb.appendChild(U.h('div', { class: 'bar-row' },
        U.h('div', { class: 'bl' }, U.h('i', { class: 'cdot', style: { background: law.color } }), U.h('span', { class: 'txt', text: law.short })),
        U.h('div', { class: 'bar-track' }, U.h('i', { style: { width: U.pct(read, arts.length) + '%', '--bc': law.color } })),
        U.h('div', { class: 'bv', text: read + '/' + arts.length })));
    });
    readCard.appendChild(rb);
    grid.appendChild(readCard);

    /* quiz รายหมวด */
    const qCard = U.h('div', { class: 'card' });
    qCard.appendChild(U.h('div', { class: 'card-head' }, TLL.icon('quiz', 18), U.h('h3', { class: 'mb-0', text: 'คะแนน Quiz รายหมวด' })));
    const qb = U.h('div', { class: 'bar-chart' });
    const byCat = st.all().quiz.byCategory || {};
    const cats = Object.keys(byCat);
    if (!cats.length) qb.appendChild(U.h('p', { class: 'small muted', text: 'ยังไม่ได้ทำ Quiz — เริ่มที่ระดับ 1' }));
    cats.forEach((c) => {
      const v = byCat[c]; const cat = R.category(c);
      qb.appendChild(U.h('div', { class: 'bar-row' },
        U.h('div', { class: 'bl' }, U.h('i', { class: 'cdot', style: { background: cat ? cat.color : 'var(--brand)' } }), U.h('span', { class: 'txt', text: cat ? cat.name : c })),
        U.h('div', { class: 'bar-track' }, U.h('i', { class: (v.correct / v.asked) >= .7 ? 'good' : 'mid', style: { width: U.pct(v.correct, v.asked) + '%' } })),
        U.h('div', { class: 'bv', text: U.pct(v.correct, v.asked) + '%' })));
    });
    qCard.appendChild(qb);
    qCard.appendChild(U.h('div', { class: 'btn-row mt-3' }, U.h('a', { class: 'btn sm', href: '#/quiz' }, TLL.icon('play', 14), document.createTextNode('ทำต่อ'))));
    grid.appendChild(qCard);

    /* quiz รายระดับ */
    const lCard = U.h('div', { class: 'card' });
    lCard.appendChild(U.h('div', { class: 'card-head' }, TLL.icon('chart', 18), U.h('h3', { class: 'mb-0', text: 'คะแนนรายระดับ' })));
    const lb = U.h('div', { class: 'bar-chart' });
    [1, 2, 3, 4, 5].forEach((l) => {
      const v = (st.all().quiz.byLevel || {})[l];
      const bank = R.quiz.filter((q) => q.level === l).length;
      lb.appendChild(U.h('div', { class: 'bar-row' },
        U.h('div', { class: 'bl' }, U.h('span', { class: 'txt', text: 'ระดับ ' + l })),
        U.h('div', { class: 'bar-track' }, U.h('i', { style: { width: (v ? U.pct(v.correct, v.asked) : 0) + '%' } })),
        U.h('div', { class: 'bv', text: v ? U.pct(v.correct, v.asked) + '% (' + bank + ' ข้อในคลัง)' : bank + ' ข้อในคลัง' })));
    });
    lCard.appendChild(lb);
    grid.appendChild(lCard);

    /* เหตุการณ์รายหมวด */
    const sCard = U.h('div', { class: 'card' });
    sCard.appendChild(U.h('div', { class: 'card-head' }, TLL.icon('play', 18), U.h('h3', { class: 'mb-0', text: 'เหตุการณ์รายหมวด' })));
    const sb = U.h('div', { class: 'bar-chart' });
    const scats = U.groupBy(R.scenarios, (s) => s.category);
    Object.keys(scats).forEach((c) => {
      const arr = scats[c];
      const done = arr.filter((s) => st.scenarioDone(s.id)).length;
      const cat = R.category(c);
      sb.appendChild(U.h('div', { class: 'bar-row' },
        U.h('div', { class: 'bl' }, U.h('i', { class: 'cdot', style: { background: cat ? cat.color : 'var(--brand)' } }), U.h('span', { class: 'txt', text: cat ? cat.name : c })),
        U.h('div', { class: 'bar-track' }, U.h('i', { style: { width: U.pct(done, arr.length) + '%', '--bc': cat ? cat.color : 'var(--brand)' } })),
        U.h('div', { class: 'bv', text: done + '/' + arr.length })));
    });
    sCard.appendChild(sb);
    grid.appendChild(sCard);
    out.push(grid);

    /* บุ๊กมาร์ก */
    out.push(U.h('h2', { class: 'mt-6', id: 'bookmarks', text: 'บุ๊กมาร์ก' }));
    const bm = st.all().bookmarks.articles || [];
    if (!bm.length) out.push(U.h('p', { class: 'muted small', text: 'ยังไม่มีบุ๊กมาร์ก — กดปุ่มบุ๊กมาร์กในหน้ามาตราเพื่อเก็บไว้ทวน' }));
    else {
      const list = U.h('div', { class: 'stack', style: { gap: '8px' } });
      bm.forEach((id) => {
        const a = R.article(id);
        if (!a) return;
        list.appendChild(C().articleRow(a, { onPick: (x) => TLL.router.go('#/law/' + x.slug) }));
      });
      out.push(list);
    }

    /* ประวัติการทำ quiz */
    const atts = st.all().quiz.attempts || [];
    if (atts.length) {
      out.push(U.h('h2', { class: 'mt-6', text: 'ประวัติการทำ Quiz' }));
      const tw = U.h('div', { class: 'table-wrap' });
      const tb = U.h('table', { class: 'data-table' });
      tb.appendChild(U.h('thead', {}, U.h('tr', {},
        U.h('th', { text: 'เมื่อ' }), U.h('th', { text: 'ระดับ' }), U.h('th', { text: 'หมวด' }), U.h('th', { class: 'num', text: 'ถูก/ทั้งหมด' }), U.h('th', { class: 'num', text: '%' }))));
      const tbody = U.h('tbody');
      atts.slice(0, 30).forEach((a) => {
        const cat = R.category(a.category);
        tbody.appendChild(U.h('tr', {},
          U.h('td', { class: 'tiny', text: U.thaiDate(a.at) }),
          U.h('td', { text: String(a.level) }),
          U.h('td', { text: a.category === 'mixed' ? 'ผสม' : (cat ? cat.name : a.category) }),
          U.h('td', { class: 'num', text: a.correct + '/' + a.total }),
          U.h('td', { class: 'num strong', style: { color: a.correct / a.total >= .7 ? 'var(--ok)' : 'var(--warn)' }, text: U.pct(a.correct, a.total) + '%' })));
      });
      tb.appendChild(tbody);
      tw.appendChild(tb);
      out.push(tw);
    }

    const resetBtn = U.h('button', {
      class: 'btn', type: 'button',
      onclick: () => {
        if (!confirm('ล้างความคืบหน้าทั้งหมดในเครื่องนี้? (บุ๊กมาร์ก, การอ่าน, คะแนน)')) return;
        // รอผลเขียนลง IndexedDB จริงก่อนแจ้งผู้ใช้ — เดิม toast "สำเร็จ" เด้งทันที
        // โดยไม่รู้ว่า transaction จะเสร็จหรือล้มเหลว และปุ่มกดซ้ำได้ระหว่างนั้น
        C().withPending(resetBtn, () => st.reset(), 'กำลังล้าง…').then((ok) => {
          TLL.toast(ok ? 'ล้างความคืบหน้าแล้ว' : 'ล้างในเซสชันนี้แล้ว แต่บันทึกลงเครื่องไม่สำเร็จ', ok ? 'ok' : 'err', 2600);
          P.progress();
        });
      },
    }, TLL.icon('refresh', 15), document.createTextNode('ล้างความคืบหน้า'));
    out.push(U.h('div', { class: 'btn-row mt-6' }, resetBtn));

    TLL.chrome.setMain(out);
  };
})();
