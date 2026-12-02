/* Thai Law Lab — core/search.js
   ค้นหา client-side สำหรับมาตราหลายร้อยรายการ + เหตุการณ์ + โจทย์ + ศัพท์
   ใช้ดัชนีที่สร้างครั้งเดียว (normalized substring + คะแนนความเกี่ยวข้อง) */
(function () {
  'use strict';
  const TLL = (window.TLL = window.TLL || {});
  const U = TLL.util;
  const S = (TLL.search = {});

  let idx = null;

  function build() {
    const R = TLL.registry;
    const docs = [];
    R.articles.forEach((a) => docs.push({
      type: 'article', id: a.id, slug: a.slug,
      title: `${U.thaiToArabic(a.number)}${a.suffix ? ' ' + a.suffix : ''} ${a.heading}`,
      sub: `${(R.law(a.law) || {}).short || a.law} · ${a.title_chapter || ''}`,
      text: U.norm([a.heading, a.title_chapter, a.title_section, a.text, a.plain_explanation, a.notes].join(' ')),
      num: a.number, law: a.law, status: a.status, category: a.category,
      head: U.norm(a.heading),
    }));
    R.scenarios.forEach((s) => docs.push({
      type: 'scenario', id: s.id,
      title: s.title, sub: `เหตุการณ์ · ${(R.category(s.category) || {}).name || s.category}`,
      text: U.norm([s.title, s.story, (s.expected || {}).conclusion].join(' ')),
      category: s.category, difficulty: s.difficulty,
    }));
    R.quiz.forEach((q) => docs.push({
      type: 'quiz', id: q.id,
      title: U.excerpt(q.question, 70), sub: `โจทย์ระดับ ${q.level} · ${(R.category(q.category) || {}).name || q.category}`,
      text: U.norm([q.question, q.explanation].join(' ')),
      level: q.level, category: q.category,
    }));
    R.glossary.forEach((g) => docs.push({
      type: 'glossary', id: g.term, title: g.term, sub: 'ศัพท์กฎหมาย',
      text: U.norm([g.term, g.def, (g.alias || []).join(' ')].join(' ')),
    }));
    idx = docs;
  }

  S.ready = () => !!idx;
  S.rebuild = () => { idx = null; };

  /** แปลงคำค้นเป็นชุด token ที่ normalize แล้ว */
  function tokens(q) {
    return U.norm(q).split(/\s+/).filter((t) => t.length >= 1);
  }

  /**
   * @param {string} q คำค้น
   * @param {object} opt { types:[...], law, category, status, limit }
   */
  S.query = function (q, opt) {
    opt = opt || {};
    if (!idx) build();
    const R = TLL.registry;
    q = String(q || '').trim();
    if (!q) return [];

    // 1) ค้นตรงด้วยเลขมาตรา: "288", "ป.อ. 288", "ม.420", "ccc 453"
    const direct = q.match(/^(?:(pc|ccc|cpc|ccp)|ป\.?\s*อ\.?|ป\.?\s*พ\.?\s*พ\.?)?\s*(?:มาตรา|ม\.?)?\s*(\d{1,4})(?:\s*(ทวิ|ตรี|จัตวา))?\s*$/);
    if (direct) {
      let law = direct[1];
      if (!law) {
        const h = q.replace(/[\s.]/g, '');
        if (/^ปพพ/.test(h)) law = 'ccc'; else if (/^ปอ/.test(h)) law = 'pc';
      }
      const num = parseInt(direct[2], 10);
      const suf = direct[3] || '';
      const hits = [];
      const push = (l) => { const a = R.findArticle(l, num, suf); if (a) hits.push(scoreDoc(idx.find((d) => d.id === a.id), 1000)); };
      if (law) push(law); else { push('pc'); push('ccc'); }
      if (hits.length) return hits.slice(0, opt.limit || 12);
    }

    const toks = tokens(q);
    if (!toks.length) return [];
    const limit = opt.limit || 24;
    const out = [];
    for (const d of idx) {
      if (opt.types && opt.types.indexOf(d.type) < 0) continue;
      if (opt.law && d.law !== opt.law) continue;
      if (opt.category && d.category !== opt.category) continue;
      if (opt.status && d.status !== opt.status) continue;
      let score = 0;
      for (const t of toks) {
        const ti = d.text.indexOf(t);
        const hi = U.norm(d.title).indexOf(t);
        if (ti < 0 && hi < 0) { score = -1; break; }
        if (hi === 0) score += 60;
        else if (hi > 0) score += 34;
        if (d.head && d.head.indexOf(t) >= 0) score += 55;   // คำค้นชนชื่อเรื่องตรง ๆ = น่าจะเป็นสิ่งที่ผู้ใช้หา
        if (ti >= 0) score += 12;
        if (t.length >= 4 && ti >= 0) score += 6;
      }
      if (score > 0) {
        if (d.type === 'article') score += 6;
        out.push(scoreDoc(d, score));
      }
    }
    out.sort((a, b) => b.score - a.score);
    return out.slice(0, limit);
  };

  function scoreDoc(d, score) {
    const R = TLL.registry;
    let snippet = '';
    if (d.type === 'article') {
      const a = R.article(d.id);
      snippet = a ? U.excerpt(a.plain_explanation || a.text || '', 120) : '';
    } else if (d.type === 'scenario') {
      const s = R.scenario(d.id);
      snippet = s ? U.excerpt(s.story, 120) : '';
    } else if (d.type === 'quiz') {
      const q = R.quizItem(d.id);
      snippet = q ? U.excerpt(q.explanation || '', 120) : '';
    } else {
      const g = R.glossaryByTerm[d.id];
      snippet = g ? U.excerpt(g.def, 120) : '';
    }
    return Object.assign({ score, snippet }, d);
  }

  /** ผลค้นแบบกลุ่มสำหรับหน้าค้นหาเต็ม */
  S.grouped = function (q, opt) {
    const res = S.query(q, Object.assign({ limit: 200 }, opt));
    const g = { article: [], scenario: [], quiz: [], glossary: [] };
    res.forEach((r) => { (g[r.type] = g[r.type] || []).push(r); });
    return g;
  };

  /** คำแนะนำขณะพิมพ์ (autocomplete) */
  S.suggest = function (q, n) { return S.query(q, { limit: n || 8 }); };
})();
