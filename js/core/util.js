/* Thai Law Lab — core/util.js
   ตัวช่วย DOM, ข้อความไทย, เลขไทย, การจัดรูปแบบ */
(function () {
  'use strict';
  const TLL = (window.TLL = window.TLL || {});
  const U = (TLL.util = {});

  /* ---------- DOM ---------- */
  U.esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  /** สร้าง element จาก tag + attrs + children (children เป็น string/node/array ได้) */
  U.h = function (tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    }
    U.append(el, kids);
    return el;
  };
  U.append = function (parent, kids) {
    for (const k of [].concat(...(Array.isArray(kids) ? kids : [kids]))) {
      if (k == null || k === false) continue;
      parent.appendChild(typeof k === 'string' || typeof k === 'number' ? document.createTextNode(String(k)) : k);
    }
    return parent;
  };
  U.frag = function (...kids) { const f = document.createDocumentFragment(); U.append(f, kids); return f; };
  U.$ = (sel, root) => (root || document).querySelector(sel);
  U.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  U.clear = (el) => { while (el && el.firstChild) el.removeChild(el.firstChild); return el; };

  /** ตั้ง innerHTML จากข้อความที่ผ่าน linkify แล้ว (ใช้เฉพาะจุดที่ควบคุม input ได้) */
  U.setHTML = (el, html) => { el.innerHTML = html; return el; };

  /* ---------- เลขไทย / ไทย→อารบิก ---------- */
  const TH = '๐๑๒๓๔๕๖๗๘๙', AR = '0123456789';
  const TH2AR = Object.fromEntries(TH.split('').map((c, i) => [c, AR[i]]));
  const AR2TH = Object.fromEntries(AR.split('').map((c, i) => [c, TH[i]]));

  U.thaiToArabic = (s) => String(s).replace(/[๐-๙]/g, (c) => TH2AR[c]);
  U.arabicToThai = (s) => String(s).replace(/[0-9]/g, (c) => AR2TH[c]);
  /** "มาตรา ๔๒๐" / "มาตรา 420" / "มาตรา 420 ทวิ" → { base:420, suffix:'ทวิ' } หรือ null */
  U.parseArticleNo = function (raw) {
    const s = U.thaiToArabic(String(raw).trim());
    const m = s.match(/^(\d{1,4})(?:\s*\/\s*(\d{1,2}))?(?:\s+(ทวิ|ตรี|จัตวา|เบญจ|ฉัฐ|สัตต))?/);
    if (!m) return null;
    return { base: parseInt(m[1], 10), sub: m[2] ? parseInt(m[2], 10) : null, suffix: m[3] || '' };
  };
  U.fmtArticleNo = (base, suffix) => `${base}${suffix ? ' ' + suffix : ''}`;

  /* ---------- ข้อความ ---------- */
  /** normalize สำหรับการค้นหา: ตัวพิมพ์เล็ก + ยุบช่องว่าง
   *  (จงใจไม่ตัดสระ/วรรณยุกต์ไทย เพราะจะทำให้คำคนละคำชนกัน เช่น ลักทรัพย์ ↔ หลักทรัพย์) */
  U.norm = (s) => U.thaiToArabic(String(s || '')).toLowerCase().replace(/\s+/g, ' ').trim();

  U.excerpt = (s, n) => {
    s = String(s || '').replace(/\s+/g, ' ').trim();
    return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s;
  };
  U.countWords = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).length;

  U.plural = (n, one, many) => (n === 1 ? one : many || one);
  U.nf = (n) => Number(n || 0).toLocaleString('th-TH');
  U.pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

  U.thaiDate = function (iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d)) return iso;
    const M = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    return `${d.getDate()} ${M[d.getMonth()]} ${d.getFullYear() + 543}`;
  };
  U.pBuddhist = (y) => (y ? `พ.ศ. ${y}` : '');

  /* ---------- array/object ---------- */
  U.uniq = (arr) => Array.from(new Set(arr));
  U.groupBy = (arr, fn) => arr.reduce((m, x) => { const k = fn(x); (m[k] = m[k] || []).push(x); return m; }, {});
  U.shuffle = function (arr, rng) {
    const a = arr.slice(), r = rng || Math.random;
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  U.sample = (arr, n, rng) => U.shuffle(arr, rng).slice(0, n);
  U.chunk = (arr, n) => { const o = []; for (let i = 0; i < arr.length; i += n) o.push(arr.slice(i, i + n)); return o; };
  U.clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  U.deepClone = (o) => JSON.parse(JSON.stringify(o));
  U.pick = (o, keys) => keys.reduce((a, k) => (k in o && (a[k] = o[k]), a), {});

  /** seeded PRNG (mulberry32) — ใช้ให้ชุดโจทย์/ตัวเลือกทำซ้ำได้จาก seed */
  U.rng = function (seed) {
    let a = (seed | 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  U.hashStr = function (s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  };

  /* ---------- misc ---------- */
  U.debounce = function (fn, ms) { let t; return function (...a) { clearTimeout(t); t = setTimeout(() => fn.apply(this, a), ms || 220); }; };
  U.throttle = function (fn, ms) {
    let last = 0, timer = null;
    return function (...a) {
      const now = Date.now(), rem = (ms || 100) - (now - last);
      if (rem <= 0) { last = now; fn.apply(this, a); }
      else { clearTimeout(timer); timer = setTimeout(() => { last = Date.now(); fn.apply(this, a); }, rem); }
    };
  };
  U.raf = (fn) => requestAnimationFrame(fn);

  U.copyText = async function (text) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    } catch (e) { /* fall through */ }
    try {
      const ta = U.h('textarea', { style: { position: 'fixed', left: '-9999px', opacity: '0' } });
      ta.value = text; document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy'); document.body.removeChild(ta); return ok;
    } catch (e) { return false; }
  };

  U.scrollToTop = (smooth) => window.scrollTo({ top: 0, behavior: smooth === false ? 'auto' : 'smooth' });

  /** แยกตัวบทเป็นวรรคเพื่อแสดงผล (ตัวอักษรรวมยังเหมือนเดิม — เพิ่มเฉพาะการขึ้นบรรทัด) */
  U.splitParagraphs = function (text) {
    if (!text) return [];
    let t = String(text).replace(/\r/g, '');
    if (t.indexOf('\n') >= 0) return t.split('\n').map((s) => s.trim()).filter(Boolean);
    const marks = ['ถ้า', 'ในกรณีที่', 'ในกรณีดังต่อไปนี้', 'ความผิดดังกล่าว', 'การกระทำความผิด',
      'ผู้ใด', 'ห้ามมิให้', 'ให้ถือว่า', 'บทบัญญัติ', 'ในกรณีที่มี'];
    const parts = t.split(/(?=\s+(?:ถ้า|ในกรณีที่|ในกรณีดังต่อไปนี้|ความผิดดังกล่าว|การกระทำความผิดตาม|ผู้ใด|ห้ามมิให้|ให้ถือว่า|ในกรณีที่มี)(?=\s))/);
    let out = [];
    for (const p of parts) {
      const s = p.trim(); if (!s) continue;
      // แยกข้อย่อย (๑) (๒) ... ให้อยู่บรรทัดเดียวกันเว้นแต่ยาวมาก
      out.push(s);
    }
    // แยก enumeration ให้ขึ้นบรรทัดใหม่
    const final = [];
    for (const seg of out) {
      const bits = seg.split(/(?=\s*\([๐-๙0-9]{1,3}\)\s)/);
      for (const b of bits) { const s = b.trim(); if (s) final.push(s); }
    }
    return final.length ? final : [t.trim()];
  };

  /** อ่านจำนวนเงิน/โทษจากตัวบทเพื่อใช้สรุป (best-effort, ไม่แก้ไขตัวบท) */
  U.extractPenalty = function (text) {
    const t = String(text || '');
    const out = [];
    if (/ประหารชีวิต/.test(t)) out.push('ประหารชีวิต');
    if (/จำคุกตลอดชีวิต/.test(t)) out.push('จำคุกตลอดชีวิต');
    const m = t.match(/จำคุก[^,\n]{0,60}/g); if (m) out.push(...m.map((s) => s.trim()).slice(0, 2));
    const f = t.match(/ปรับ[^,\n]{0,50}/g); if (f) out.push(...f.map((s) => s.trim()).slice(0, 2));
    return U.uniq(out);
  };

  U.STATUS_LABEL = {
    verified: 'ยืนยันตัวบทแล้ว',
    needs_verification: 'รอตรวจสอบตัวบท',
    summary_only: 'สรุปสาระ (ไม่มีตัวบท)',
  };
  U.STATUS_HINT = {
    verified: 'ตัวบทคัดมาจากฐานข้อมูลกฎหมาย (ThaiDeka) ณ วันที่ระบุ — ยังคงควรเทียบเคียงกับราชกิจจานุเบกษาก่อนใช้อ้างอิงทางการ',
    needs_verification: 'ยังไม่ได้ยืนยันตัวบทกับแหล่งทางการในเซสชันนี้ ใช้เป็นแนวทางเท่านั้น',
    summary_only: 'ไม่มีตัวบท มีเพียงสรุปสาระสำคัญ — โปรดเปิดตัวบทฉบับทางการจากลิงก์ด้านล่าง',
  };

  /** ช่วงวันที่ตรวจตัวบทจริง — อ่านจาก verified_at ของมาตราที่เผยแพร่ ไม่ใช่ค่าคงที่
      คืน "2026-11-14" ถ้าตรวจวันเดียว, "2026-11-14 ถึง 2026-12-02" ถ้าหลายวัน,
      หรือ null ถ้า registry ยังไม่พร้อม (ผู้เรียกต้องเตรียมข้อความสำรองไว้) */
  U.verifiedDateRange = function () {
    const R = TLL.registry;
    const dates = U.uniq(((R && R.articles) || []).map((a) => a.verified_at).filter(Boolean)).sort();
    if (!dates.length) return null;
    return dates.length === 1 ? dates[0] : `${dates[0]} ถึง ${dates[dates.length - 1]}`;
  };
})();
