/* Thai Law Lab — pages/simulator.js
   รายการเหตุการณ์ + เคสประจำวัน + สุ่มใหม่ + player แบบตรวจเทียบเฉลยรายหัวข้อ */
(function () {
  'use strict';
  const TLL = (window.TLL = window.TLL || {});
  const U = TLL.util;
  const P = (TLL.pages = TLL.pages || {});
  const C = () => TLL.ui;

  /* ---------- ความคล้ายของข้อความ (สำหรับตรวจคำตอบ) ---------- */
  function kwSet(text) {
    return U.norm(text).split(/[^ก-๛a-z0-9]+/).filter((t) => t.length >= 4);
  }
  /** คะแนน 0-1: สัดส่วนคำสำคัญของ expected ที่พบใน user text */
  function overlap(expectedText, userText) {
    const ek = kwSet(expectedText);
    if (!ek.length) return 1;
    const un = U.norm(userText);
    let hit = 0;
    ek.forEach((k) => { if (un.indexOf(k) >= 0) hit++; });
    return hit / ek.length;
  }

  /* ============================================================
     รายการเหตุการณ์
     ============================================================ */
  P.simIndex = function (params) {
    const R = TLL.registry, st = TLL.store;
    TLL.chrome.setActive('sim');
    TLL.chrome.sidebar(null); TLL.chrome.sidePanel(null);

    const state = { cat: params.cat || '', diff: params.diff || '', article: params.article || '', done: '' };

    const out = [];
    out.push(C().breadcrumb([{ href: '#/', label: 'หน้าแรก' }, { label: 'Simulator' }]));
    out.push(U.h('h1', { text: 'Simulator เหตุการณ์จำลอง' }));
    out.push(U.h('p', { class: 'muted', text: 'อ่านเรื่อง ดูฉากจำลอง สรุปเคสด้วยตัวเอง แล้วตรวจเทียบเฉลยพร้อมหลักฐานอ้างอิง' }));

    /* เคสประจำวัน + สุ่ม */
    const daily = getDaily();
    const heroRow = U.h('div', { class: 'row gap-3 mb-5 wrap-flex' });
    const dCard = U.h('div', { class: 'card flex-1', style: { minWidth: '260px', borderLeft: '4px solid var(--accent)' } });
    dCard.appendChild(U.h('div', { class: 'row items-center gap-2 mb-2' }, TLL.icon('sparkle', 18), U.h('strong', { text: 'เคสประจำวัน' }), U.h('span', { class: 'tiny muted', text: U.thaiDate(daily.date) })));
    dCard.appendChild(U.h('h3', { class: 'mb-2', text: daily.scenario.title }));
    dCard.appendChild(U.h('p', { class: 'small muted mb-3', text: U.excerpt(daily.scenario.story, 130) }));
    dCard.appendChild(U.h('a', { class: 'btn primary sm', href: '#/sim/' + daily.scenario.id }, TLL.icon('play', 15), document.createTextNode('เริ่มเคสวันนี้')));
    heroRow.appendChild(dCard);

    const rndCard = U.h('div', { class: 'card flex-1', style: { minWidth: '260px' } });
    rndCard.appendChild(U.h('div', { class: 'row items-center gap-2 mb-2' }, TLL.icon('refresh', 18), U.h('strong', { text: 'สุ่มเหตุการณ์ใหม่' })));
    rndCard.appendChild(U.h('p', { class: 'small muted mb-3', text: 'ระบบจะเลี่ยงเรื่องที่ผ่านแล้วจนกว่าจะครบทุกเรื่อง' }));
    rndCard.appendChild(U.h('button', { class: 'btn sm', type: 'button', onclick: () => { const s = pickRandom(); if (s) TLL.router.go('#/sim/' + s.id); else TLL.toast('ยังไม่มีเหตุการณ์ในฐาน', 'err'); } }, TLL.icon('refresh', 15), document.createTextNode('สุ่มเลย')));
    heroRow.appendChild(rndCard);
    out.push(heroRow);

    /* ตัวกรอง */
    const fRow = U.h('div', { class: 'row tight mb-4 wrap-flex' });
    const catSel = U.h('select', { 'aria-label': 'กรองตามหมวด' });
    catSel.appendChild(U.h('option', { value: '', text: 'ทุกหมวด' }));
    // แสดงเฉพาะหมวดที่มีเหตุการณ์จำลองจริง — ไม่งั้นหมวดที่ไม่มีเนื้อหาเลย
    // (เช่น หมวดหลักทั่วไปของกฎหมายอาญาซึ่งมีแต่ตัวบท) จะกลายเป็นตัวกรองว่างที่ทำให้ผู้ใช้สับสน
    // ใช้เกณฑ์เดียวกับหน้า Quiz ซึ่งกรองหมวดที่ไม่มีโจทย์ออกไป
    R.categories.forEach((c) => {
      if (!R.scenarios.some((s) => s.category === c.id)) return;
      catSel.appendChild(U.h('option', { value: c.id, text: c.name, selected: state.cat === c.id }));
    });
    catSel.addEventListener('change', () => { state.cat = catSel.value; paint(); });
    fRow.appendChild(catSel);
    const diffSel = U.h('select', { 'aria-label': 'กรองตามความยาก' });
    [['', 'ทุกความยาก'], ['easy', 'ง่าย'], ['medium', 'กลาง'], ['hard', 'ยาก']].forEach(([v, l]) => diffSel.appendChild(U.h('option', { value: v, text: l, selected: state.diff === v })));
    diffSel.addEventListener('change', () => { state.diff = diffSel.value; paint(); });
    fRow.appendChild(diffSel);
    const doneSel = U.h('select', { 'aria-label': 'กรองตามสถานะ' });
    [['', 'ทั้งหมด'], ['todo', 'ยังไม่ผ่าน'], ['done', 'ผ่านแล้ว']].forEach(([v, l]) => doneSel.appendChild(U.h('option', { value: v, text: l })));
    doneSel.addEventListener('change', () => { state.done = doneSel.value; paint(); });
    fRow.appendChild(doneSel);
    if (state.article) {
      const a = R.article(state.article);
      fRow.appendChild(U.h('span', { class: 'badge accent', text: 'กรองตามมาตรา ' + (a ? U.thaiToArabic(a.number) + (a.suffix ? ' ' + a.suffix : '') : state.article) }));
      fRow.appendChild(U.h('button', { class: 'btn sm ghost', type: 'button', onclick: () => { state.article = ''; TLL.router.go('#/sim'); } }, TLL.icon('close', 14), document.createTextNode('ล้าง')));
    }
    out.push(fRow);

    const grid = U.h('div', { class: 'grid cols-3' });
    out.push(U.h('div', { class: 'small muted mb-2', id: 'sim-count' }));
    out.push(grid);

    function filtered() {
      let list = R.scenarios.slice();
      if (state.cat) list = list.filter((s) => s.category === state.cat);
      if (state.diff) list = list.filter((s) => s.difficulty === state.diff);
      if (state.article) list = list.filter((s) => (s.expected.articles || []).indexOf(state.article) >= 0);
      if (state.done === 'done') list = list.filter((s) => st.scenarioDone(s.id));
      if (state.done === 'todo') list = list.filter((s) => !st.scenarioDone(s.id));
      return list;
    }
    function paint() {
      const list = filtered();
      const cnt = document.getElementById('sim-count');
      if (cnt) cnt.textContent = `${list.length} เหตุการณ์ · ผ่านแล้ว ${st.scenarioCount()}/${R.scenarios.length}`;
      U.clear(grid);
      if (!list.length) { grid.appendChild(C().emptyState('play', 'ไม่มีเหตุการณ์ตรงเงื่อนไข', 'ลองเปลี่ยนตัวกรอง')); return; }
      list.forEach((s) => grid.appendChild(scenarioCard(s)));
    }
    paint();
    TLL.chrome.setMain(out);
  };

  function scenarioCard(s) {
    const R = TLL.registry, st = TLL.store;
    const cat = R.category(s.category);
    const card = U.h('button', {
      class: 'scenario-card' + (st.scenarioDone(s.id) ? ' done' : ''), type: 'button',
      style: { '--cat-color': cat ? cat.color : 'var(--brand)' },
      onclick: () => TLL.router.go('#/sim/' + s.id),
    });
    card.appendChild(U.h('div', { class: 'sc-thumb', html: TLL.svg.renderThumb(s.scenes && s.scenes[0] ? s.scenes[0] : { scene: 'street' }) }));
    const meta = U.h('div', { class: 'row tight' });
    meta.appendChild(C().diffPill(s.difficulty));
    meta.appendChild(U.h('span', { class: 'badge neutral', text: cat ? cat.name : s.category }));
    meta.appendChild(U.h('span', { class: 'tiny muted', text: (s.scenes || []).length + ' ฉาก' }));
    card.appendChild(meta);
    card.appendChild(U.h('h3', { text: s.title }));
    card.appendChild(U.h('p', { class: 'small muted mb-0', text: U.excerpt(s.story, 110) }));
    return card;
  }

  function getDaily() {
    const R = TLL.registry;
    const d = TLL.store.dailySeed();
    const list = R.scenarios.length ? R.scenarios : [];
    const rng = U.rng(d.seed);
    return { date: d.date, scenario: list[Math.floor(rng() * list.length)] || null };
  }
  function pickRandom() {
    const R = TLL.registry, st = TLL.store;
    const todo = R.scenarios.filter((s) => !st.scenarioDone(s.id));
    const pool = todo.length ? todo : R.scenarios;
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  }

  /* ============================================================
     player
     ============================================================ */
  P.simPlay = function (id) {
    const R = TLL.registry, st = TLL.store;
    const s = R.scenario(id);
    if (!s) { P.simIndex({}); TLL.toast('ไม่พบเหตุการณ์นี้', 'err'); return; }
    TLL.chrome.setActive('sim');
    TLL.chrome.sidebar(null); TLL.chrome.sidePanel(null);
    const cat = R.category(s.category);

    const out = [];
    out.push(C().breadcrumb([
      { href: '#/', label: 'หน้าแรก' }, { href: '#/sim', label: 'Simulator' },
      { label: s.title },
    ]));
    out.push(U.h('div', { class: 'row items-center gap-3 wrap-flex mb-2' },
      U.h('h1', { class: 'mb-0', text: s.title }),
      C().diffPill(s.difficulty),
      U.h('span', { class: 'badge neutral', text: cat ? cat.name : s.category })));
    out.push(U.h('p', { class: 'muted', text: s.story }));

    /* --- ฉาก --- */
    const scenes = s.scenes || [];
    let cur = 0;
    const stage = U.h('div', { class: 'scene-stage' });
    const svgHost = U.h('div');
    const cap = U.h('div', { class: 'scene-caption' });
    stage.appendChild(svgHost); stage.appendChild(cap);
    out.push(stage);

    const nav = U.h('div', { class: 'scene-nav' });
    const prevB = U.h('button', { class: 'btn sm', type: 'button' }, TLL.icon('chevLeft', 15), document.createTextNode('ย้อนกลับ'));
    const dots = U.h('div', { class: 'scene-dots', role: 'tablist', 'aria-label': 'ฉาก' });
    const nextB = U.h('button', { class: 'btn sm primary', type: 'button' }, document.createTextNode('ถัดไป'), TLL.icon('chevRight', 15));
    nav.appendChild(prevB); nav.appendChild(dots); nav.appendChild(nextB);
    out.push(nav);

    function paintScene() {
      const sc = scenes[cur];
      svgHost.innerHTML = TLL.svg.renderScene(sc, { showLabels: true });
      cap.textContent = (cur + 1) + '/' + scenes.length + ' — ' + (sc.caption || '');
      U.clear(dots);
      scenes.forEach((_, i) => {
        dots.appendChild(U.h('button', {
          type: 'button', class: i === cur ? 'on' : '', 'aria-label': 'ฉาก ' + (i + 1),
          onclick: () => { cur = i; paintScene(); },
        }));
      });
      prevB.disabled = cur === 0;
      nextB.disabled = cur === scenes.length - 1;
    }
    prevB.addEventListener('click', () => { if (cur > 0) { cur--; paintScene(); } });
    nextB.addEventListener('click', () => { if (cur < scenes.length - 1) { cur++; paintScene(); } });
    paintScene();

    /* --- ฟอร์มสรุปเคส --- */
    out.push(U.h('h2', { class: 'mt-6', text: 'สรุปเคสด้วยตัวคุณเอง' }));
    out.push(U.h('p', { class: 'small muted', text: 'เขียนก่อนดูเฉลย — ระบบจะให้คะแนนรายหัวข้อและไฮไลต์ส่วนที่ตรง/ขาด' }));

    const fFacts = U.h('textarea', { placeholder: 'ข้อเท็จจริงสำคัญ (เขียนเป็นข้อ ๆ คั่นด้วยขึ้นบรรทัดใหม่)', rows: 4 });
    const fIssues = U.h('textarea', { placeholder: 'ประเด็นปัญหาที่ต้องวินิจฉัย', rows: 3 });
    const fConcl = U.h('textarea', { placeholder: 'ข้อสรุป: ผิด/ไม่ผิด, ใครรับผิด, โทษหรือผลทางแพ่ง', rows: 4 });
    out.push(U.h('label', { class: 'field' }, U.h('span', { class: 'lbl', text: '1) ข้อเท็จจริง' }), fFacts));
    out.push(U.h('label', { class: 'field' }, U.h('span', { class: 'lbl', text: '2) ประเด็นปัญหา' }), fIssues));

    /* ตัวเลือกมาตรา */
    out.push(U.h('label', { class: 'field' }, U.h('span', { class: 'lbl', text: '3) มาตราที่ใช้' }), U.h('span', { class: 'hint', text: 'พิมพ์เลขมาตราแล้วเลือกจากรายการ' })));
    const picked = new Set();
    const pickBox = U.h('div', { class: 'row tight mb-2', id: 'picked-chips' });
    const pickInput = U.h('input', { type: 'text', placeholder: 'เช่น 341 หรือ 420', autocomplete: 'off' });
    const pickRes = U.h('div', { class: 'card flat', style: { display: 'none', maxHeight: '220px', overflowY: 'auto' } });
    pickInput.addEventListener('input', U.debounce(() => {
      const q = pickInput.value.trim();
      U.clear(pickRes);
      if (!q) { pickRes.style.display = 'none'; return; }
      const res = TLL.search.query(q, { types: ['article'], limit: 8 });
      if (!res.length) { pickRes.style.display = 'none'; return; }
      res.forEach((r) => pickRes.appendChild(U.h('button', {
        class: 'art-row', type: 'button', style: { marginBottom: '4px' },
        onclick: () => { addPick(r.id); pickInput.value = ''; pickRes.style.display = 'none'; },
      }, U.h('span', { class: 'ar-no', text: U.thaiToArabic(r.num) + '' }), U.h('div', { class: 'ar-body' }, U.h('div', { class: 'ar-title', text: r.title })))));
      pickRes.style.display = 'block';
    }, 150));
    function addPick(aid) {
      if (picked.has(aid)) return;
      picked.add(aid);
      paintPicks();
    }
    function paintPicks() {
      U.clear(pickBox);
      picked.forEach((aid) => {
        const a = R.article(aid);
        pickBox.appendChild(U.h('span', { class: 'chip active' },
          document.createTextNode(a ? (U.thaiToArabic(a.number) + (a.suffix ? ' ' + a.suffix : '') + ' ' + a.heading) : aid),
          U.h('button', { class: 'icon-btn', type: 'button', style: { width: '18px', height: '18px' }, 'aria-label': 'เอาออก', onclick: (e) => { e.stopPropagation(); picked.delete(aid); paintPicks(); } }, TLL.icon('close', 12))));
      });
      if (!picked.size) pickBox.appendChild(U.h('span', { class: 'tiny muted', text: 'ยังไม่ได้เลือกมาตรา' }));
    }
    paintPicks();
    out.push(pickInput); out.push(pickRes); out.push(pickBox);
    out.push(U.h('label', { class: 'field mt-4' }, U.h('span', { class: 'lbl', text: '4) ข้อสรุป' }), fConcl));

    const checkBtn = U.h('button', { class: 'btn primary lg', type: 'button' }, TLL.icon('check', 18), document.createTextNode('ตรวจคำตอบ'));
    out.push(U.h('div', { class: 'btn-row mt-4' }, checkBtn,
      U.h('button', { class: 'btn', type: 'button', onclick: () => TLL.router.go('#/sim') }, document.createTextNode('กลับรายการ'))));

    const resultHost = U.h('div', { class: 'mt-6' });
    out.push(resultHost);

    checkBtn.addEventListener('click', () => {
      const userFacts = splitLines(fFacts.value);
      const userIssues = splitLines(fIssues.value);
      const userConcl = fConcl.value.trim();
      const exp = s.expected || {};
      const sc = s.scoring || { facts: 25, issues: 25, articles: 30, conclusion: 20 };

      const factRes = matchList(exp.facts || [], userFacts);
      const issueRes = matchList(exp.issues || [], userIssues);
      const artRes = matchArticles(exp.articles || [], [...picked]);
      const conclScore = U.clamp(overlap(exp.conclusion || '', userConcl) * 100, 0, 100);

      const score = {
        facts: Math.round(factRes.ratio * sc.facts),
        issues: Math.round(issueRes.ratio * sc.issues),
        articles: Math.round(artRes.f1 * sc.articles),
        conclusion: Math.round((conclScore / 100) * sc.conclusion),
      };
      const total = score.facts + score.issues + score.articles + score.conclusion;

      st.recordScenario(s.id, { done: true, score, total, at: new Date().toISOString() });

      U.clear(resultHost);
      resultHost.appendChild(U.h('div', { class: 'card pad-lg pop' },
        U.h('div', { class: 'row items-center gap-4 wrap-flex mb-4' },
          C().ring(total, 'คะแนนรวม', 108),
          U.h('div', { class: 'flex-1', style: { minWidth: '220px' } },
            C().scoreRow('ข้อเท็จจริง', score.facts, sc.facts),
            C().scoreRow('ประเด็นปัญหา', score.issues, sc.issues),
            C().scoreRow('มาตราที่ใช้', score.articles, sc.articles),
            C().scoreRow('ข้อสรุป', score.conclusion, sc.conclusion)))));

      resultHost.appendChild(compareBlock('ข้อเท็จจริง', factRes, userFacts));
      resultHost.appendChild(compareBlock('ประเด็นปัญหา', issueRes, userIssues));
      resultHost.appendChild(articleCompare(artRes));

      /* เฉลยข้อสรุป */
      const cw = U.h('div', { class: 'answer-compare' });
      cw.appendChild(U.h('div', { class: 'ac-head' }, TLL.icon('gavel', 16), document.createTextNode('ข้อสรุป')));
      const cb = U.h('div', { class: 'ac-body' });
      const uc = U.h('div', { class: 'ac-col user' });
      uc.appendChild(U.h('h5', { text: 'ของคุณ' }));
      uc.appendChild(U.h('div', { class: 'small', text: userConcl || '(ว่าง)' }));
      const ec = U.h('div', { class: 'ac-col' });
      ec.appendChild(U.h('h5', { text: 'เฉลย' }));
      const ed = U.h('div', { class: 'small' }); TLL.linkify.into(ed, exp.conclusion || '');
      ec.appendChild(ed);
      cb.appendChild(uc); cb.appendChild(ec);
      cw.appendChild(cb);
      resultHost.appendChild(cw);

      /* คำอธิบายทีละขั้น */
      if (s.explanation_steps && s.explanation_steps.length) {
        const w = U.h('div', { class: 'section-block mt-5' });
        w.appendChild(C().sectionTitle('list', 'คำอธิบายละเอียด: ข้อเท็จจริง → ตัวบท → องค์ประกอบ → ผลทางกฎหมาย'));
        s.explanation_steps.forEach((st2, i) => {
          const card = U.h('div', { class: 'card flat mb-3', style: { background: 'var(--surface-2)' } });
          card.appendChild(U.h('div', { class: 'row items-center gap-2 mb-2' },
            U.h('span', { class: 'badge brand', text: String(i + 1) }),
            U.h('strong', { class: 'small', text: st2.step || '' })));
          const d = U.h('div', { class: 'small' }); TLL.linkify.into(d, st2.text || '');
          card.appendChild(d);
          w.appendChild(card);
        });
        resultHost.appendChild(w);
      }

      /* what-if */
      if (s.what_if && s.what_if.length) {
        const w = U.h('div', { class: 'section-block' });
        w.appendChild(C().sectionTitle('sparkle', 'What-if: เปลี่ยนข้อเท็จจริงแล้วผลเปลี่ยนอย่างไร'));
        s.what_if.forEach((wi) => {
          const card = U.h('div', { class: 'card flat mb-3' });
          card.appendChild(U.h('div', { class: 'small strong mb-2' }, TLL.icon('refresh', 14), document.createTextNode(' ' + wi.change)));
          const d = U.h('div', { class: 'small' }); TLL.linkify.into(d, wi.result || '');
          card.appendChild(d);
          if (wi.articles && wi.articles.length) {
            card.appendChild(U.h('div', { class: 'row tight mt-2' }, ...wi.articles.map((aid) => {
              const a = R.article(aid);
              return a ? U.h('a', { class: 'chip', href: '#/law/' + a.slug }, document.createTextNode('มาตรา ' + U.thaiToArabic(a.number) + (a.suffix ? ' ' + a.suffix : ''))) : null;
            }).filter(Boolean)));
          }
          w.appendChild(card);
        });
        resultHost.appendChild(w);
      }

      resultHost.appendChild(C().sourcesBlock(s.sources));
      resultHost.appendChild(U.h('div', { class: 'btn-row mt-4' },
        U.h('button', { class: 'btn', type: 'button', onclick: () => { const nx = pickRandom(); if (nx) TLL.router.go('#/sim/' + nx.id); } }, TLL.icon('refresh', 15), document.createTextNode('เหตุการณ์ถัดไป')),
        U.h('a', { class: 'btn ghost', href: '#/sim' }, document.createTextNode('กลับรายการ'))));

      resultHost.scrollIntoView({ behavior: 'smooth', block: 'start' });
      TLL.toast('ตรวจแล้ว ได้ ' + total + '/100 คะแนน', total >= 70 ? 'ok' : 'info');
    });

    TLL.chrome.setMain(out);
  };

  function splitLines(t) { return String(t || '').split(/\n+/).map((s) => s.trim()).filter(Boolean); }

  function matchList(expected, userLines) {
    const joined = userLines.join(' ');
    const rows = expected.map((e) => ({ text: e, score: overlap(e, joined) }));
    const matched = rows.filter((r) => r.score >= 0.5).length;
    const extra = userLines.filter((u) => !expected.some((e) => overlap(e, u) >= 0.5));
    return { rows, extra, matched, total: expected.length, ratio: expected.length ? matched / expected.length : (userLines.length ? 0.5 : 0) };
  }
  function matchArticles(expected, picked) {
    const exp = new Set(expected);
    const pk = new Set(picked);
    let tp = 0; expected.forEach((a) => { if (pk.has(a)) tp++; });
    const fp = picked.filter((a) => !exp.has(a)).length;
    const fn = expected.length - tp;
    const prec = picked.length ? tp / picked.length : 0;
    const rec = expected.length ? tp / expected.length : 0;
    const f1 = (prec + rec) ? (2 * prec * rec) / (prec + rec) : 0;
    return { expected, picked, tp, fp, fn, f1 };
  }

  function compareBlock(title, res, userLines) {
    const w = U.h('div', { class: 'answer-compare' });
    w.appendChild(U.h('div', { class: 'ac-head' }, TLL.icon('list', 16),
      document.createTextNode(title + ' '), U.h('span', { class: 'tiny muted', text: `ตรง ${res.matched}/${res.total}` })));
    const body = U.h('div', { class: 'ac-body' });
    const uc = U.h('div', { class: 'ac-col user' });
    uc.appendChild(U.h('h5', { text: 'ของคุณ' }));
    if (!userLines.length) uc.appendChild(U.h('span', { class: 'mark-miss', text: '(ไม่ได้เขียน)' }));
    userLines.forEach((u) => {
      const best = Math.max(0, ...res.rows.map((r) => r.score ? overlap(u, r.text) : 0), 0);
      uc.appendChild(U.h('span', { class: best >= 0.5 ? 'mark-hit' : 'mark-part', text: u }));
    });
    if (res.extra.length) res.extra.forEach((x) => uc.appendChild(U.h('span', { class: 'mark-part', title: 'ไม่ตรงกับเฉลย แต่อาจเป็นมุมมองที่ถูกต้องได้', text: x + '  (เพิ่มเติมนอกเฉลย)' })));
    const ec = U.h('div', { class: 'ac-col' });
    ec.appendChild(U.h('h5', { text: 'เฉลย' }));
    res.rows.forEach((r) => ec.appendChild(U.h('span', { class: r.score >= 0.5 ? 'mark-hit' : 'mark-miss', text: r.text + (r.score >= 0.5 ? '' : '  (คุณยังไม่ครอบคลุุม)') })));
    body.appendChild(uc); body.appendChild(ec);
    w.appendChild(body);
    return w;
  }

  function articleCompare(res) {
    const R = TLL.registry;
    const w = U.h('div', { class: 'answer-compare' });
    w.appendChild(U.h('div', { class: 'ac-head' }, TLL.icon('book', 16), document.createTextNode('มาตราที่ใช้')));
    const body = U.h('div', { class: 'ac-body' });
    const uc = U.h('div', { class: 'ac-col user' });
    uc.appendChild(U.h('h5', { text: 'คุณเลือก' }));
    if (!res.picked.length) uc.appendChild(U.h('span', { class: 'mark-miss', text: '(ไม่ได้เลือก)' }));
    res.picked.forEach((a) => {
      const ok = res.expected.indexOf(a) >= 0;
      const art = R.article(a);
      uc.appendChild(U.h('span', { class: ok ? 'mark-hit' : 'mark-miss', text: (art ? 'มาตรา ' + U.thaiToArabic(art.number) + (art.suffix ? ' ' + art.suffix : '') + ' ' + art.heading : a) + (ok ? '' : '  (ไม่เกี่ยวข้องตามเฉลย)') }));
    });
    const ec = U.h('div', { class: 'ac-col' });
    ec.appendChild(U.h('h5', { text: 'เฉลย' }));
    res.expected.forEach((a) => {
      const got = res.picked.indexOf(a) >= 0;
      const art = R.article(a);
      const el = U.h('span', { class: got ? 'mark-hit' : 'mark-miss' });
      el.appendChild(document.createTextNode(art ? 'มาตรา ' + U.thaiToArabic(art.number) + (art.suffix ? ' ' + art.suffix : '') + ' ' + art.heading : a));
      if (art) el.appendChild(U.h('a', { href: '#/law/' + art.slug, style: { marginLeft: '6px' }, text: 'เปิด' }));
      ec.appendChild(el);
    });
    body.appendChild(uc); body.appendChild(ec);
    w.appendChild(body);
    return w;
  }
})();
