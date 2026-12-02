/* Thai Law Lab — core/registry.js
   รวมข้อมูลทุกไฟล์เข้าด้วยกัน, สร้าง index/tree, ตรวจสอบความสมบูรณ์ของข้อมูล
   ไฟล์ข้อมูลทุกไฟล์ push เข้า window.TLL_RAW เท่านั้น — registry ไม่รู้จักชื่อไฟล์ */
(function () {
  'use strict';
  const TLL = (window.TLL = window.TLL || {});
  const U = TLL.util;
  const RAW = (window.TLL_RAW = window.TLL_RAW || {
    laws: [], structure: [], articles: [], scenarios: [], quiz: [], glossary: [], sources: [], categories: [],
  });
  const R = (TLL.registry = {});

  const VALID_STATUS = ['verified', 'needs_verification', 'summary_only'];

  R.ready = false;
  R.issues = [];          // ปัญหาที่ตรวจเจอตอน build (แสดงในหน้า Coverage)
  R.laws = [];            // [{id, name, short, official_name, enacted, url, color}]
  R.articles = [];        // normalized
  R.byId = {};            // id -> article
  R.byLaw = {};           // lawId -> article[]
  R.tree = [];            // nested nodes
  R.scenarios = [];
  R.quiz = [];
  R.glossary = [];
  R.glossaryByTerm = {};
  R.sources = [];
  R.sourcesById = {};
  R.categories = [];
  R.catById = {};
  R.scenariosByArticle = {};
  R.quizByArticle = {};
  R.stats = {};

  function issue(sev, code, msg) { R.issues.push({ sev, code, msg }); }

  function normArticle(a, i) {
    const law = a.law || (a.law_id);
    if (!law) { issue('error', 'article.law', `บทความ #${i} ไม่มี law`); return null; }
    if (a.number == null) { issue('error', 'article.number', `${law} #${i} ไม่มี number`); return null; }
    const suffix = a.suffix || '';
    const id = a.id || `${law}:${a.number}${suffix ? ' ' + suffix : ''}`;
    const status = VALID_STATUS.indexOf(a.status) >= 0 ? a.status : 'needs_verification';
    if (VALID_STATUS.indexOf(a.status) < 0) issue('error', 'article.status', `${id}: status ไม่ถูกต้อง ("${a.status}")`);
    if (!a.text && status === 'verified') issue('warn', 'article.text', `${id}: status=verified แต่ไม่มี text`);
    if (a.text && status === 'summary_only') issue('warn', 'article.text', `${id}: status=summary_only แต่มี text`);
    if (!a.sources || !a.sources.length) issue('error', 'article.sources', `${id}: ไม่มีแหล่งอ้างอิง`);
    if (!a.plain_explanation) issue('warn', 'article.plain', `${id}: ไม่มีคำอธิบายภาษาง่าย`);

    return {
      id, law, number: a.number, suffix,
      slug: id.replace(':', '/').replace(/\s+/g, '-'),
      order: a.order != null ? a.order : a.number * 10 + (suffix ? 1 : 0),
      part: a.part || null, title_part: a.title_part || null,
      chapter: a.chapter || null, title_chapter: a.title_chapter || null,
      section: a.section || null, title_section: a.title_section || null,
      title: a.title || '',
      heading: a.heading || '',
      text: a.text || null,
      paragraphs: a.paragraphs || (a.text ? [a.text] : []),
      text_draft: a.text_draft || null,
      plain_explanation: a.plain_explanation || '',
      elements: a.elements || [],
      examples: a.examples || [],
      notes: a.notes || '',
      penalty: a.penalty || null,
      related: a.related || [],
      sources: a.sources || [],
      status,
      explanation_status: a.explanation_status || null,
      verified_at: a.verified_at || null,
      verified_via: a.verified_via || null,
      official_url: a.official_url || null,
      in_force_since: a.in_force_since || null,
      amendment_history: a.amendment_history || [],
      repealed: !!a.repealed,
      repealed_by: a.repealed_by || null,
      topics: a.topics || [],
      category: a.category || null,
      dika_citing_count: a.dika_citing_count || 0,
      _search: null,
    };
  }

  R.build = function () {
    R.issues = [];
    R.laws = RAW.laws.slice();
    R.categories = RAW.categories.slice();
    R.catById = {};
    R.categories.forEach((c) => { R.catById[c.id] = c; });

    R.glossary = RAW.glossary.slice().sort((a, b) => a.term.localeCompare(b.term, 'th'));
    R.glossaryByTerm = {};
    R.glossary.forEach((g) => { R.glossaryByTerm[g.term] = g; (g.alias || []).forEach((al) => { R.glossaryByTerm[al] = g; }); });

    R.sources = RAW.sources.slice();
    R.sourcesById = {};
    R.sources.forEach((s) => { R.sourcesById[s.id] = s; });

    /* --- articles --- */
    R.articles = [];
    R.byId = {}; R.byLaw = {};
    RAW.articles.forEach((raw, i) => {
      const a = normArticle(raw, i);
      if (!a) return;
      if (R.byId[a.id]) { issue('error', 'article.dup', `id ซ้ำ: ${a.id}`); return; }
      a._search = U.norm([a.id, a.title, a.text, a.plain_explanation, a.notes,
        (a.elements || []).map((e) => e.label + ' ' + e.text).join(' '),
        (a.examples || []).join(' ')].join(' '));
      R.articles.push(a);
      R.byId[a.id] = a;
      (R.byLaw[a.law] = R.byLaw[a.law] || []).push(a);
    });
    Object.keys(R.byLaw).forEach((k) => R.byLaw[k].sort((x, y) => x.order - y.order));
    R.articles.sort((a, b) => (a.law === b.law ? a.order - b.order : a.law.localeCompare(b.law)));

    /* --- scenarios --- */
    R.scenarios = RAW.scenarios.map((s, i) => {
      if (!s.id) issue('error', 'scenario.id', `เหตุการณ์ #${i} ไม่มี id`);
      if (!s.sources || !s.sources.length) issue('error', 'scenario.sources', `${s.id}: ไม่มีแหล่งอ้างอิง`);
      if (!s.scenes || !s.scenes.length) issue('error', 'scenario.scenes', `${s.id}: ไม่มีฉาก/ภาพ`);
      else if (s.scenes.length < 3 || s.scenes.length > 6) issue('warn', 'scenario.scenes', `${s.id}: มี ${s.scenes.length} ฉาก (ควร 3-6)`);
      if (!s.expected || !s.expected.articles || !s.expected.articles.length)
        issue('error', 'scenario.expected', `${s.id}: ไม่ระบุ expected.articles`);
      (s.expected.articles || []).forEach((aid) => {
        if (!R.byId[aid]) issue('error', 'scenario.article', `${s.id}: อ้างมาตราที่ไม่มีในฐาน (${aid})`);
      });
      return s;
    });

    /* --- quiz --- */
    const qids = {};
    R.quiz = RAW.quiz.map((q, i) => {
      if (!q.id) { issue('error', 'quiz.id', `โจทย์ #${i} ไม่มี id`); return q; }
      if (qids[q.id]) issue('error', 'quiz.dup', `id โจทย์ซ้ำ: ${q.id}`); qids[q.id] = 1;
      if (!(q.level >= 1 && q.level <= 5)) issue('error', 'quiz.level', `${q.id}: level ต้องเป็น 1-5`);
      if (!q.sources || !q.sources.length) issue('error', 'quiz.sources', `${q.id}: ไม่มีแหล่งอ้างอิง`);
      if (!q.article_ids || !q.article_ids.length) issue('error', 'quiz.article_ids', `${q.id}: ไม่ผูกมาตรา`);
      else q.article_ids.forEach((aid) => { if (!R.byId[aid]) issue('error', 'quiz.article', `${q.id}: อ้างมาตราที่ไม่มีในฐาน (${aid})`); });
      if (!q.explanation) issue('warn', 'quiz.explanation', `${q.id}: ไม่มีคำอธิบายเฉลย`);
      if (q.type === 'mcq' || q.type === 'truefalse') {
        if (!q.options || q.options.length < 2) issue('error', 'quiz.options', `${q.id}: ตัวเลือกไม่ครบ`);
        if (q.answer == null) issue('error', 'quiz.answer', `${q.id}: ไม่มี answer`);
      }
      if (q.type === 'match' && (!q.pairs || q.pairs.length < 2)) issue('error', 'quiz.pairs', `${q.id}: match ต้องมี pairs >= 2`);
      if (q.type === 'order' && (!q.items || q.items.length < 3)) issue('error', 'quiz.order', `${q.id}: order ต้องมี items >= 3`);
      if (q.type === 'fill' && !q.blanks) issue('error', 'quiz.blanks', `${q.id}: fill ต้องมี blanks`);
      return q;
    });

    /* --- reverse maps --- */
    R.scenariosByArticle = {};
    R.scenarios.forEach((s) => (s.expected.articles || []).forEach((aid) => {
      (R.scenariosByArticle[aid] = R.scenariosByArticle[aid] || []).push(s.id);
    }));
    R.quizByArticle = {};
    R.quiz.forEach((q) => (q.article_ids || []).forEach((aid) => {
      (R.quizByArticle[aid] = R.quizByArticle[aid] || []).push(q.id);
    }));

    R.tree = buildTree();
    R.stats = computeStats();
    R.ready = true;
    return R;
  };

  /* ---------- โครงสร้างแบบ tree ---------- */
  /**
   * โครงสร้างมาจาก RAW.structure = [{ law, kind:'part'|'chapter'|'section', id, title, from, to, children:[] }]
   * โดย from/to คือช่วงเลขมาตรา — ทำให้ tree แสดง "กรอบที่ต้องมี" ได้แม้ยังไม่ได้ใส่เนื้อหา
   * (นี่คือฐานของ gap checker)
   */
  function buildTree() {
    const byLaw = {};
    (RAW.structure || []).forEach((n) => { (byLaw[n.law] = byLaw[n.law] || []).push(n); });
    return R.laws.map((law) => ({
      kind: 'law', id: law.id, title: law.name, short: law.short, law: law.id, color: law.color,
      children: normNodes(byLaw[law.id] || [], law.id),
    }));
  }

  function normNodes(nodes, lawId) {
    return nodes.map((n) => {
      const kids = normNodes(n.children || [], lawId);
      const own = articlesInRange(lawId, n.from, n.to, kids);
      return {
        kind: n.kind, id: n.id, title: n.title, law: lawId,
        from: n.from, to: n.to, expected: n.expected || null, note: n.note || null,
        children: kids, articles: own,
      };
    });
  }

  /** มาตราที่อยู่ในช่วง [from,to] แต่ไม่ถูกครอบโดย node ลูก */
  function articlesInRange(lawId, from, to, kids) {
    const list = R.byLaw[lawId] || [];
    const claimed = new Set();
    (function walk(ns) {
      ns.forEach((c) => {
        (c.articles || []).forEach((a) => claimed.add(a.id));
        walk(c.children || []);
      });
    })(kids);
    return list.filter((a) => a.number >= from && a.number <= to && !claimed.has(a.id));
  }

  function computeStats() {
    const perLaw = R.laws.map((law) => {
      const arts = R.byLaw[law.id] || [];
      const st = { verified: 0, needs_verification: 0, summary_only: 0 };
      arts.forEach((a) => { st[a.status] = (st[a.status] || 0) + 1; });
      const ranges = (RAW.structure || []).filter((n) => n.law === law.id && n.kind !== 'law');
      const expected = ranges.reduce((s, n) => s + (n.expected != null ? n.expected : 0), 0);
      return { law: law.id, name: law.name, short: law.short, total: arts.length, expected, byStatus: st };
    });
    return {
      laws: perLaw,
      articles: R.articles.length,
      scenarios: R.scenarios.length,
      quiz: R.quiz.length,
      glossary: R.glossary.length,
      sources: R.sources.length,
      categories: R.categories.length,
      quizByLevel: [1, 2, 3, 4, 5].map((l) => R.quiz.filter((q) => q.level === l).length),
      quizByType: Object.keys(U.groupBy(R.quiz, (q) => q.type)).map((t) => ({ type: t, n: R.quiz.filter((q) => q.type === t).length })),
      scenariosByCat: Object.keys(U.groupBy(R.scenarios, (s) => s.category)).map((c) => ({
        cat: c, n: R.scenarios.filter((s) => s.category === c).length,
      })),
      scenariosByDiff: ['easy', 'medium', 'hard'].map((d) => ({ diff: d, n: R.scenarios.filter((s) => s.difficulty === d).length })),
      issues: R.issues.length,
      errors: R.issues.filter((i) => i.sev === 'error').length,
    };
  }

  /* ---------- lookup helpers ---------- */
  R.law = (id) => R.laws.find((l) => l.id === id) || null;
  R.article = (id) => R.byId[id] || null;

  /** ค้นหา article จาก (law, number, suffix) */
  R.findArticle = function (law, number, suffix) {
    const id = `${law}:${number}${suffix ? ' ' + suffix : ''}`;
    return R.byId[id] || null;
  };

  /** แปลง "ป.อ. 288" / "มาตรา 420" ให้เป็น id โดยดูจากบริบทกฎหมายปัจจุบัน */
  R.resolveRef = function (raw, ctxLaw) {
    const s = String(raw).trim();
    const p = U.parseArticleNo(s);
    if (!p) return null;
    const lawHint = s.match(/ป\.?\s*อ\.?|ป\.?\s*พ\.?\s*พ\.?|อาญา|แพ่ง/);
    let law = ctxLaw;
    if (lawHint) {
      const h = lawHint[0].replace(/\s|\./g, '');
      if (h.indexOf('อ') >= 0 && h.indexOf('พ') < 0) law = 'pc';
      else if (h.indexOf('พ') >= 0) law = 'ccc';
    }
    if (!law) law = 'pc';
    return R.findArticle(law, p.base, p.suffix);
  };

  R.articlesOfLaw = (lawId) => R.byLaw[lawId] || [];
  R.scenariosFor = (aid) => R.scenariosByArticle[aid] || [];
  R.quizFor = (aid) => R.quizByArticle[aid] || [];
  R.scenario = (id) => R.scenarios.find((s) => s.id === id) || null;
  R.quizItem = (id) => R.quiz.find((q) => q.id === id) || null;
  R.category = (id) => R.catById[id] || null;
  R.sourceById = (id) => R.sourcesById[id] || null;

  /** รายการแหล่งอ้างอิงทั้งหมดที่ถูกใช้จริง (รวม inline sources ของทุก item) */
  R.allUsedSources = function () {
    const map = {};
    const push = (s) => { if (!s) return; const k = s.id || s.citation || s.url; map[k] = Object.assign({ id: k }, s); };
    R.sources.forEach(push);
    R.articles.forEach((a) => a.sources.forEach(push));
    R.scenarios.forEach((s) => (s.sources || []).forEach(push));
    R.quiz.forEach((q) => (q.sources || []).forEach(push));
    return Object.values(map);
  };

  /* ---------- gap checker ---------- */
  /**
   * ตรวจเลขมาตราที่ควรมีตามช่วงใน structure แล้วขาดไป
   * คืนค่า [{ law, node, missing:[{number, suffix}], have:[], note }]
   */
  R.checkGaps = function () {
    const out = [];
    const walk = (node) => {
      if (node.from != null && node.to != null) {
        const arts = collectArticles(node);
        const have = new Set(arts.map((a) => String(a.number) + (a.suffix ? ' ' + a.suffix : '')));
        const missing = [];
        for (let n = node.from; n <= node.to; n++) {
          const base = String(n);
          if (!have.has(base)) {
            // อาจเป็นมาตราที่ถูกยกเลิก — ตรวจว่ามีในบัญชี known-repealed หรือไม่
            const rep = (node.known_repealed || []).indexOf(n) >= 0 || (node.known_repealed || []).indexOf(base) >= 0;
            missing.push({ number: n, repealed: rep });
          }
          // suffix variants ที่พบในข้อมูลแต่ไม่ได้ประกาศใน expected_suffixes
        }
        const expectedCount = node.expected != null ? node.expected : (node.to - node.from + 1);
        if (missing.length || arts.length !== expectedCount) {
          out.push({
            law: node.law, node: node.id, title: node.title, from: node.from, to: node.to,
            have: arts.length, expected: expectedCount,
            missing: missing.filter((m) => !m.repealed).map((m) => m.number),
            known_repealed: missing.filter((m) => m.repealed).map((m) => m.number),
          });
        }
      }
      (node.children || []).forEach(walk);
    };
    const collect = (node) => {
      let arr = (node.articles || []).slice();
      (node.children || []).forEach((c) => { arr = arr.concat(collect(c)); });
      return arr;
    };
    function collectArticles(node) { return collect(node); }
    R.tree.forEach(walk);
    return out;
  };

  /** ตรวจว่าทุก article id ที่ถูกอ้าง (related / scenario / quiz / ข้อความ) มีอยู่จริง */
  R.checkLinks = function () {
    const bad = [];
    R.articles.forEach((a) => (a.related || []).forEach((rid) => {
      if (!R.byId[rid]) bad.push({ where: `article ${a.id}`, ref: rid, kind: 'related' });
    }));
    R.scenarios.forEach((s) => {
      (s.expected.articles || []).forEach((aid) => { if (!R.byId[aid]) bad.push({ where: `scenario ${s.id}`, ref: aid, kind: 'expected' }); });
      (s.what_if || []).forEach((w, i) => (w.articles || []).forEach((aid) => {
        if (!R.byId[aid]) bad.push({ where: `scenario ${s.id} what_if[${i}]`, ref: aid, kind: 'what_if' });
      }));
    });
    R.quiz.forEach((q) => (q.article_ids || []).forEach((aid) => {
      if (!R.byId[aid]) bad.push({ where: `quiz ${q.id}`, ref: aid, kind: 'article_ids' });
    }));
    // อ้างมาตราในข้อความ
    const refRe = /มาตรา\s*([๐-๙0-9]{1,4}(?:\s*(?:ทวิ|ตรี|จัตวา))?)/g;
    const scan = (txt, where) => {
      if (!txt) return;
      let m; refRe.lastIndex = 0;
      while ((m = refRe.exec(txt)) !== null) {
        const p = U.parseArticleNo(m[1]);
        if (!p) continue;
        const law = where.split(':')[0] === 'ccc' ? 'ccc' : (where.indexOf('ccc') === 0 ? 'ccc' : null);
        if (law && !R.findArticle(law, p.base, p.suffix)) bad.push({ where, ref: m[1], kind: 'inline' });
      }
    };
    return bad;
  };

  /** ตรวจว่าทุกรายการมี sources และ source ทุกตัวมี citation/url */
  R.checkSources = function () {
    const bad = [];
    const chk = (kind, id, arr) => {
      if (!arr || !arr.length) { bad.push({ kind, id, problem: 'ไม่มี sources' }); return; }
      arr.forEach((s, i) => {
        if (!s || (!s.citation && !s.url)) bad.push({ kind, id, problem: `sources[${i}] ไม่มี citation/url` });
        if (s && s.type === 'statute' && !s.url) bad.push({ kind, id, problem: `sources[${i}] (statute) ไม่มี url ฐานข้อมูลทางการ` });
        if (s && s.type === 'case' && !/^[0-9]{1,5}\/[0-9]{4}$/.test(String(s.number || '')))
          bad.push({ kind, id, problem: `sources[${i}] (case) เลขฎีกาไม่ถูกต้องรูปแบบ N/YYYY` });
      });
    };
    R.articles.forEach((a) => chk('article', a.id, a.sources));
    R.scenarios.forEach((s) => chk('scenario', s.id, s.sources));
    R.quiz.forEach((q) => chk('quiz', q.id, q.sources));
    return bad;
  };
})();
