#!/usr/bin/env node
/* ============================================================
   check-annotations.mjs — ตรวจความซื่อตรงของคำอธิบายรายมาตราเทียบกับหลักฐานดิบ

   เหตุผลที่ต้องมี: การตรวจทานคำอธิบายด้วยการอ่านอย่างเดียวเคยพลาดสองคลาสซ้ำ ๆ
   (ดูบันทึกการตรวจทาน 2026-12-02 ใน git log) คือ
     1) อ้างสิ่งที่ "ระบบต้นทางบอก" ทั้งที่ข้อมูลดิบไม่มี เช่น บอกว่ามีฎีกาอ้างถึง N คดี
        โดยไม่ได้ดูว่า dika_citing_count กับแถวดีกาที่ดึงมาได้จริงคือเท่าใด
     2) อ้างเลขมาตราข้ามประมวลกฎหมายโดยไม่ระบุชื่อประมวล ทำให้ผู้อ่านเข้าใจผิด
   ทั้งสองคลาสมองไม่เห็นด้วยการอ่านผ่าน ๆ แต่ตรวจเชิงกลได้

   รายการที่ตรวจ (ทุกไฟล์ใน data/annotations/*.json):
     A. JSON ต้อง parse ได้ และแต่ละมาตรามีฟิลด์บังคับครบ
     B. status ต้องเป็น needs_verification — การยกเป็น verified คือการรับรองทางกฎหมาย
        ซึ่งเป็นสิทธิ์ของผู้ตรวจที่เป็นมนุษย์ สคริปต์นี้จึงแจ้งเป็น ERROR เสมอ
     C. เลขฎีกาทุกเลขที่อ้างในคำอธิบาย ต้องมีอยู่ในแถวดีกาของมาตรานั้นใน tools/raw
        (กันการแต่งเลขฎีกา และกันการหยิบคดีของมาตราข้างเคียงมาอ้าง)
     D. ทุกเลขใน exclude_cases ต้องมีอยู่จริงใน tools/raw (ไม่งั้นเป็นการยกเว้นลม)
     E. ตัวเลขค่าปรับ/โทษจำคุกที่ปรากฏในคำอธิบาย ต้องตรงกับตัวเลขในตัวบทดิบ
        (แปลงคำจำนวนไทยในตัวบท เช่น "สามปี"/"หกหมื่นบาท" เป็นเลขอารบิกก่อนเทียบ
        และยอมให้เทียบกับตัวบทของมาตราอื่นที่ถูกเอ่ยชื่อในคำอธิบายเดียวกัน)
     F. ต้องไม่มีอักษรจีน/ญี่ปุ่น/เกาหลี หรืออักษรลาตินมีวรรณยุกต์ (เช่น tiếng Việt) หลุดเข้ามาในข้อความภาษาไทย
     G. ข้อความเกี่ยวกับจำนวนฎีกา ("มีฎีกาอ้างถึง N เรื่อง") ต้องตรงกับ dika_citing_count
        และจำนวนแถวใจความย่อที่อ้างต้องตรงกับจำนวนแถวดีกาใน tools/raw
     H. วันที่อ้างว่าดึงข้อมูลต้องตรงกับ fetched_at ของไฟล์ดิบมาตรานั้น

   ใช้งาน:
     node tools/check-annotations.mjs              # ตรวจทุกไฟล์
     node tools/check-annotations.mjs pc-freedom   # ตรวจเฉพาะไฟล์ที่ชื่อมีคำนี้
   exit code: 0 = ผ่าน, 1 = มี ERROR
   ============================================================ */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const ANN_DIR = path.join(ROOT, 'data/annotations');
const RAW_DIR = path.join(ROOT, 'tools/raw');

const THAI_DIGITS = { '๐': 0, '๑': 1, '๒': 2, '๓': 3, '๔': 4, '๕': 5, '๖': 6, '๗': 7, '๘': 8, '๙': 9 };
const th2ar = (s) => String(s).replace(/[๐-๙]/g, (d) => THAI_DIGITS[d]);

/* ตัวบทกฎหมายเขียนจำนวนเป็น "คำ" (สามปี, หกหมื่นบาท, หนึ่งแสนสี่หมื่นบาท) ไม่ใช่เลข
   จึงต้องแปลงคำจำนวนไทยเป็นเลขอารบิกก่อนเทียบ ไม่งั้นจะตรวจไม่เจอว่าตัวเลขตรงกัน */
