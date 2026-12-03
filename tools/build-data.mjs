#!/usr/bin/env node
/* ============================================================
   tools/build-data.mjs
   แปลง tools/raw/*.json (ตัวบทที่ scrape มา) → data/laws/*.js

   สิ่งที่ทำอัตโนมัติ:
     • จัดกลุ่มมาตราเข้า ภาค/ลักษณะ/หมวด/ส่วน ตาม data/structure.js
     • สร้าง sources: ตัวบท (ทางการ + สำเนาที่ตรวจจริง) + ฎีกาจริงที่อ้างถึงมาตรานั้น
     • สกัด "มาตราที่เกี่ยวข้อง" จากตัวบท
     • ตัดตัวบทเป็นวรรคเพื่อแสดงผล (ไม่แก้ตัวอักษร)
     • รวมคำอธิบายเพิ่มเติมจาก data/annotations/*.json (ถ้ามี)
     • ตั้ง status ตามหลักฐาน: มีตัวบทจากแหล่งที่ดึงจริง = verified

   ใช้งาน:  node tools/build-data.mjs [--check]
   ============================================================ */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW = path.join(ROOT, 'tools/raw');
const OUT = path.join(ROOT, 'data/laws');
const ANN = path.join(ROOT, 'data/annotations');
const CHECK_ONLY = process.argv.includes('--check');
const FETCH_DATE = '2026-11-14';

/* ---------- structure (อ่านจาก data/structure.js ในสภาพแวดล้อม Node) ---------- */
global.window = { TLL_RAW: {} };
await import(path.join(ROOT, 'data/structure.js'));
const STRUCT = global.window.TLL_RAW.structure;
const LAWS = global.window.TLL_RAW.laws;

const lawMeta = Object.fromEntries(LAWS.map((l) => [l.id, l]));

/* แผ่ structure เป็น index: "pc:288" -> {part, chapter, section, category} */
const placement = {};
const ranges = [];
(function walk(nodes, trail) {
  for (const n of nodes) {
    const here = n.from != null ? [...trail, n] : trail;
    if (n.from != null && n.to != null) ranges.push({ node: n, trail: here });
    walk(n.children || [], here);
  }
})(STRUCT, []);

for (const r of ranges) {
  const law = r.node.law || r.trail[0]?.law;
  const suffixMap = r.node.suffixes || {};
  for (let n = r.node.from; n <= r.node.to; n++) {
    const sufs = ['', ...(suffixMap[n] || [])];
    for (const suf of sufs) {
      const id = `${law}:${n}${suf ? ' ' + suf : ''}`;
      const part = r.trail.find((t) => t.kind === 'part' || t.kind === 'book');
      const chapter = [...r.trail].reverse().find((t) => t.kind === 'chapter');
      const section = [...r.trail].reverse().find((t) => t.kind === 'section');
      const title = [...r.trail].reverse().find((t) => t.kind === 'title');
      placement[id] = {
        part: part?.id || null, title_part: part?.title || null,
        title: title?.id || null, title_title: title?.title || null,
        chapter: chapter?.id || null, title_chapter: chapter?.title || null,
        section: section?.id || null, title_section: section?.title || null,
        category: section?.category || chapter?.category || title?.category || null,
      };
    }
  }
}

/* ---------- โหลด raw ---------- */
const recs = fs.readdirSync(RAW).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(RAW, f), 'utf8')));
recs.sort((a, b) => a.law_code.localeCompare(b.law_code) || a.number - b.number ||
  (a.suffix || '').length - (b.suffix || '').length);

/* ---------- annotations ---------- */
const annotations = {};
if (fs.existsSync(ANN)) {
  for (const f of fs.readdirSync(ANN).filter((x) => x.endsWith('.json'))) {
    const obj = JSON.parse(fs.readFileSync(path.join(ANN, f), 'utf8'));
    for (const k in obj) annotations[k] = Object.assign({}, annotations[k], obj[k]);
  }
}

