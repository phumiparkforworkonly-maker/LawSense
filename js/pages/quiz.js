/* Thai Law Lab — pages/quiz.js
   ธนาคารโจทย์ 5 ระดับ · 6 รูปแบบ · กฎการสุ่มกระจายหัวข้อ · ปลดล็อกตามเกณฑ์ */
(function () {
  'use strict';
  const TLL = (window.TLL = window.TLL || {});
  const U = TLL.util;
  const P = (TLL.pages = TLL.pages || {});
  const C = () => TLL.ui;

  const LEVELS = [
    { n: 1, name: 'จำและรู้จัก', desc: 'นิยาม ตัวเลข ฐานความผิด' },
    { n: 2, name: 'เข้าใจ', desc: 'เลือกข้อความที่ถูกต้อง' },
    { n: 3, name: 'ประยุกต์', desc: 'ข้อเท็จจริงสั้น → มาตราใด' },
    { n: 4, name: 'วิเคราะห์/เปรียบเทียบ', desc: 'แยกแยะมาตราที่คล้ายกัน' },
    { n: 5, name: 'ระดับเนติ/ตั๋ว', desc: 'หลายประเด็น หลายมาตรา' },
  ];
  const SET_SIZE = 10;
  const PASS = 0.7;

  /* ============================================================
     หน้าหลัก quiz
     ============================================================ */
  P.quizIndex = function (params) {
    const R = TLL.registry, st = TLL.store;
    TLL.chrome.setActive('quiz');
    TLL.chrome.sidebar(null); TLL.chrome.sidePanel(null);

    const state = { level: Math.min(st.all().quiz.unlockedLevel || 1, 5), category: params.cat || 'mixed', article: params.article || '' };

    const out = [];
    out.push(C().breadcrumb([{ href: '#/', label: 'หน้าแรก' }, { label: 'Quiz' }]));
    out.push(U.h('h1', { text: 'แบบฝึกหัดไล่ระดับ' }));
    out.push(U.h('p', { class: 'muted', text: `ผ่านเกณฑ์ ${Math.round(PASS * 100)}% เพื่อปลดล็อกระดับถัดไป · ชุดละ ${SET_SIZE} ข้อ` }));

    /* level track */
    const track = U.h('div', { class: 'level-track mb-5' });
    LEVELS.forEach((lv) => {
      const unlocked = lv.n <= st.all().quiz.unlockedLevel;
      const stats = st.all().quiz.byLevel[lv.n];
      const card = U.h('button', {
        class: 'level-card' + (state.level === lv.n ? ' current' : ''), type: 'button',
        disabled: !unlocked,
        onclick: () => { state.level = lv.n; U.$$('.level-card', track).forEach((x) => x.classList.remove('current')); card.classList.add('current'); },
      });
      card.appendChild(U.h('div', { class: 'lv-n', text: String(lv.n) }));
      card.appendChild(U.h('div', { class: 'lv-name', text: lv.name }));
      card.appendChild(U.h('div', { class: 'tiny muted', text: lv.desc }));
      const bank = R.quiz.filter((q) => q.level === lv.n).length;
      card.appendChild(U.h('div', { class: 'tiny mt-2', style: { color: unlocked ? 'var(--ok)' : 'var(--text-3)' } },
        document.createTextNode(unlocked ? `${bank} ข้อในคลัง` + (stats ? ` · ทำถูก ${U.pct(stats.correct, stats.asked)}%` : '') : '🔒 ล็อก')));
      track.appendChild(card);
    });
    out.push(track);

    /* category */
    out.push(U.h('h3', { text: 'เลือกหมวด' }));
    const catRow = U.h('div', { class: 'row tight mb-4 wrap-flex' });
    const mk = (id, label) => {
      const b = U.h('button', { class: 'chip', type: 'button', 'aria-pressed': String(state.category === id), text: label });
      b.addEventListener('click', () => { state.category = id; U.$$('.chip', catRow).forEach((x) => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true'); });
      return b;
    };
    catRow.appendChild(mk('mixed', 'ผสมทุกหมวด'));
    R.categories.forEach((c) => { if (R.quiz.some((q) => q.category === c.id)) catRow.appendChild(mk(c.id, c.name)); });
    out.push(catRow);

    if (state.article) {
      const a = R.article(state.article);
      out.push(U.h('div', { class: 'callout info' }, TLL.icon('target', 18),
        U.h('div', { class: 'co-body' }, U.h('strong', { text: 'โหมดฝึกเฉพาะมาตรา ' + (a ? U.thaiToArabic(a.number) + (a.suffix ? ' ' + a.suffix : '') : state.article) }),
          U.h('div', { class: 'btn-row mt-2' }, U.h('button', { class: 'btn sm ghost', type: 'button', onclick: () => { state.article = ''; TLL.router.go('#/quiz'); } }, TLL.icon('close', 14), document.createTextNode('ยกเลิก'))))));
    }

    const startBtn = U.h('button', { class: 'btn primary lg', type: 'button' }, TLL.icon('play', 18), document.createTextNode('เริ่มชุด ' + SET_SIZE + ' ข้อ'));
    startBtn.addEventListener('click', () => {
      const set = buildSet(state);
      if (!set.length) { TLL.toast('ยังไม่มีโจทย์ตรงเงื่อนไขนี้ในคลัง', 'err'); return; }
      P.quizPlay(set, state);
    });
    out.push(U.h('div', { class: 'btn-row mt-4' }, startBtn));

    /* สถิติย่อ */
    const qs = TLL.store.quizStats();
    out.push(U.h('div', { class: 'stat-grid mt-6' },
      statCard(qs.attempts, 'ชุดที่ทำแล้ว'),
      statCard(qs.asked, 'ข้อที่ตอบ'),
      statCard(qs.pct + '%', 'ความถูกโดยรวม', true),
      statCard(qs.unlockedLevel + '/5', 'ระดับที่ปลดล็อก')));

    TLL.chrome.setMain(out);
  };
  function statCard(v, l, accent) {
    return U.h('div', { class: 'stat-card' + (accent ? ' accent' : '') }, U.h('div', { class: 'sv', text: String(v) }), U.h('div', { class: 'sl', text: l }));
  }

  /* ============================================================
     อัลกอริทึมเลือกชุดโจทย์
     ============================================================ */
  function buildSet(state) {
    const R = TLL.registry, st = TLL.store;
    let pool = R.quiz.filter((q) => q.level === state.level);
    if (state.article) pool = pool.filter((q) => (q.article_ids || []).indexOf(state.article) >= 0);
    if (state.category !== 'mixed') pool = pool.filter((q) => q.category === state.category);
    if (!pool.length) return [];

    const seen = new Set(st.all().quiz.seenQids || []);
    const byCat = st.all().quiz.byCategory || {};

    /** น้ำหนัก: หมวดที่ทำคะแนนต่ำหรือยังไม่เคยทำ ออกบ่อยขึ้น */
    function weight(q) {
      const c = byCat[q.category];
      if (!c || !c.asked) return 2.2;
      const acc = c.correct / c.asked;
      return 1 + (1 - acc) * 2;
    }

    let candidates = pool.filter((q) => !seen.has(q.id));
    if (candidates.length < SET_SIZE) candidates = pool.slice();   // วนครบธนาคารแล้ว → เริ่มวนใหม่

    const picked = [];
    const perArticle = {};
    const perCat = {};
    const maxPerCat = state.category === 'mixed' ? Math.floor(SET_SIZE * 0.4) : SET_SIZE;

    // เรียงตามน้ำหนักสุ่ม (weighted sampling ไม่ใส่คืน)
    const rng = Math.random;
    const scored = candidates.map((q) => ({ q, w: weight(q) * (0.6 + rng() * 0.8) })).sort((a, b) => b.w - a.w);

    for (const { q } of scored) {
      if (picked.length >= SET_SIZE) break;
      const artKey = (q.article_ids || [])[0] || q.id;
      if ((perArticle[artKey] || 0) >= 2) continue;          // มาตราเดียวกันไม่เกิน 2 ข้อ
      if ((perCat[q.category] || 0) >= maxPerCat) continue;  // หมวดเดียวไม่เกิน 40%
      picked.push(q);
      perArticle[artKey] = (perArticle[artKey] || 0) + 1;
      (q.article_ids || []).forEach((a) => { perArticle[a] = Math.max(perArticle[a] || 0, perArticle[artKey]); });
      perCat[q.category] = (perCat[q.category] || 0) + 1;
    }
    // ถ้ายังขาด ให้เติมโดยไม่สนกฎหมวด (แต่ยังกันมาตราซ้ำเกิน 2)
    if (picked.length < Math.min(SET_SIZE, pool.length)) {
      const have = new Set(picked.map((p) => p.id));
      for (const { q } of scored) {
        if (picked.length >= SET_SIZE) break;
        if (have.has(q.id)) continue;
        const artKey = (q.article_ids || [])[0] || q.id;
        if ((perArticle[artKey] || 0) >= 2) continue;
        picked.push(q); have.add(q.id); perArticle[artKey] = (perArticle[artKey] || 0) + 1;
      }
    }
    return U.shuffle(picked);
  }

  /* ============================================================
     เล่น
     ============================================================ */
  P.quizPlay = function (set, meta) {
    const R = TLL.registry, st = TLL.store;
    TLL.chrome.setActive('quiz');
    TLL.chrome.sidebar(null); TLL.chrome.sidePanel(null);

    const items = set.map((q) => prepare(q));
    let idx = 0;
    const answers = [];

    const out = [];
    out.push(C().breadcrumb([{ href: '#/', label: 'หน้าแรก' }, { href: '#/quiz', label: 'Quiz' }, { label: 'กำลังทำ' }]));
    const bar = U.h('div', { class: 'row items-center gap-3 mb-2' });
    const barFill = U.h('div', { class: 'score-bar', style: { flex: '1' } }, U.h('i', { style: { width: '0%' } }));
    const barTxt = U.h('span', { class: 'small muted' });
    bar.appendChild(U.h('span', { class: 'badge brand', text: 'ระดับ ' + (meta.level || items[0].level) }));
    bar.appendChild(barFill); bar.appendChild(barTxt);
    out.push(bar);
    const host = U.h('div');
    out.push(host);
    TLL.chrome.setMain(out);

    function updateBar() {
      barFill.firstChild.style.width = Math.round((idx / items.length) * 100) + '%';
      barTxt.textContent = `ข้อ ${Math.min(idx + 1, items.length)}/${items.length}`;
    }

    function next() {
      idx++;
      updateBar();
      if (idx >= items.length) finish(); else renderQ();
    }

    function renderQ() {
      const it = items[idx];
      U.clear(host);
      const card = U.h('div', { class: 'card pad-lg' });
      card.appendChild(U.h('div', { class: 'row tight mb-3' },
        U.h('span', { class: 'badge neutral', text: 'ข้อ ' + (idx + 1) }),
        U.h('span', { class: 'badge brand', text: 'ระดับ ' + it.level }),
        C().catChip(it.category),
        U.h('span', { class: 'badge neutral', text: TYPE_LABEL[it.type] || it.type })));
      const qEl = U.h('div', { class: 'mb-4', style: { fontSize: '1.05rem', lineHeight: '1.85' } });
      TLL.linkify.into(qEl, it.question);
      card.appendChild(qEl);
      if (it.hint) card.appendChild(U.h('div', { class: 'callout info' }, TLL.icon('info', 17), U.h('div', { class: 'co-body small', text: it.hint })));

      const ctrl = makeControl(it, (result) => {
        // result = { ok, pickedLabel }
        answers.push({ qid: it.id, ok: result.ok, level: it.level, category: it.category });
        // เฉลย
        const fb = U.h('div', { class: 'mt-4' });
        fb.appendChild(U.h('div', { class: 'callout ' + (result.ok ? 'ok' : 'danger') },
          TLL.icon(result.ok ? 'checkCircle' : 'close', 18),
          U.h('div', { class: 'co-body' }, U.h('strong', { text: result.ok ? 'ถูกต้อง' : 'ยังไม่ถูกต้อง' }),
            U.h('div', { class: 'small', text: result.answerText ? 'คำตอบ: ' + result.answerText : '' }))));
        const ex = U.h('div', { class: 'section-block' });
        ex.appendChild(C().sectionTitle('sparkle', 'คำอธิบาย'));
        const d = U.h('div', { class: 'small' }); TLL.linkify.into(d, it.explanation || '');
        ex.appendChild(d);
        fb.appendChild(ex);
        if (it.article_ids && it.article_ids.length) {
          fb.appendChild(U.h('div', { class: 'row tight mb-3' }, ...it.article_ids.map((aid) => {
            const a = R.article(aid);
            return a ? U.h('a', { class: 'chip', href: '#/law/' + a.slug }, document.createTextNode('มาตรา ' + U.thaiToArabic(a.number) + (a.suffix ? ' ' + a.suffix : ''))) : null;
          }).filter(Boolean)));
        }
        fb.appendChild(C().sourcesBlock(it.sources, 'หลักฐานอ้างอิงของข้อนี้'));
        fb.appendChild(U.h('div', { class: 'btn-row mt-4' },
          U.h('button', { class: 'btn primary', type: 'button', onclick: next }, document.createTextNode(idx + 1 >= items.length ? 'ดูสรุปผล' : 'ข้อถัดไป'), TLL.icon('arrowRight', 16))));
        card.appendChild(fb);
        fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
      card.appendChild(ctrl.el);
      host.appendChild(card);
      updateBar();
    }

    function finish() {
      const correct = answers.filter((a) => a.ok).length;
      const total = answers.length;
      const pct = U.pct(correct, total);
      const unlockedBefore = st.all().quiz.unlockedLevel;
      const newUnlocked = st.recordQuizAttempt({
        id: 'att-' + Date.now(), level: meta.level || items[0].level,
        category: meta.category || 'mixed', total, correct, at: new Date().toISOString(),
        items: answers.map((a) => ({ qid: a.qid, ok: a.ok })),
      });
      U.clear(host);
      const card = U.h('div', { class: 'card pad-lg pop' });
      card.appendChild(U.h('div', { class: 'row items-center gap-4 wrap-flex' },
        C().ring(pct, 'คะแนน', 120),
        U.h('div', { class: 'flex-1', style: { minWidth: '240px' } },
          U.h('h2', { text: pct >= PASS * 100 ? 'ผ่านเกณฑ์ 🎉' : 'ยังไม่ผ่านเกณฑ์' }),
          U.h('p', { class: 'muted mb-2', text: `ถูก ${correct} จาก ${total} ข้อ (เกณฑ์ ${Math.round(PASS * 100)}%)` }),
          newUnlocked > unlockedBefore ? U.h('div', { class: 'callout ok' }, TLL.icon('unlock', 17), U.h('div', { class: 'co-body', text: 'ปลดล็อกระดับ ' + newUnlocked + ' แล้ว' })) : null)));

      /* จุดแข็ง/จุดอ่อนรายหมวด */
      const byCat = U.groupBy(answers, (a) => a.category);
      const rows = U.h('div', { class: 'bar-chart mt-4' });
      Object.keys(byCat).forEach((c) => {
        const arr = byCat[c];
        const ok = arr.filter((x) => x.ok).length;
        const cat = R.category(c);
        rows.appendChild(U.h('div', { class: 'bar-row' },
          U.h('div', { class: 'bl' }, U.h('i', { class: 'cdot', style: { background: cat ? cat.color : 'var(--brand)' } }), U.h('span', { class: 'txt', text: cat ? cat.name : c })),
          U.h('div', { class: 'bar-track' }, U.h('i', { style: { width: U.pct(ok, arr.length) + '%', '--bc': cat ? cat.color : 'var(--brand)' } })),
          U.h('div', { class: 'bv', text: ok + '/' + arr.length })));
      });
      card.appendChild(rows);

      const wrong = answers.filter((a) => !a.ok);
      const btns = U.h('div', { class: 'btn-row mt-5' });
      btns.appendChild(U.h('button', { class: 'btn primary', type: 'button', onclick: () => P.quizIndex({}) }, TLL.icon('refresh', 16), document.createTextNode('ทำชุดใหม่')));
      if (wrong.length) btns.appendChild(U.h('button', { class: 'btn', type: 'button', onclick: () => P.quizReviewList(wrong.map((w) => w.qid)) }, TLL.icon('history', 16), document.createTextNode(`ทบทวนข้อที่ผิด (${wrong.length})`)));
      btns.appendChild(U.h('a', { class: 'btn ghost', href: '#/progress' }, document.createTextNode('ดูความคืบหน้า')));
      card.appendChild(btns);
      host.appendChild(card);
      updateBar();
    }

    updateBar();
    renderQ();
  };

  const TYPE_LABEL = { mcq: 'ปรนัย 4 ตัวเลือก', truefalse: 'ถูก/ผิด', match: 'จับคู่', fill: 'เติมคำ', order: 'เรียงลำดับ', analysis: 'วิเคราะห์สถานการณ์' };

  /** เตรียมโจทย์: สลับลำดับตัวเลือกทุกครั้ง */
  function prepare(q) {
    const c = U.deepClone(q);
    if (c.type === 'mcq' || c.type === 'analysis') {
      const correct = c.options[c.answer];
      c.options = U.shuffle(c.options);
      c.answer = c.options.indexOf(correct);
    } else if (c.type === 'truefalse') {
      if (!c.options || c.options.length !== 2) c.options = ['ถูก', 'ผิด'];
      const correct = c.options[c.answer];
      c.options = U.shuffle(c.options);
      c.answer = c.options.indexOf(correct);
    } else if (c.type === 'match') {
      c.leftOrder = U.shuffle(c.pairs.map((p, i) => i));
      c.rightOrder = U.shuffle(c.pairs.map((p, i) => i));
    } else if (c.type === 'order') {
      c.shuffled = U.shuffle(c.items.map((t, i) => ({ t, i })));
      if (c.shuffled.every((x, i) => x.i === i)) c.shuffled.reverse();
    }
    return c;
  }

  /* ---------- ตัวควบคุมแต่ละรูปแบบ ---------- */
  function makeControl(it, onSubmit) {
    if (it.type === 'mcq' || it.type === 'analysis' || it.type === 'truefalse') return mcqControl(it, onSubmit);
    if (it.type === 'match') return matchControl(it, onSubmit);
    if (it.type === 'fill') return fillControl(it, onSubmit);
    if (it.type === 'order') return orderControl(it, onSubmit);
    return mcqControl(it, onSubmit);
  }

  function mcqControl(it, onSubmit) {
    const el = U.h('div');
    let locked = false;
    it.options.forEach((opt, i) => {
      const b = U.h('button', { class: 'q-option', type: 'button', 'aria-pressed': 'false' });
      b.appendChild(U.h('span', { class: 'qo-key', text: String.fromCharCode(65 + i) }));
      const t = U.h('span', { class: 'qo-text' }); TLL.linkify.into(t, opt);
      b.appendChild(t);
      b.addEventListener('click', () => {
        if (locked) return;
        locked = true;
        const ok = i === it.answer;
        U.$$('.q-option', el).forEach((x, xi) => {
          x.disabled = true;
          if (xi === it.answer) x.classList.add('correct');
          else if (xi === i && !ok) x.classList.add('wrong');
        });
        onSubmit({ ok, answerText: it.options[it.answer] });
      });
      el.appendChild(b);
    });
    return { el };
  }

  function matchControl(it, onSubmit) {
    const el = U.h('div');
    const pairs = it.pairs;
    let selLeft = null;
    const mapping = {};   // leftIdx -> rightIdx
    const grid = U.h('div', { class: 'match-grid' });
    const leftCol = U.h('div', { class: 'match-col' }, U.h('h5', { text: 'ซ้าย' }));
    const rightCol = U.h('div', { class: 'match-col' }, U.h('h5', { text: 'ขวา' }));
    const leftBtns = [], rightBtns = [];
    (it.leftOrder || pairs.map((_, i) => i)).forEach((li) => {
      const b = U.h('button', { class: 'match-item', type: 'button', text: pairs[li][0] });
      b.addEventListener('click', () => {
        if (b.classList.contains('paired')) return;
        leftBtns.forEach((x) => x.classList.remove('sel'));
        selLeft = li; b.classList.add('sel');
      });
      leftBtns[li] = b; leftCol.appendChild(b);
    });
    (it.rightOrder || pairs.map((_, i) => i)).forEach((ri) => {
      const b = U.h('button', { class: 'match-item', type: 'button', text: pairs[ri][1] });
      b.addEventListener('click', () => {
        if (selLeft == null || b.classList.contains('paired')) return;
        mapping[selLeft] = ri;
        b.classList.add('paired'); b.setAttribute('data-pair', String(Object.keys(mapping).length) + '.');
        leftBtns[selLeft].classList.add('paired'); leftBtns[selLeft].classList.remove('sel');
        leftBtns[selLeft].setAttribute('data-pair', b.getAttribute('data-pair'));
        selLeft = null;
        if (Object.keys(mapping).length === pairs.length) check();
      });
      rightBtns[ri] = b; rightCol.appendChild(b);
    });
    grid.appendChild(leftCol); grid.appendChild(rightCol);
    el.appendChild(grid);
    function check() {
      let okCount = 0;
      pairs.forEach((p, li) => { if (mapping[li] === li) okCount++; });
      pairs.forEach((p, li) => {
        const good = mapping[li] === li;
        leftBtns[li].style.borderColor = good ? 'var(--ok)' : 'var(--danger)';
        rightBtns[mapping[li]].style.borderColor = good ? 'var(--ok)' : 'var(--danger)';
      });
      onSubmit({ ok: okCount === pairs.length, answerText: `จับคู่ถูก ${okCount}/${pairs.length}` });
    }
    return { el };
  }

  function fillControl(it, onSubmit) {
    const el = U.h('div');
    const inputs = [];
    (it.blanks || []).forEach((b, bi) => {
      const wrap = U.h('div', { class: 'mb-4' });
      const parts = String(b.text).split('___');
      const line = U.h('div', { style: { lineHeight: '2.2' } });
      parts.forEach((p, pi) => {
        line.appendChild(document.createTextNode(p));
        if (pi < parts.length - 1) {
          const inp = U.h('input', { class: 'fill-blank', type: 'text', 'aria-label': 'ช่องว่างที่ ' + (bi + 1), style: { width: '110px' } });
          inputs.push({ inp, b });
          line.appendChild(inp);
        }
      });
      wrap.appendChild(line);
      el.appendChild(wrap);
    });
    const btn = U.h('button', { class: 'btn primary', type: 'button', text: 'ตรวจ' });
    btn.addEventListener('click', () => {
      let okAll = true;
      const shown = [];
      inputs.forEach(({ inp, b }) => {
        const v = U.norm(U.thaiToArabic(inp.value.trim()));
        const ok = (b.answer || []).some((a) => U.norm(U.thaiToArabic(String(a))) === v);
        inp.classList.add(ok ? 'ok' : 'no');
        inp.disabled = true;
        if (!ok) { okAll = false; shown.push(b.answer[0]); }
      });
      btn.disabled = true;
      onSubmit({ ok: okAll, answerText: shown.length ? shown.join(', ') : '' });
    });
    el.appendChild(btn);
    return { el };
  }

  function orderControl(it, onSubmit) {
    const el = U.h('div');
    const arr = (it.shuffled || []).slice();
    const list = U.h('ol', { class: 'order-list' });
    function paint() {
      U.clear(list);
      arr.forEach((item, i) => {
        const li = U.h('li');
        li.appendChild(U.h('span', { class: 'ol-n', text: String(i + 1) }));
        const t = U.h('span', { class: 'ol-t' }); TLL.linkify.into(t, item.t);
        li.appendChild(t);
        const up = U.h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'เลื่อนขึ้น', onclick: () => { if (i > 0) { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; paint(); } } }, TLL.icon('chevDown', 16));
        up.style.transform = 'rotate(180deg)';
        const dn = U.h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'เลื่อนลง', onclick: () => { if (i < arr.length - 1) { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; paint(); } } }, TLL.icon('chevDown', 16));
        li.appendChild(up); li.appendChild(dn);
        list.appendChild(li);
      });
    }
    paint();
    el.appendChild(list);
    const btn = U.h('button', { class: 'btn primary', type: 'button', text: 'ตรวจลำดับ' });
    btn.addEventListener('click', () => {
      let okCount = 0;
      arr.forEach((item, i) => { if (item.i === i) okCount++; });
      U.$$('li', list).forEach((li, i) => { li.style.borderColor = arr[i].i === i ? 'var(--ok)' : 'var(--danger)'; });
      btn.disabled = true;
      onSubmit({ ok: okCount === arr.length, answerText: `เรียงถูก ${okCount}/${arr.length} — ลำดับที่ถูก: ${it.items.join(' → ')}` });
    });
    el.appendChild(btn);
    return { el };
  }

  /* ============================================================
     ทบทวนข้อที่ผิด / ดูข้อเดียว
     ============================================================ */
  P.quizReviewList = function (qids) {
    const R = TLL.registry;
    const set = qids.map((id) => R.quizItem(id)).filter(Boolean);
    if (!set.length) { TLL.toast('ไม่มีข้อที่จะทบทวน', 'err'); return; }
    P.quizPlay(set.map(prepare).map((x) => x), { level: set[0].level, category: 'review' });
  };

  P.quizReviewOne = function (qid) {
    const R = TLL.registry;
    const q = R.quizItem(qid);
    if (!q) { P.quizIndex({}); return; }
    TLL.chrome.setActive('quiz');
    TLL.chrome.sidebar(null); TLL.chrome.sidePanel(null);
    const out = [];
    out.push(C().breadcrumb([{ href: '#/', label: 'หน้าแรก' }, { href: '#/quiz', label: 'Quiz' }, { label: 'ทบทวนข้อ ' + qid }]));
    const card = U.h('div', { class: 'card pad-lg' });
    card.appendChild(U.h('div', { class: 'row tight mb-3' },
      U.h('span', { class: 'badge brand', text: 'ระดับ ' + q.level }), C().catChip(q.category),
      U.h('span', { class: 'badge neutral', text: TYPE_LABEL[q.type] || q.type })));
    const qEl = U.h('div', { class: 'mb-4', style: { fontSize: '1.05rem', lineHeight: '1.85' } });
    TLL.linkify.into(qEl, q.question);
    card.appendChild(qEl);
    if (q.options) {
      const ol = U.h('ol', { class: 'small' });
      q.options.forEach((o, i) => {
        const li = U.h('li', { style: i === q.answer ? { color: 'var(--ok)', fontWeight: 700 } : {} });
        li.appendChild(document.createTextNode(o + (i === q.answer ? '  ✓' : '')));
        ol.appendChild(li);
      });
      card.appendChild(ol);
    }
    if (q.pairs) {
      const ul = U.h('ul', { class: 'small' });
      q.pairs.forEach((p) => ul.appendChild(U.h('li', { text: p[0] + '  ↔  ' + p[1] })));
      card.appendChild(ul);
    }
    if (q.items) card.appendChild(U.h('p', { class: 'small', text: 'ลำดับที่ถูก: ' + q.items.join(' → ') }));
    if (q.blanks) q.blanks.forEach((b) => card.appendChild(U.h('p', { class: 'small', text: 'คำตอบ: ' + b.answer.join(' / ') })));
    const ex = U.h('div', { class: 'section-block mt-4' });
    ex.appendChild(C().sectionTitle('sparkle', 'คำอธิบาย'));
    const d = U.h('div', { class: 'small' }); TLL.linkify.into(d, q.explanation || '');
    ex.appendChild(d);
    card.appendChild(ex);
    card.appendChild(C().sourcesBlock(q.sources));
    out.push(card);
    out.push(U.h('div', { class: 'btn-row mt-4' }, U.h('a', { class: 'btn', href: '#/quiz' }, TLL.icon('arrowLeft', 15), document.createTextNode('กลับหน้า Quiz'))));
    TLL.chrome.setMain(out);
  };
})();