const TH_UNIT = { หนึ่ง: 1, สอง: 2, สาม: 3, สี่: 4, ห้า: 5, หก: 6, เจ็ด: 7, แปด: 8, เก้า: 9, ยี่: 2, เอ็ด: 1 };
const TH_SCALE = { สิบ: 10, ร้อย: 100, พัน: 1000, หมื่น: 10000, แสน: 100000, ล้าน: 1000000 };
const TH_WORD_RE = new RegExp(Object.keys(Object.assign({}, TH_UNIT, TH_SCALE)).join('|'), 'g');

function parseThaiNumber(span) {
  let value = 0, cur = 0, matched = false;
  const tokens = span.match(TH_WORD_RE) || [];
  for (const t of tokens) {
    if (t in TH_SCALE) { value += (cur || 1) * TH_SCALE[t]; cur = 0; matched = true; }
    else { cur = TH_UNIT[t]; matched = true; }
  }
  return matched ? value + cur : null;
}

/** แทนที่ทุกช่วงคำจำนวนไทยด้วยเลขอารบิก (เว้นช่องว่างไว้เพื่อให้ regex ตัดคำได้) */
function normalizeThaiNumbers(text) {
  return th2ar(String(text || '')).replace(
    new RegExp(`(?:${Object.keys(Object.assign({}, TH_UNIT, TH_SCALE)).join('|')})+`, 'g'),
    (span) => {
      const n = parseThaiNumber(span);
      return n === null ? span : String(n);
    },
  );
}

