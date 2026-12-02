/* Thai Law Lab — core/linkify.js
   แปลง "มาตรา 288", "ป.พ.พ. มาตรา 420 วรรคสอง" ในข้อความให้เป็นลิงก์
   และขีดเส้นใต้ศัพท์กฎหมายจาก glossary กลางพร้อม tooltip */
(function () {
  'use strict';
  const TLL = (window.TLL = window.TLL || {});
  const U = TLL.util;
  const L = (TLL.linkify = {});

  const SUFFIX = '(?:\\s*(?:ทวิ|ตรี|จัตวา|เบญจ))?';
  const PARA = '(\\s*วรรค\\s*(?:หนึ่ง|สอง|สาม|สี่|ห้า|\\d{1,2}))?';
  const LAW_PREFIX = '(?:ป\\.?\\s*อ\\.?|ป\\.?\\s*พ\\.?\\s*พ\\.?|ป\\.?\\s*วิ\\.?\\s*อ\\.?|ป\\.?\\s*วิ\\.?\\s*พ\\.?)';

  // "มาตรา 288" / "มาตรา ๒๘๘ ทวิ" / "ป.พ.พ. มาตรา 420 วรรคสอง" / "ม. 420"
  const RE_ART = new RegExp(
    '(' + LAW_PREFIX + '\\s*)?(มาตรา|ม\\.)\\s*([๐-๙0-9]{1,4}' + SUFFIX + ')' + PARA, 'g');

  /** escape แล้ว split เป็นท่อน tag / ไม่ใช่ tag */
  function segments(html) { return String(html).split(/(<[^>]+>)/); }

  function lawRefHTML(match, prefix, kw, numRaw, para) {
    const R = TLL.registry;
    if (!R || !R.ready) return U.esc(match);
    const p = U.parseArticleNo(numRaw);
    if (!p) return U.esc(match);
    let law = null;
    if (prefix) {
      const h = prefix.replace(/[\s.]/g, '');
      // ต้องตรวจ "วิอ"/"วิพ" ก่อน เพราะ "ป.วิ.อ." มีอักษร อ.อ่าง
      // ถ้าตรวจสาขา อ.อ่าง ก่อน จะจับ "ปวิอ" เป็น ป.อ. (pc) แล้วไม่ไปถึง cpc เลย
      if (h.indexOf('วิอ') >= 0) law = 'cpc';
      else if (h.indexOf('วิพ') >= 0) law = 'ccp';
      else if (h.indexOf('พ') >= 0) law = 'ccc';
      else if (h.indexOf('อ') >= 0) law = 'pc';
    }
    let art = law ? R.findArticle(law, p.base, p.suffix) : null;
    if (!art && !law) {
      art = R.findArticle('pc', p.base, p.suffix) || R.findArticle('ccc', p.base, p.suffix);
    }
    const label = U.esc(match.trim());
    if (!art) {
      return `<span class="law-ref missing" title="มาตรานี้ยังไม่ได้นำเข้าในชุดข้อมูลปัจจุบัน — เปิดดูได้จากลิงก์ฐานข้อมูลทางการในหน้าแหล่งอ้างอิง" tabindex="0">${label}</span>`;
    }
    const paraAttr = para ? ` data-para="${U.esc(para.trim())}"` : '';
    return `<a class="law-ref" href="#/law/${art.slug}" data-aid="${U.esc(art.id)}"${paraAttr} title="${U.esc(art.heading)}">${label}</a>`;
  }

  function linkifyLaws(escaped) {
    return segments(escaped).map((seg, i) => {
      if (i % 2 === 1) return seg;                       // เป็น tag — ข้าม
      RE_ART.lastIndex = 0;
      return seg.replace(RE_ART, (m, prefix, kw, num, para) => lawRefHTML(m, prefix, kw, num, para));
    }).join('');
  }

  let glossRe = null;
  function glossaryRegex() {
    const R = TLL.registry;
    if (glossRe && glossRe._n === R.glossary.length) return glossRe;
    const terms = R.glossary.map((g) => g.term).concat(R.glossary.reduce((a, g) => a.concat(g.alias || []), []));
    terms.sort((a, b) => b.length - a.length);
    glossRe = new RegExp('(?<![\\u0E00-\\u0E7FA-Za-z0-9])(' + terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\u0E00-\\u0E7FA-Za-z0-9])', 'g');
    glossRe._n = R.glossary.length;
    return glossRe;
  }

  function linkifyGlossary(htmlWithLawRefs) {
    const R = TLL.registry;
    if (!R.glossary.length) return htmlWithLawRefs;
    return segments(htmlWithLawRefs).map((seg, i) => {
      if (i % 2 === 1) return seg;
      const re = glossaryRegex(); re.lastIndex = 0;
      return seg.replace(re, (m, term) => {
        const g = R.glossaryByTerm[term];
        if (!g) return m;
        return `<span class="glossary-term" data-term="${U.esc(g.term)}" tabindex="0" role="button" aria-label="คำศัพท์: ${U.esc(g.term)}">${U.esc(term)}</span>`;
      });
    }).join('');
  }

  /** ข้อความดิบ → HTML ที่ลิงก์แล้ว (escape ให้ก่อนเสมอ) */
  L.render = function (text, opts) {
    opts = opts || {};
    let h = U.esc(text == null ? '' : String(text));
    h = linkifyLaws(h);
    if (opts.glossary !== false) h = linkifyGlossary(h);
    return h;
  };

  /** ใส่ลง element (ใช้แทน innerHTML เมื่อเนื้อหามาจากข้อมูลของเรา) */
  L.into = function (el, text, opts) { el.innerHTML = L.render(text, opts); return el; };

  /* ---------- tooltip ---------- */
  let tipEl = null, tipTimer = null;
  function ensureTip() {
    if (tipEl) return tipEl;
    tipEl = U.h('div', { id: 'tooltip', role: 'tooltip', 'aria-hidden': 'true' });
    document.body.appendChild(tipEl);
    return tipEl;
  }
  function showTip(target) {
    const term = target.getAttribute('data-term');
    const g = TLL.registry.glossaryByTerm[term];
    if (!g) return;
    const tip = ensureTip();
    tip.innerHTML = `<span class="tt-term">${U.esc(g.term)}</span>${U.esc(g.def)}` +
      (g.article_ids && g.article_ids.length ? `<span class="tiny muted" style="display:block;margin-top:6px">ดู: ${g.article_ids.map((a) => U.esc(a)).join(', ')}</span>` : '');
    tip.classList.add('show');
    tip.setAttribute('aria-hidden', 'false');
    const r = target.getBoundingClientRect();
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = r.left + r.width / 2 - tw / 2;
    x = U.clamp(x, 8, window.innerWidth - tw - 8);
    let y = r.top - th - 10;
    if (y < 8) y = r.bottom + 10;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  function hideTip() {
    if (!tipEl) return;
    tipEl.classList.remove('show');
    tipEl.setAttribute('aria-hidden', 'true');
  }

  L.init = function () {
    // คลิกอ้างอิงมาตรา → เปิดใน side panel (popup) แทนการนำทางทั้งหน้า
    // (href ยังอยู่เพื่อให้เปิดแท็บใหม่/คัดลอกลิงก์ได้)
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a.law-ref[data-aid]');
      if (!a) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;   // ให้เปิดแท็บใหม่ได้ตามปกติ
      e.preventDefault();
      if (TLL.chrome && TLL.chrome.openArticlePanel) TLL.chrome.openArticlePanel(a.getAttribute('data-aid'));
    });
    document.addEventListener('mouseover', (e) => {
      const t = e.target.closest && e.target.closest('.glossary-term');
      clearTimeout(tipTimer);
      if (t) tipTimer = setTimeout(() => showTip(t), 90); else hideTip();
    });
    document.addEventListener('focusin', (e) => {
      const t = e.target.closest && e.target.closest('.glossary-term');
      if (t) showTip(t);
    });
    document.addEventListener('focusout', hideTip);
    window.addEventListener('scroll', hideTip, { passive: true });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); });
  };
})();
