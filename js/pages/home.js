/* Thai Law Lab — pages/home.js */
(function () {
  'use strict';
  const TLL = (window.TLL = window.TLL || {});
  const U = TLL.util;
  const P = (TLL.pages = TLL.pages || {});
  const C = () => TLL.ui;

  P.home = function () {
    const R = TLL.registry, st = TLL.store;
    TLL.chrome.setActive('home');
    TLL.chrome.sidebar(null); TLL.chrome.sidePanel(null);

    const out = [];
    const stats = R.stats;

    /* hero */
    const hero = U.h('section', { class: 'hero' });
    hero.appendChild(U.h('h1', { text: 'เรียนกฎหมายไทยจากตัวบทจริง ทีละขั้น' }));
    hero.appendChild(U.h('p', { text: `ประมวลกฎหมาย ${stats.articles} มาตราที่คัดตัวบทจากฐานข้อมูลศาล · เหตุการณ์จำลองพร้อมภาพ ${stats.scenarios} เรื่อง · โจทย์ไล่ระดับ ${stats.quiz} ข้อ · ทุกคำอธิบายมีหลักฐานอ้างอิงกำกับ` }));
    hero.appendChild(U.h('div', { class: 'btn-row' },
      U.h('a', { class: 'btn', href: '#/law' }, TLL.icon('book', 17), document.createTextNode('เปิดประมวลกฎหมาย')),
      U.h('a', { class: 'btn ghost', href: '#/sim' }, TLL.icon('play', 17), document.createTextNode('ลอง Simulator')),
      U.h('a', { class: 'btn ghost', href: '#/quiz' }, TLL.icon('quiz', 17), document.createTextNode('ทำ Quiz'))));
    out.push(hero);

    /* สถานะความน่าเชื่อถือของข้อมูล */
    const verified = R.articles.filter((a) => a.status === 'verified').length;
    out.push(U.h('div', { class: 'callout ' + (verified === R.articles.length ? 'ok' : 'warn') },
      TLL.icon(verified === R.articles.length ? 'checkCircle' : 'alert', 19),
      U.h('div', { class: 'co-body' },
        U.h('strong', { text: `ตัวบท ${verified}/${R.articles.length} มาตราผ่านการตรวจสอบกับฐานข้อมูลกฎหมาย (ThaiDeka) เมื่อ ${U.verifiedDateRange() || 'วันที่ระบุไว้ในแต่ละมาตรา'}` }),
        U.h('p', { class: 'mb-0 small', text: 'แต่ละมาตราระบุสถานะ verified / needs_verification / summary_only ไว้ชัดเจน และแนบลิงก์ราชกิจจานุเบกษากับระบบกฎหมายกลางกฤษฎีกาไว้ให้เทียบเคียง — ดูรายละเอียดที่หน้าความครอบคลุม' }),
        U.h('div', { class: 'btn-row mt-2' }, U.h('a', { class: 'btn sm ghost', href: '#/coverage' }, document.createTextNode('ดูรายงานความครอบคลุม'))))));

    /* ฟีเจอร์ */
    const feats = U.h('div', { class: 'grid cols-3 mb-6' });
    [
      ['book', 'ประมวลกฎหมาย (Law Codex)', 'โครงสร้าง บรรพ/ภาค → ลักษณะ → หมวด → ส่วน → มาตรา ครบตามสารบัญ พร้อมตัวตรวจเลขมาตราขาดหาย', '#/law'],
      ['play', 'Simulator เหตุการณ์', 'เรื่องเล่าจากชีวิตจริง พร้อมภาพประกอบแบบฉากต่อฉาก ให้คุณสรุปเคสเองก่อนเทียบเฉลย', '#/sim'],
      ['quiz', 'Quiz ไล่ระดับ 5 ขั้น', 'จากจำได้จนถึงระดับข้อสอบเนติฯ สุ่มกระจายหัวข้อและถ่วงน้ำหนักจุดที่คุณอ่อน', '#/quiz'],
      ['link', 'ระบบหลักฐานอ้างอิง', 'ทุกคำอธิบายและทุกเฉลยกำกับแหล่งที่มา: ตัวบท, เลขฎีกาจริง, ตำรา — คัดลอกการอ้างอิงได้', '#/sources'],
      ['chart', 'ความคืบหน้า', 'สถิติการอ่าน การทำเหตุการณ์ และคะแนนรายหมวด พร้อมคำแนะนำสิ่งที่ควรเรียนต่อ', '#/progress'],
      ['target', 'ความครอบคลุม', 'ตารางบอกชัดว่ากฎหมายแต่ละฉบับใส่แล้วกี่มาตรา สถานะใด และช่วงใดยังขาด', '#/coverage'],
    ].forEach(([ic, t, d, href]) => {
      feats.appendChild(U.h('a', { class: 'feature-card', href },
        U.h('div', { class: 'fc-ico' }, TLL.icon(ic, 23)),
        U.h('div', {}, U.h('h3', { text: t }), U.h('p', { text: d }))));
    });
    out.push(feats);

    /* เรียนต่อจากจุดที่ค้าง */
    const cont = U.h('div', { class: 'grid cols-2' });
    cont.appendChild(dailyCard());
    cont.appendChild(continueCard());
    out.push(cont);

    TLL.chrome.setMain(out);
  };

  function dailyCard() {
    const R = TLL.registry;
    const d = TLL.store.dailySeed();
    const list = R.scenarios;
    const rng = U.rng(d.seed);
    const s = list.length ? list[Math.floor(rng() * list.length)] : null;
    const card = U.h('div', { class: 'card' });
    card.appendChild(U.h('div', { class: 'card-head' }, TLL.icon('sparkle', 20), U.h('h3', { class: 'mb-0', text: 'เคสประจำวัน' }), U.h('span', { class: 'tiny muted', text: U.thaiDate(d.date) })));
    if (!s) { card.appendChild(U.h('p', { class: 'muted', text: 'ยังไม่มีเหตุการณ์ในฐานข้อมูล' })); return card; }
    card.appendChild(U.h('div', { class: 'sc-thumb mb-3', style: { borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border)' }, html: TLL.svg.renderThumb(s.scenes[0]) }));
    card.appendChild(U.h('h4', { text: s.title }));
    card.appendChild(U.h('p', { class: 'small muted', text: U.excerpt(s.story, 120) }));
    card.appendChild(U.h('a', { class: 'btn primary sm', href: '#/sim/' + s.id }, TLL.icon('play', 15), document.createTextNode('เริ่มเคส')));
    return card;
  }

  function continueCard() {
    const R = TLL.registry, st = TLL.store;
    const card = U.h('div', { class: 'card' });
    card.appendChild(U.h('div', { class: 'card-head' }, TLL.icon('target', 20), U.h('h3', { class: 'mb-0', text: 'ควรเรียนอะไรต่อ' })));
    const recs = [];
    const readN = st.readCount();
    const arts = R.articles;
    if (readN < arts.length) {
      const next = arts.find((a) => !st.isRead(a.id));
      if (next) recs.push({ icon: 'book', text: `อ่านต่อ: มาตรา ${U.thaiToArabic(next.number)}${next.suffix ? ' ' + next.suffix : ''} ${next.heading}`, href: '#/law/' + next.slug });
    }
    const qs = st.quizStats();
    if (qs.attempts === 0) recs.push({ icon: 'quiz', text: 'เริ่ม Quiz ระดับ 1 เพื่อวัดพื้นฐาน', href: '#/quiz' });
    else {
      const weak = Object.entries(st.all().quiz.byCategory)
        .map(([c, v]) => ({ c, acc: v.asked ? v.correct / v.asked : 0, n: v.asked }))
        .sort((a, b) => a.acc - b.acc)[0];
      if (weak && weak.acc < 0.8) {
        const cat = R.category(weak.c);
        recs.push({ icon: 'quiz', text: `เก็บจุดอ่อน: หมวด${cat ? cat.name : weak.c} ถูกเพียง ${Math.round(weak.acc * 100)}%`, href: '#/quiz?cat=' + weak.c });
      }
    }
    const undone = R.scenarios.filter((s) => !st.scenarioDone(s.id));
    if (undone.length) recs.push({ icon: 'play', text: `เหตุการณ์ที่ยังไม่ได้ทำอีก ${undone.length} เรื่อง`, href: '#/sim' });
    const bm = st.all().bookmarks.articles || [];
    if (bm.length) recs.push({ icon: 'bookmark', text: `บุ๊กมาร์กที่ค้างไว้ ${bm.length} รายการ`, href: '#/progress#bookmarks' });
    if (!recs.length) recs.push({ icon: 'checkCircle', text: 'เยี่ยม! คุณเก็บเนื้อหาชุดแรกครบแล้ว — ลองโหมดสุ่มเหตุการณ์', href: '#/sim' });
    recs.slice(0, 4).forEach((r) => {
      card.appendChild(U.h('a', { class: 'feature-card mb-2', href: r.href, style: { padding: '10px 12px' } },
        U.h('div', { class: 'fc-ico', style: { width: '34px', height: '34px' } }, TLL.icon(r.icon, 18)),
        U.h('div', { class: 'small', style: { alignSelf: 'center' }, text: r.text })));
    });
    return card;
  }
})();