/* ---------- ชื่อเรื่องสั้นที่ตรวจทานแล้ว (tools/headings.json) ---------- */
const HEAD_FILE = path.join(ROOT, 'tools/headings.json');
const HEADINGS = fs.existsSync(HEAD_FILE) ? JSON.parse(fs.readFileSync(HEAD_FILE, 'utf8')) : {};

/* ---------- helpers ---------- */
const TH = '๐๑๒๓๔๕๖๗๘๙';
const th2ar = (s) => String(s).replace(/[๐-๙]/g, (c) => TH.indexOf(c));

/** แยกหัวมาตรา ("มาตรา ๓๔๐ ตรี") ออกจากเนื้อความ
 *  และตัดคำต่อท้ายที่แหล่งข้อมูลบางแห่งพิมพ์ซ้ำหลังหัว (เช่น "...ตรี ตรี ผู้ใด...") */
function stripHead(text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  const m = t.match(/^(มาตรา\s*[๐-๙]+(?:\s*(?:ทวิ|ตรี|จัตวา))?)\s*/);
  const head = m ? m[1] : '';
  let body = m ? t.slice(m[0].length) : t;
  body = body.replace(/^(?:ทวิ|ตรี|จัตวา|เบญจ)\s+(?=\S)/, '');
  return { head, body, plain: (head ? head + ' ' : '') + body };
}

/** ตัดตัวบทเป็นวรรค — เพิ่มเฉพาะการขึ้นบรรทัดใหม่ ตัวอักษรเดิมครบถ้วน
 *  กฎการแตกข้อ (๑)(๒)... : ต้อง (ก) ไม่ตามหลังเลขไทย (กันกรณีอ้าง "มาตรา ๓๓๕ (๑๐)")
 *  และ (ข) เรียงลำดับต่อเนื่องจาก (๑) เท่านั้น */
function splitParagraphs(text) {
  if (!text) return [];
  const { head, body: rawBody } = stripHead(text);
  let body = rawBody;

  // แตกที่ตัวเริ่มวรรคใหม่
  // หมายเหตุ: แหล่งข้อมูลเชื่อมวรรคติดกันโดยไม่มีช่องว่าง (เช่น "...สองแสนบาทถ้าการกระทำ...")
  // จึงต้องตัดโดยใช้ "คำลงท้ายประโยค" ที่ตรวจสอบแล้วจากข้อมูลจริง 146 มาตรา
  const TERMINAL = '(?:บาท|ปรับ|ปี|เดือน|ด้วย|ได้|ประหารชีวิต|จำคุกตลอดชีวิต|กึ่งหนึ่ง|หนึ่งในสาม|สองในสาม|หนึ่งเท่า|สองเท่า|สามเท่า|ฯ|\\))';
  const starters = 'ถ้า|ในกรณีที่|ในกรณีดังต่อไปนี้|ในกรณีที่มี|ความผิดดังกล่าว|ความผิดตามวรรค|การกระทำความผิดตาม|บทบัญญัติ|ให้ถือว่า|ห้ามมิให้';
  const paras = body
    .split(new RegExp(`(?=\\s+(?:${starters})(?=\\s))`))            // มีช่องว่างนำหน้า
    .flatMap((s) => s.split(new RegExp(`(?<=${TERMINAL})(?=(?:ถ้า|ในกรณีที่|ความผิดดังกล่าว|ความผิดตามวรรค))`))) // ติดกัน
    .map((s) => s.trim()).filter(Boolean);

  // แตกข้อ (๑)(๒)... เฉพาะที่เรียงต่อเนื่องและไม่มีเลขไทยนำหน้า
  const out = [];
  for (const p of paras) {
    let expected = 1, buf = '', rest = p;
    const re = /\(([๐-๙]{1,3})\)/g;
    let m, last = 0;
    const pieces = [];
    while ((m = re.exec(p)) !== null) {
      const val = Number(th2ar(m[1]));
      const before = p.slice(0, m.index);
      const prevChar = before.replace(/\s+$/, '').slice(-1);
      const prevIsThaiDigit = /[๐-๙]/.test(prevChar);
      if (val === expected && !prevIsThaiDigit && expected === 1) {
        pieces.push({ start: m.index });
        expected = 2;
      } else if (val === expected && !prevIsThaiDigit) {
        pieces.push({ start: m.index });
        expected += 1;
      }
    }
    if (!pieces.length) { out.push(p); continue; }
    let prev = 0;
    for (const pc of pieces) { out.push(p.slice(prev, pc.start).trim()); prev = pc.start; }
    out.push(p.slice(prev).trim());
    void buf; void rest; void last;
  }

  const res = out.filter(Boolean).map((s) => s.replace(/\s+/g, ' ').trim());
  if (head) {
    if (res.length) res[0] = head + ' ' + res[0];
    else res.push(head);
  }
  return res;
}