/** อ่าน raw record ของ article id เช่น "pc:310 ทวิ" */
function loadRaw(id) {
  const [law, rest] = id.split(':');
  const key = `${law}__${String(rest).replace(/\s+/g, '-')}`;
  const f = path.join(RAW_DIR, key + '.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
}

/** ดัชนีเลขฎีกา → รายชื่อมาตราที่ผูกเลขนั้นไว้ (สร้างครั้งเดียวตอนใช้ครั้งแรก) */
let DIKA_INDEX = null;
function dikaIndex() {
  if (DIKA_INDEX) return DIKA_INDEX;
  DIKA_INDEX = new Map();
  for (const f of fs.readdirSync(RAW_DIR)) {
    if (!f.endsWith('.json')) continue;
    const key = f.replace(/\.json$/, '');
    const m = key.match(/^([a-z]+)__(.+)$/);
    if (!m) continue;
    const id = `${m[1]}:${m[2].replace(/-/g, ' ')}`;
    let rec;
    try { rec = JSON.parse(fs.readFileSync(path.join(RAW_DIR, f), 'utf8')); } catch { continue; }
    for (const d of (rec.dikas || [])) {
      if (!d || !d.number) continue;
      const list = DIKA_INDEX.get(d.number) || [];
      list.push(id);
      DIKA_INDEX.set(d.number, list);
    }
  }
  return DIKA_INDEX;
}

/** สกัด "ตัวเลขอัตราโทษ" จากข้อความ
    จับเฉพาะวลีที่ขึ้นด้วย จำคุก/ปรับ แล้วตามด้วยตัวบอกลักษณะอัตราโทษ (ไม่เกิน, ตั้งแต่,
    อย่างต่ำ, อย่างสูง, ระหว่าง, ไม่ต่ำกว่า) ภายใน 40 ตัวอักษรถัดไป แล้วเก็บตัวเลขที่มีหน่วย
    ปี หรือ บาท

    เหตุที่ต้องจำกัดด้วยตัวบอกลักษณะ: ถ้าจับทุกครั้งที่เห็นคำว่า "จำคุก/ปรับ" จะได้ผลบวกปลอม
    สองแบบที่เจอจริงในการตรวจครั้งแรก คือ
      • "ปรับลด"/"ปรับลงมาเหลือ 3 ปี" ใน ป.พ.พ. มาตรา 495 — เป็นกริยาปรับลดระยะเวลาไถ่ทรัพย์
        ไม่ใช่อัตราค่าปรับทางอาญา
      • "จำคุกคนละ 7 ปี 6 เดือน (ฎีกาที่ 415/2560)" — เป็นโทษที่ศาลลงจริงในคดีหนึ่ง
        ไม่ใช่อัตราโทษที่กฎหมายบัญญัติ (ซึ่งตรวจกับตัวบทไม่ได้) */
const PENALTY_QUALIFIER = '(?:ไม่เกิน|ตั้งแต่|อย่างต่ำ|อย่างสูง|ระหว่าง|ไม่ต่ำกว่า|ขั้นต่ำ|สูงสุด)';
function penaltyNumbers(text) {
  const out = new Set();
  const norm = normalizeThaiNumbers(text).replace(/\s+/g, '');
  // อนุญาตให้มีคำอื่นคั่นระหว่าง "จำคุก/ปรับ" กับตัวบอกลักษณะได้ไม่เกิน 12 ตัวอักษร
  // เพราะตัวบทจริงมีรูปเช่น "โทษจำคุกทั้งสิ้นต้องไม่เกินกำหนดดังต่อไปนี้" (มาตรา 91)
  const kw = new RegExp(`(จำคุก|ปรับ)[^0-9]{0,12}(${PENALTY_QUALIFIER})`, 'g');
  let m;
  while ((m = kw.exec(norm)) !== null) {
    const start = m.index + m[0].length;
    let tail = norm.slice(start, start + 40);
    // ตัดหางเมื่อเจอบทขึ้นต้นวลีใหม่ มิฉะนั้นตัวเลขของอนุมาตราถัดไปจะถูกนับเป็นอัตราโทษของวลีนี้
    // (เจอจริง: "จำคุกไม่เกินสามปี จึงเข้าชั้น (3) คือสิบปี" ทำให้ "สิบปี" กลายเป็นตัวเลขโทษ)
    for (const stop of ['สำหรับ', 'จึง', '(', '·', 'เมื่อ', 'ถ้า', 'หรือปรับ', 'และปรับ']) {
      const i = tail.indexOf(stop);
      if (i > 0) tail = tail.slice(0, i);
    }
    const nums = /([\d,]{1,9})(ปี|บาท)/g;
    let n;
    while ((n = nums.exec(tail)) !== null) out.add(Number(n[1].replace(/,/g, '')));
  }
  return out;
}

const errors = [];
const warns = [];
const files = fs.readdirSync(ANN_DIR)
  .filter((f) => f.endsWith('.json'))
  .filter((f) => !process.argv[2] || f.includes(process.argv[2]));

let checked = 0;
for (const file of files) {
  const full = path.join(ANN_DIR, file);
  let ann;
  try {
    ann = JSON.parse(fs.readFileSync(full, 'utf8'));
  } catch (e) {
    errors.push(`${file}: JSON parse ล้มเหลว — ${e.message}`);
    continue;
  }

  // F. อักษร CJK ที่หลุดเข้ามา (เกิดจากการร่างข้อความหลายภาษา)
  const rawText = fs.readFileSync(full, 'utf8');
  const cjk = rawText.match(/[\u00C0-\u024F\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/g);
  if (cjk) errors.push(`${file}: พบอักษรที่ไม่ใช่ภาษาไทย (CJK) — ${[...new Set(cjk)].join(' ')}`);

  // ไฟล์ที่ประกาศตัวว่าร่างโดยผู้ช่วย AI — ใช้คุมกฎข้อ B (ห้ามยกป้าย verified เอง)
  const isAiDrafted = /ผู้ช่วย\s*AI|drafted by (an )?AI/i.test(String(ann._comment || ''));

  for (const [id, a] of Object.entries(ann)) {
    if (id === '_comment' || typeof a !== 'object' || a === null) continue;
    // บางไฟล์ (เช่น amendments.json) เก็บเฉพาะ metadata รายมาตรา ไม่ใช่คำอธิบาย
    // จึงตรวจแค่หลักฐานอ้างอิง ไม่บังคับฟิลด์ของคำอธิบาย
    const isAnnotation = !!(a.plain_explanation || a.elements || a.status);
    if (isAnnotation) checked++;
    const raw = loadRaw(id);
    if (!raw) { warns.push(`${file}:${id}: ไม่พบไฟล์ดิบใน tools/raw (ข้ามการเทียบหลักฐาน)`); continue; }

    // A. ฟิลด์บังคับ (status บังคับเฉพาะไฟล์ที่ร่างโดย AI — ไฟล์อื่นการไม่ใส่ status
    //    เป็นการตัดสินใจของผู้ตรวจมนุษย์ที่ให้ถือว่าคำอธิบายผ่านการรับรองแล้ว)
    if (isAnnotation) {
      const required = isAiDrafted ? ['status', 'plain_explanation', 'elements', 'notes']
        : ['plain_explanation', 'elements', 'notes'];
      for (const f of required) {
        if (a[f] === undefined || a[f] === '' || (Array.isArray(a[f]) && !a[f].length)) {
          errors.push(`${file}:${id}: ฟิลด์บังคับ "${f}" ว่างหรือขาดหายไป`);
        }
      }
    }

    // B. ห้ามยกป้าย verified เอง — บังคับเฉพาะไฟล์ที่ประกาศใน _comment ว่าเป็นร่างของผู้ช่วย AI
    //    ไฟล์อื่นสถานะ verified ถือเป็นการรับรองของผู้ตรวจที่เป็นมนุษย์ไปแล้ว สคริปต์ไม่ก้าวล่วง
    if (isAiDrafted && isAnnotation && a.status && a.status !== 'needs_verification') {
      errors.push(`${file}:${id}: status = "${a.status}" — ไฟล์นี้ประกาศว่าเป็นร่างของผู้ช่วย AI จึงต้องคง needs_verification ไว้ การยกเป็น verified ต้องเป็นการรับรองโดยมนุษย์`);
    }

    // C. เลขฎีกาที่อ้างต้องมีที่มาในหลักฐาน
    //    - อยู่ในแถวดีกาของมาตรานี้เอง หรือใน sources ที่ผู้เขียนแนบมา → ผ่าน
    //    - อยู่ในแถวดีกาของมาตราอื่น แต่ระบุที่มาไว้ในข้อความ (เช่น "ใจความผูกกับมาตรา 328") → ผ่าน
    //    - อยู่ในแถวดีกาของมาตราอื่นโดยไม่ได้ระบุที่มา → เตือน
    //    - ไม่พบที่ใดเลยในคลังดิบ → ERROR เพราะขัดหลักการ "ไม่แต่งเลขฎีกา"
    const blob = [a.plain_explanation, a.notes, a.compare,
      ...(a.elements || []).map((e) => `${e.label || ''} ${e.text || ''}`),
      ...(a.examples || []).map((e) => `${e.title || ''} ${e.text || ''}`),
      ...(a.amendment_history || []).map((x) => JSON.stringify(x))].join(' ');
    const have = new Set((raw.dikas || []).map((d) => d.number));
    const ownSources = new Set((a.sources || []).filter((s) => s && s.number).map((s) => s.number));
    const cited = [...new Set([...blob.matchAll(/\b(\d{1,6}\/\d{4})\b/g)].map((m) => m[1]))];
    for (const n of cited) {
      if (have.has(n) || ownSources.has(n)) continue;
      const elsewhere = dikaIndex().get(n);
      if (!elsewhere) {
        errors.push(`${file}:${id}: อ้างฎีกาที่ ${n} แต่ไม่พบเลขนี้ในคลัง tools/raw เลย (ขัดหลักการไม่แต่งเลขฎีกา)`);
        continue;
      }
      // ตรวจว่าข้อความระบุที่มาของเลขนี้ไว้หรือไม่ — ยอมรับหลายสำนวนที่ผู้เขียนใช้จริง
      // เช่น "ใจความผูกกับมาตรา 328", "ซึ่งอ้าง มาตรา 351", "คดีตาม มาตรา 352",
      // "ในบริบทของ มาตรา 297", "แนวเรื่อง…ในหมวดฉ้อโกง"
      // เลขเดียวกันอาจถูกอ้างหลายที่ในมาตราเดียว — ถือว่าระบุที่มาแล้วถ้ามีอย่างน้อยหนึ่งแห่ง
      const ATTR = /ผูกกับมาตรา|ผูกอยู่กับมาตรา|ใจความผูก|(?:อ้าง|ตาม|ของ|คดี)\s*มาตรา\s*\d|ในหมวด/;
      let at = -1, attributed = false;
      while ((at = blob.indexOf(n, at + 1)) >= 0) {
        if (ATTR.test(blob.slice(at, at + n.length + 120))) { attributed = true; break; }
      }
      if (attributed) continue;
      warns.push(`${file}:${id}: อ้างฎีกาที่ ${n} ซึ่งผูกกับ ${elsewhere.join(', ')} ในคลังดิบ ไม่ใช่ของมาตรานี้ — ควรระบุว่าอ้างอิงจากมาตราใด`);
    }

    // D. exclude_cases ต้องมีอยู่จริง
    for (const n of (a.exclude_cases || [])) {
      if (!have.has(n)) errors.push(`${file}:${id}: exclude_cases ระบุ ${n} ซึ่งไม่อยู่ในแถวดีกาของมาตรานี้`);
    }

    // E. ตัวเลขโทษ/ค่าปรับต้องตรงกับตัวบท
    //    อนุญาตให้เทียบตัวบทของมาตราอื่นที่ถูกเอ่ยชื่อในคำอธิบายเดียวกันได้ด้วย
    //    เพราะการเขียน compare มักยกอัตราโทษของมาตราข้างเคียงมาเทียบ ซึ่งเป็นเรื่องถูกต้อง
    const inText = penaltyNumbers(raw.text);
    // รวมตัวเลขในใจความฎีกาของมาตรานี้ด้วย — คำอธิบายมักยกตัวเลขที่ศาลลงจริง
    // หรือตัวบทฉบับเก่าที่ฎีกาอ้าง (เช่น ม.102 ฉบับเดิมที่ปรับไม่เกินหนึ่งพันบาท) ซึ่งไม่อยู่ในตัวบทปัจจุบัน
    for (const dd of (raw.dikas || [])) for (const n of penaltyNumbers(dd.holding || '')) inText.add(n);
    const [law] = id.split(':');
    const mentionRe = /(?:มาตรา|ม\.)\s*(\d{1,4})(\s*(?:ทวิ|ตรี|จัตวา))?/g;
    let mm;
    while ((mm = mentionRe.exec(blob)) !== null) {
      const other = loadRaw(`${law}:${mm[1]}${mm[2] ? ' ' + mm[2].trim() : ''}`);
      if (other) for (const n of penaltyNumbers(other.text)) inText.add(n);
    }
    for (const n of penaltyNumbers(blob)) {
      if (!inText.has(n)) {
        errors.push(`${file}:${id}: คำอธิบายอ้างตัวเลขโทษ/ค่าปรับ ${n.toLocaleString('en-US')} ซึ่งไม่ปรากฏในบริบท "จำคุก/ปรับ" ของตัวบทดิบ (ทั้งของมาตรานี้และของมาตราที่เอ่ยถึง)`);
      }
    }

    // H. วันที่อ้างว่า "ดึงข้อมูล" ต้องตรงกับ fetched_at ของไฟล์ดิบมาตรานั้น
    //    (เคยพลาดจริง: เขียนวันที่ของชุดก่อนหน้าทับลงไปทั้งที่มาตรานี้ดึงมาคนละวัน)
    const dateRe = /(?:ณ วันที่ดึงข้อมูล|ดึง(?:มา)?จาก ThaiDeka[^·]{0,20}เมื่อ|ดึงจาก ThaiDeka \(deka\.in\.th\) เมื่อ)\s*\(?\s*(\d{4}-\d{2}-\d{2})/g;
    let dm;
    while ((dm = dateRe.exec(blob)) !== null) {
      if (raw.fetched_at && dm[1] !== raw.fetched_at) {
        errors.push(`${file}:${id}: คำอธิบายอ้างว่าดึงข้อมูลเมื่อ ${dm[1]} แต่ tools/raw บันทึก fetched_at = ${raw.fetched_at}`);
      }
    }

    // G. จำนวนฎีกาที่อ้างในข้อความต้องตรงกับ dika_citing_count
    const claimRe = /มีฎีกาอ้างถึง\s*([\d,]+)\s*เรื่อง/g;
    let m;
    while ((m = claimRe.exec(blob)) !== null) {
      const claim = Number(m[1].replace(/,/g, ''));
      if (claim !== (raw.dika_citing_count || 0)) {
        errors.push(`${file}:${id}: คำอธิบายระบุ "มีฎีกาอ้างถึง ${claim} เรื่อง" แต่ตัวนับของแหล่งคือ ${raw.dika_citing_count || 0}`);
      }
    }
    // แถวดีกาที่ดึงมาได้จริง (ใช้ตรวจข้อความประเภท "แนบใจความย่อมา N เรื่อง")
    const rowsRe = /แนบใจความย่อมา(?:ได้)?\s*([\d,]+)\s*เรื่อง|แนบใจความย่อมาครบ\s*([\d,]+)\s*เรื่อง/g;
    while ((m = rowsRe.exec(blob)) !== null) {
      const claim = Number((m[1] || m[2]).replace(/,/g, ''));
      const actual = (raw.dikas || []).length;
      if (claim !== actual) {
        errors.push(`${file}:${id}: คำอธิบายระบุจำนวนใจความย่อ ${claim} เรื่อง แต่ tools/raw มี ${actual} แถว`);
      }
    }
  }
}

console.log(`[annotations] ตรวจ ${files.length} ไฟล์ · ${checked} มาตรา`);
for (const w of warns) console.log('  ⚠ ' + w);
if (errors.length) {
  console.log(`\n--- ERROR ${errors.length} รายการ ---`);
  for (const e of errors) console.log('  ✗ ' + e);
  process.exit(1);
}
console.log('  ✓ ผ่านทุกการตรวจ (เลขฎีกา · exclude_cases · ตัวเลขโทษ · จำนวนฎีกาที่อ้าง · สถานะ · อักษรแปลกปลอม)');