/** สกัดโทษจากตัวบท (ตัดที่ "ถ้า" ซึ่งเป็นจุดเริ่มวรรคใหม่) */
function extractPenalty(text) {
  const t = (text || '').replace(/\s+/g, ' ');
  const out = [];
  // แบ่งเป็นวรรค แล้วหาเฉพาะวรรคที่มีระวางโทษ
  const clauses = t.split(/(?=\s+ถ้า\s)|(?=\s+ในกรณีที่\s)|(?=\s+ความผิดดังกล่าว\s)/);
  for (const c of clauses) {
    // เก็บโทษแต่ละสถานพร้อมตำแหน่ง เพื่อต่อกลับด้วย "คำเชื่อม" ที่ปรากฏจริงในตัวบท
    // คำเชื่อมมีความหมายทางกฎหมาย: "และ" = ลงทั้งสองสถาน, "หรือ" = เลือกสถานใดสถานหนึ่ง
    // การ join ด้วยช่องว่างเปล่าทำให้โทษบังคับรวม (ม.292 "จำคุก…และปรับ…")
    // อ่านเหมือนกับโทษแบบเลือกได้ (ม.293 "จำคุก…หรือปรับ…")
    const segs = [];
    const im = c.match(/จำคุก(?:ตั้งแต่)?[^,，]*?(?:ปี|เดือน)(?:ถึง[^,，]*?(?:ปี|เดือน))?/);
    if (im) segs.push({ s: im[0].trim(), at: im.index, end: im.index + im[0].length });
    const fi = c.match(/ปรับ(?:ตั้งแต่)?[^,，]*?บาท/);
    if (fi) segs.push({ s: fi[0].trim(), at: fi.index, end: fi.index + fi[0].length });
    const bo = c.indexOf('ทั้งจำทั้งปรับ');
    if (bo >= 0) segs.push({ s: 'ทั้งจำทั้งปรับ', at: bo, end: bo + 15 });
    segs.sort((a, b) => a.at - b.at);

    // โทษสถานพิเศษที่ขึ้นต้นก่อน — ข้ามถ้า regex ของ "จำคุก" ครอบข้อความนั้นไว้แล้ว
    // (เช่น ม.288 "ประหารชีวิต จำคุกตลอดชีวิต หรือจำคุกตั้งแต่สิบห้าปีถึงยี่สิบปี"
    //  ที่ im กินตั้งแต่ "จำคุกตลอดชีวิต" ไปจนจบ ไม่งั้นจะพิมพ์ซ้ำสองครั้ง)
    const imText = im ? im[0] : '';
    const lead = [];
    if (/ประหารชีวิต/.test(c) && !/ประหารชีวิต/.test(imText)) lead.push('ประหารชีวิต');
    if (/จำคุกตลอดชีวิต/.test(c) && !/จำคุกตลอดชีวิต/.test(imText)) lead.push('จำคุกตลอดชีวิต');

    let body = '';
    for (let i = 0; i < segs.length; i++) {
      if (i === 0) { body = segs[i].s; continue; }
      body += (/และ/.test(c.slice(segs[i - 1].end, segs[i].at)) ? ' และ' : ' หรือ') + segs[i].s;
    }
    const line = [...lead, body].filter(Boolean).join(' ');
    if (line) out.push(line);
  }
  return [...new Set(out)].slice(0, 4);
}

/** ชื่อเรื่องสั้น — ใช้ heading.json ( curated ) → topic → กฎ fallback */
function deriveTitle(rec, text, id) {
  if (HEADINGS[id]) return HEADINGS[id];
  const t = (text || '').replace(/^มาตรา\s*[๐-๙]+\s*(?:ทวิ|ตรี|จัตวา)?\s*/, '').trim();
  if (rec.topics && rec.topics.length) return rec.topics[0].label;
  if (/ยอมความได้/.test(t.slice(0, 46))) return 'ความผิดอันยอมความได้';
  const def = t.match(/^อันว่า([\u0E00-\u0E7F]{2,24}?)นั้น/);
  if (def) return 'นิยาม' + def[1];
  const cut = t.split(/\s+/).slice(0, 8).join(' ');
  return cut.length > 40 ? cut.slice(0, 38) + '…' : cut;
}

/** สกัดการอ้าง "มาตรา N" ในตัวบท → id ในกฎหมายเดียวกัน */
function extractRelated(text, lawCode, selfId) {
  const re = /มาตรา\s*([๐-๙]{1,4})(?:\s*(ทวิ|ตรี|จัตวา))?/g;
  const found = new Set();
  let m;
  while ((m = re.exec(text || '')) !== null) {
    const n = th2ar(m[1]);
    const id = `${lawCode}:${n}${m[2] ? ' ' + m[2] : ''}`;
    if (id !== selfId) found.add(id);
  }
  return [...found];
}

/* ---------- ชุดที่จะเผยแพร่: ไฟล์ใน data/laws ----------
   CHUNKS เป็นตัวกำหนดว่ามาตราใด "นำเข้า" จริง
   คลัง tools/raw อาจมีตัวบทที่ scrape เก็บไว้มากกว่านี้มาก (ดึงล่วงหน้าทั้งฉบับ)
   มาตราที่ยังไม่ถูกประกาศที่นี่จะยังเป็น "คลังสำรอง" เสมอ —
   ถ้านับรวมเข้าไป ตัวเลข coverage จะอ้างว่ามีมาตราทั้งที่เว็บไม่ได้เผยแพร่จริง */
const CHUNKS = [
  { law: 'pc', file: 'criminal-general-provisions.js', title: 'ประมวลกฎหมายอาญา — บทนิยามและการใช้กฎหมายอาญา (ม.1-17)', filter: (a) => a.number >= 1 && a.number <= 17 },
  { law: 'pc', file: 'criminal-punishment.js', title: 'ประมวลกฎหมายอาญา — โทษ วิธีการเพื่อความปลอดภัย และการเพิ่มลดโทษ (ม.18-58)', filter: (a) => a.number >= 18 && a.number <= 58 },
  { law: 'pc', file: 'criminal-liability.js', title: 'ประมวลกฎหมายอาญา — ความรับผิดในทางอาญา (ม.59-79)', filter: (a) => a.number >= 59 && a.number <= 79 },
  { law: 'pc', file: 'criminal-general-liability.js', title: 'ประมวลกฎหมายอาญา — การพยายาม ตัวการและผู้สนับสนุน และความผิดหลายบท/หลายกรรม (ม.80-91)', filter: (a) => a.number >= 80 && a.number <= 91 },
  { law: 'pc', file: 'criminal-general-prescription.js', title: 'ประมวลกฎหมายอาญา — การกระทำความผิดอีก อายุความ และความผิดลหุโทษ (ม.92-106)', filter: (a) => a.number >= 92 && a.number <= 106 },
  { law: 'pc', file: 'criminal-life-body.js', title: 'ประมวลกฎหมายอาญา — ความผิดเกี่ยวกับชีวิตและร่างกาย (ม.288-308)', filter: (a) => a.number >= 288 && a.number <= 308 },
  { law: 'pc', file: 'criminal-freedom.js', title: 'ประมวลกฎหมายอาญา — ความผิดเกี่ยวกับเสรีภาพและชื่อเสียง (ม.309-333)', filter: (a) => a.number >= 309 && a.number <= 333 },
  { law: 'pc', file: 'criminal-property.js', title: 'ประมวลกฎหมายอาญา — ความผิดเกี่ยวกับทรัพย์ (ม.334-366)', filter: (a) => a.number >= 334 && a.number <= 366 },
  { law: 'ccc', file: 'civil-tort.js', title: 'ประมวลกฎหมายแพ่งและพาณิชย์ — ละเมิด (ม.420-448)', filter: (a) => a.number >= 420 && a.number <= 448 },
  { law: 'ccc', file: 'civil-sale.js', title: 'ประมวลกฎหมายแพ่งและพาณิชย์ — ซื้อขาย (ม.453-517)', filter: (a) => a.number >= 453 && a.number <= 517 },
];
const isPublished = (r) => CHUNKS.some((c) => c.law === r.law_code && c.filter({ number: r.number }));

/* ---------- build ---------- */
const articles = [];
const problems = [];
const integrityFail = [];
const byLaw = {};
// ตัวบทที่ scrape เก็บไว้แล้วแต่ยังไม่นับเป็น "นำเข้า" ไม่ว่าจะเพราะยังไม่ประกาศช่วงใน
// data/structure.js หรือเพราะยังไม่อยู่ใน CHUNKS — ถือเป็นคลังสำรอง ไม่ใช่ข้อผิดพลาด
// (ดู docs/ADDING-CONTENT.md หัวข้อ 2 สำหรับขั้นตอนนำเข้าทีละช่วง)
const notImported = [];

for (const r of recs) {
  const id = `${r.law_code}:${r.number}${r.suffix ? ' ' + r.suffix : ''}`;
  const place = placement[id];
  if (!place || !isPublished(r)) { notImported.push(id); continue; }

  const law = lawMeta[r.law_code] || {};
  const text = r.text || null;
  const ann = annotations[id] || {};
  // วันที่ดึงจริงของมาตรานี้ — raw แต่ละไฟล์บันทึก fetched_at ไว้เอง
  // ห้ามเหมารวมเป็น FETCH_DATE ของทั้งคลัง เพราะมาตราที่นำเข้าทีหลังจะอ้างวันที่ตรวจผิด
  const fd = r.fetched_at || FETCH_DATE;

  /* --- sources --- */
  const sources = [];
  if (text) {
    sources.push({
      type: 'statute', checked: true, checked_at: fd,
      citation: `${law.name} ${law.short} มาตรา ${r.number}${r.suffix ? ' ' + r.suffix : ''} (ฉบับรวมแก้ไขล่าสุด)`,
      url: r.url,
      note: `สำเนาตัวบทจาก ThaiDeka (deka.in.th) ฐานข้อมูลกฎหมายของสำนักงานศาลยุติธรรม — ดึงมาตรวจสอบจริงเมื่อ ${fd}`,
    });
  }
  sources.push({
    type: 'statute', checked: false,
    citation: `ราชกิจจานุเบกษา — ${law.official_name || law.name}`,
    url: law.official_url || 'https://www.ratchakitcha.soc.go.th/',
    note: 'แหล่งประกาศตัวบทอย่างเป็นทางการ (ไม่ได้เรียกดูในเซสชันนี้ — ควรเทียบเคียงก่อนใช้อ้างอิง)',
  });
  if (law.krisdika_url) sources.push({
    type: 'statute', checked: false,
    citation: `ระบบกฎหมายกลาง สำนักงานคณะกรรมการกฤษฎีกา — ${law.short}`,
    url: law.krisdika_url,
    note: 'ฉบับรวมแก้ไขล่าสุด (ไม่ได้เรียกดูในเซสชันนี้)',
  });

  // ฎีกาจริงที่อ้างถึงมาตรานี้ (คัดเฉพาะที่มีใจความ)
  // exclude_cases: ดัชนีของแหล่งบางทีผูกคำพิพากษาที่เพียง "อ้างถึง" มาตรานี้ผ่าน ๆ
  // โดยใจความเป็นคนละเรื่อง ผู้เขียนคำอธิบายจึงสั่งยกเว้นได้ — เลขฎีกายังคงอยู่ใน
  // tools/raw เสมอ ไม่ได้ลบหลักฐาน เพียงแต่ไม่แสดงเป็นแหล่งอ้างอิงของมาตรานี้
  const excludedCases = new Set(ann.exclude_cases || []);
  const cases = (r.dikas || []).filter((d) => d.holding && d.holding.length > 40 && !excludedCases.has(d.number));
  const picked = pickDikas(cases);
  picked.forEach((d) => sources.push({
    type: 'case', checked: true, checked_at: fd,
    number: d.number,
    citation: `คำพิพากษาศาลฎีกาที่ ${d.number}`,
    url: d.url,
    note: d.holding,
  }));

  // รวมแหล่งอ้างอิงที่ผู้เขียนคำอธิบายแนบมา (ตรวจแล้วในระดับ annotation) — กันซ้ำด้วยเลขฎีกา/url
  const srcKey = (x) => (x && x.type === 'case' && x.number ? 'case:' + x.number : 'ref:' + ((x && x.url) || (x && x.citation) || ''));
  const seenSrc = new Set(sources.map(srcKey));
  for (const extra of (ann.sources || [])) {
    const k = srcKey(extra);
    if (!k || seenSrc.has(k)) continue;
    seenSrc.add(k);
    sources.push(Object.assign({}, extra));
  }

  const article = {
    id,
    law: r.law_code,
    number: r.number,
    suffix: r.suffix || '',
    order: r.number * 10 + (r.suffix ? ({ 'ทวิ': 1, 'ตรี': 2, 'จัตวา': 3, 'เบญจ': 4 }[r.suffix] || 1) : 0),
    part: place?.part || null, title_part: place?.title_part || null,
    title: place?.title || null, title_title: place?.title_title || null,
    chapter: place?.chapter || null, title_chapter: place?.title_chapter || null,
    section: place?.section || null, title_section: place?.title_section || null,
    category: ann.category || place?.category || null,
    heading: ann.heading || deriveTitle(r, text, id),
    text,
    paragraphs: splitParagraphs(text),
    penalty: text ? extractPenalty(text) : [],
    plain_explanation: ann.plain_explanation || '',
    elements: ann.elements || [],
    examples: ann.examples || [],
    notes: ann.notes || '',
    compare: ann.compare || '',
    related: ann.related || extractRelated(text, r.law_code, id),
    sources,
    status: text ? 'verified' : (ann.plain_explanation ? 'summary_only' : 'needs_verification'),
    // สถานะความแน่นอนของ "คำอธิบาย" (แยกจากสถานะตัวบท) — ผู้เขียนคำอธิบายเป็นผู้กำหนด
    explanation_status: ann.status && ann.status !== 'verified' ? ann.status : null,
    verified_at: text ? fd : null,
    verified_via: text ? 'ThaiDeka (deka.in.th) — ฐานข้อมูลกฎหมาย สำนักงานศาลยุติธรรม' : null,
    official_url: law.official_url,
    in_force_since: r.in_force_since,
    dika_citing_count: r.dika_citing_count || 0,
    topics: (r.topics || []).map((t) => t.label),
    amendment_history: ann.amendment_history || [],
    repealed: false,
    _annotated: !!ann.plain_explanation,
  };
  articles.push(article);
  (byLaw[r.law_code] = byLaw[r.law_code] || []).push(article);

  // ตรวจความสมบูรณ์: การจัดวรรคต้องไม่ทำให้ตัวอักษรสูญหายหรือเปลี่ยนแปลง
  // (อนุญาตความต่างเดียว: คำต่อท้ายที่แหล่งข้อมูลพิมพ์ซ้ำ เช่น "มาตรา ๓๔๐ ตรี ตรี ผู้ใด...")
  const nz = (s) => String(s || '').replace(/\s+/g, '');
  const expected = nz(text ? stripHead(text).plain : '');
  if (nz(article.paragraphs.join('')) !== expected) {
    integrityFail.push(`${id}: การจัดวรรคทำให้ข้อความไม่ตรงกับต้นฉบับ`);
  }
}

/** คัดฎีกาให้หลากหลายปี: เอาใหม่สุด 2 + กลาง 1 + เก่า 1 (ถ้ามี) */
function pickDikas(list) {
  if (list.length <= 4) return list;
  const sorted = list.slice().sort((a, b) => b.year - a.year);
  const take = [sorted[0], sorted[1]];
  const mid = sorted[Math.floor(sorted.length / 2)];
  const old = sorted[sorted.length - 1];
  for (const x of [mid, old]) if (x && !take.includes(x)) take.push(x);
  return take;
}

/* ---------- gap check ----------
   กฎการจำแนก:
     • imported  — ช่วงนี้มีมาตราเข้ามาแล้ว
     • complete  — imported และครบตาม expected  → ต้องเป็นแบบนี้ทุกช่วงที่ส่งมอบ
     • partial   — เป็นช่วงแม่ (มีลูกที่ from/to) ยังนำเข้าไม่ครบทั้งช่วง = ปกติ
     • gap       — ช่วงใบ (ไม่มีลูกที่ from/to) แต่เลขมาตราขาด  → ต้องแก้
     • planned   — ยังไม่มีมาตราเลย = roadmap
*/
const haveIds = new Set(articles.map((a) => a.id));
const hasRangeKids = (n) => (n.children || []).some((c) => c.from != null && c.to != null);

const gapReport = [];
for (const r of ranges) {
  const law = r.node.law || r.trail[0]?.law;
  const sufMap = r.node.suffixes || {};
  const expectedIds = [];
  for (let n = r.node.from; n <= r.node.to; n++) {
    expectedIds.push(`${law}:${n}`);
    (sufMap[n] || []).forEach((s) => expectedIds.push(`${law}:${n} ${s}`));
  }
  const missing = expectedIds.filter((x) => !haveIds.has(x));
  const have = expectedIds.length - missing.length;
  const expected = r.node.expected != null ? r.node.expected : expectedIds.length;

  let state;
  if (have === 0) state = r.node.placeholder ? 'planned-placeholder' : 'planned';
  else if (missing.length === 0) state = 'complete';
  else state = hasRangeKids(r.node) ? 'partial' : 'gap';

  gapReport.push({
    node: r.node.id, title: r.node.title, law, kind: r.node.kind,
    from: r.node.from, to: r.node.to,
    expected, have, state,
    missing: missing.map((x) => x.replace(law + ':', '')),
    placeholder: !!r.node.placeholder,
    note: r.node.note || null,
    category: r.node.category || null,
  });
}

/* ---------- emit ---------- */
const header = (name) => `/* ============================================================
   ${name}
   *** ไฟล์นี้สร้างอัตโนมัติโดย tools/build-data.mjs — ห้ามแก้ด้วยมือ ***
   แก้ไขที่: tools/raw/*.json (ตัวบท) หรือ data/annotations/*.json (คำอธิบาย)
   ตัวบท: คัดจาก ThaiDeka (deka.in.th) — วันที่ดึงจริงดูรายมาตราที่ verified_at / checked_at
   ============================================================ */
(function () {
  'use strict';
  const RAW = (window.TLL_RAW = window.TLL_RAW || {});
  RAW.articles = RAW.articles || [];
`;

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// CHUNKS ประกาศไว้ด้านบน (ส่วน "ชุดที่จะเผยแพร่") เพราะต้องใช้คัดกรองตั้งแต่ตอน build

let written = 0;
for (const c of CHUNKS) {
  const list = (byLaw[c.law] || []).filter(c.filter);
  if (!list.length) { console.log(`  [!] ${c.file}: ไม่มีข้อมูล`); continue; }
  const body = list.map((a) => { const o = Object.assign({}, a); delete o._annotated; return '  ' + JSON.stringify(o) + ','; }).join('\n');
  fs.writeFileSync(path.join(OUT, c.file), `${header(c.title)}  RAW.articles.push(\n${body}\n  );\n})();\n`);
  written += list.length;
  console.log(`  ✓ data/laws/${c.file} — ${list.length} มาตรา`);
}

/* ---------- report ---------- */
const annotatedCount = articles.filter((a) => a._annotated).length;
console.log(`\n[build] รวม ${written} มาตรา (${articles.length} ใน raw) | มีคำอธิบายเพิ่มเติมแล้ว ${annotatedCount}`);
console.log(`[build] ฎีกาจริงที่อ้างอิงได้ ${articles.reduce((s, a) => s + a.sources.filter((x) => x.type === 'case').length, 0)} รายการ`);

const ICON = { complete: '✓', gap: '✗', partial: '◐', planned: '·', 'planned-placeholder': '·' };
const show = gapReport.filter((g) => g.state !== 'planned' && g.state !== 'planned-placeholder');
console.log('\n[coverage] ช่วงที่นำเข้าแล้ว:');
for (const g of show) {
  const line = `  ${ICON[g.state]} ${g.title.padEnd(58)} ${String(g.have).padStart(3)}/${String(g.expected).padStart(3)}  ${g.state}`;
  console.log(line + (g.state === 'gap' ? `   ขาด: ${g.missing.slice(0, 12).join(', ')}${g.missing.length > 12 ? ` …(+${g.missing.length - 12})` : ''}` : ''));
}
const planned = gapReport.filter((g) => g.state === 'planned' || g.state === 'planned-placeholder');
console.log(`\n[roadmap] ช่วงที่ยังไม่ได้นำเข้า: ${planned.length} ช่วง`);
planned.forEach((g) => console.log(`  · ${g.title}${g.note ? ' — ' + g.note : ''}`));

const realGaps = show.filter((g) => g.state === 'gap');
if (realGaps.length) { console.log('\n[GAP] มีเลขมาตราขาดหาย:'); realGaps.forEach((g) => console.log(`  - ${g.title}: ${g.missing.join(', ')}`)); }
if (integrityFail.length) {
  console.log('\n[INTEGRITY] การจัดวรรคทำให้ข้อความเพี้ยน:');
  integrityFail.forEach((p) => console.log('  - ' + p));
} else {
  console.log('\n[integrity] ✓ ตรวจสอบแล้วว่าการจัดวรรคทั้ง ' + articles.length + ' มาตราไม่ทำให้ตัวอักษรสูญหายหรือเปลี่ยนแปลง');
}
if (problems.length) { console.log('\n[problems]'); problems.forEach((p) => console.log('  - ' + p)); }
if (notImported.length) {
  console.log(`\n[reserve] ตัวบทที่ scrape เก็บไว้แล้วแต่ยังไม่ประกาศช่วงใน structure: ${notImported.length} มาตรา — คลังสำรอง พร้อมนำเข้า`);
}

// ช่วงวันที่ดึงจริงของมาตราที่ "นำเข้าแล้ว" เท่านั้น (raw ที่ยังเป็นคลังสำรองไม่นับ)
const fetchDates = [...new Set(articles.map((a) => a.verified_at).filter(Boolean))].sort();
const fetchLabel = fetchDates.length > 1
  ? `${fetchDates[0]} ถึง ${fetchDates[fetchDates.length - 1]}`
  : (fetchDates[0] || FETCH_DATE);

fs.writeFileSync(path.join(ROOT, 'tools/build-report.json'), JSON.stringify({
  generated_at: new Date().toISOString(),
  fetch_date: fetchLabel,
  fetch_dates: fetchDates,
  articles: articles.length,
  annotated: annotatedCount,
  cases_total: articles.reduce((s, a) => s + a.sources.filter((x) => x.type === 'case').length, 0),
  coverage: gapReport,
  integrity_failures: integrityFail,
  problems,
  scraped_not_imported: notImported.length,
}, null, 2));

if (CHECK_ONLY) process.exit(realGaps.length === 0 && problems.length === 0 && integrityFail.length === 0 ? 0 : 1);
console.log(`\n[build] เขียน tools/build-report.json แล้ว`);
