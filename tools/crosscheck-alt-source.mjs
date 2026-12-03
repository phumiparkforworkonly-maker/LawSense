#!/usr/bin/env node
/* ============================================================
   crosscheck-alt-source.mjs — เทียบตัวบทใน tools/raw กับแหล่งข้อมูลอิสระ

   ทำไมต้องมี: ตัวบททุกมาตราในโปรเจกต์นี้ดึงมาจาก ThaiDeka (deka.in.th) แหล่งเดียว
   และ `build-data.mjs --check` ตรวจได้แค่ว่า "raw → data/laws ไม่ทำตัวอักษรหาย"
   มันตรวจไม่ได้ว่า raw ตรงกับฉบับราชการหรือไม่ เพราะเราไม่มีแหล่งที่สองมาเทียบ
   (กฤษฎีกาเข้าไม่ได้ — ใบรับรอง TLS เป็น self-signed, ราชกิจจาฯ ตอบ 403)

   ผลคือข้อผิดพลาดของแหล่งข้อมูลหลุดขึ้นเว็บไปได้จริง: เมื่อ 2026-12-03 สคริปต์นี้
   (ตอนยังเป็นสคริปต์ชั่วคราว) พบว่า ม.335 บน production แสดง "ภยันอันตราย"
   "บริการสาธารณ" และ "บูชาสาธารณ" ซึ่งผิดหลักภาษาไทยทั้งสามจุด และต้นตออยู่ใน
   body_text ที่ scrape มา ไม่ใช่บั๊กตอนประกอบวรรค

   แหล่งเทียบ: PyThaiNLP/thai-law (GitHub Releases) — dataset เปิด ดาวน์โหลดได้
   TLS สมบูรณ์ ครอบคลุม ป.พ.พ. เกือบทั้งฉบับ
     ข้อจำกัดที่ต้องรู้ก่อนใช้ผลจากสคริปต์นี้:
       • dataset เป็นข้อมูลปี 2564 (2021) — กฎหมายที่แก้หลังปีนั้นจะล้าสมัย
         (เช่น ป.พ.พ. ม.7 ยังเป็นดอกเบี้ยร้อยละเจ็ดครึ่ง ทั้งที่ฉบับที่ 23 พ.ศ. 2565
         แก้เป็นร้อยละห้าแล้ว) → ข้อต่างอาจแปลว่า dataset เก่า ไม่ใช่ deka ผิด
       • ไม่มีมาตรา ทวิ/ตรี เลย → มาตรากลุ่มนี้จะรายงานเป็น "ไม่มีในแหล่งเทียบ"
       • มีเศษเชิงอรรถฝังในตัวบท เช่น "[15]" "[19]" "[11]" → สคริปต์ตรวจจับและแจ้ง
       • ไม่มีใจความฎีกา ใช้เทียบได้เฉพาะตัวบท

   สคริปต์นี้ "รายงาน" เท่านั้น ไม่แก้ไฟล์ใด ๆ ใน tools/raw — การตัดสินว่าแหล่งไหนถูก
   และการแก้ไข ต้องทำโดยคนและบันทึกไว้ใน tools/CORRECTIONS.md

   ใช้งาน:
     node tools/crosscheck-alt-source.mjs            # ดาวน์โหลด/ใช้ cache แล้วออกรายงาน
     node tools/crosscheck-alt-source.mjs --refresh  # บังคับดาวน์โหลดใหม่
   เอาต์พุต: docs/ALT-SOURCE-DIFFS.md + แสดงสรุปบนจอ
   exit code: 0 เสมอ (เป็นเครื่องมือรายงาน ไม่ใช่ gate ของ build)
   ============================================================ */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const RAW_DIR = path.join(ROOT, 'tools/raw');
const CACHE_DIR = path.join(ROOT, '.cache/alt-source');
const REPORT = path.join(ROOT, 'docs/ALT-SOURCE-DIFFS.md');

const SOURCES = [
  {
    law: 'pc',
    file: 'criminal-datasets.csv',
    url: 'https://github.com/PyThaiNLP/thai-law/releases/download/criminal-csv-v0.1/criminal-datasets.csv',
    release: 'criminal-csv-v0.1 (2021-07-18)',
  },
  {
    law: 'ccc',
    file: 'civil-and-commercial-datasets.csv',
    url: 'https://github.com/PyThaiNLP/thai-law/releases/download/civil-commercial-csv-v0.1/civil-and-commercial-datasets.csv',
    release: 'civil-commercial-csv-v0.1 (2021-07-21)',
  },
];

/* ---------- ดาวน์โหลดพร้อม cache ---------- */
async function ensureCached(src, refresh) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const p = path.join(CACHE_DIR, src.file);
  if (!refresh && fs.existsSync(p)) return p;
  console.log(`[fetch] ${src.url}`);
  const res = await fetch(src.url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status} สำหรับ ${src.url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(p, buf);
  return p;
}

/* ---------- CSV parser ----------
   dataset ของแหล่งเทียบ "ไม่ใช่" CSV ที่ถูกต้อง: criminal-datasets.csv มีเครื่องหมายคำพูด
   ASCII กำพร้า 1 ตัว (แถว intro-1 เปิดด้วย “ แบบไทยแต่ปิดด้วย " แบบ ASCII) ถ้า parse ตาม
   กฎ RFC 4180 ตรง ๆ parser จะค้างในโหมด in-quote แล้วกลืนทั้งไฟล์เป็นแถวเดียว ทำให้
   ป.อ. ทั้ง 410 มาตราถูกรายงานผิดว่า "ไม่มีในแหล่งเทียบ"
   จึงถือว่า `"` เปิด field ได้เฉพาะเมื่ออยู่ต้น field พอดี และปิด field ได้เฉพาะเมื่อตามด้วย
   , หรือจบบรรทัด/จบไฟล์ — นอกนั้นถือว่าเป็นอักขระในข้อความ */
function parseCSV(text) {
  const rows = [];
  let row = [], field = '', inQ = false, atFieldStart = true;
  const endField = () => { row.push(field); field = ''; atFieldStart = true; };
  const endRow = () => { endField(); rows.push(row); row = []; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '\r') continue;
    if (inQ) {
      if (c === '"') {
        const nx = text[i + 1];
        if (nx === '"') { field += '"'; i++; }
        else if (nx === ',' || nx === '\n' || nx === undefined) inQ = false;
        else field += '"';                       // คำพูดกลางข้อความ → อักขระธรรมดา
      } else field += c;
      continue;
    }
    if (c === '"' && atFieldStart) { inQ = true; atFieldStart = false; continue; }
    if (c === ',') { endField(); continue; }
    if (c === '\n') { endRow(); continue; }
    field += c;
    atFieldStart = false;
  }
  if (field.length || row.length) endRow();
  const head = rows.shift().map((h) => h.trim());
  return rows.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

/* ---------- ทำให้ตัวบทสองแหล่งเทียบกันได้ ---------- */
const TH = { '๐': '0', '๑': '1', '๒': '2', '๓': '3', '๔': '4', '๕': '5', '๖': '6', '๗': '7', '๘': '8', '๙': '9' };
function normalize(s) {
  let t = String(s || '').replace(/\u00a0/g, ' ');
  t = [...t].map((c) => TH[c] ?? c).join('');          // เลขไทย → อารบิก
  t = t.replace(/^\s*มาตรา\s*\d+\s*(ทวิ|ตรี|จัตวา)?\s*(\/\d+)?\s*/, '');  // ตัดหัวมาตรา
  t = t.replace(/\s+/g, '');                            // ตัดช่องว่างทั้งหมด
  return t.replace(/["“”]/g, '');                       // ตัดเครื่องหมายคำพูด
}
/** แสดง diff แบบอ่านง่าย: คืนรายการ [ชนิด, ข้อความของ deka, ข้อความของแหล่งเทียบ, บริบท] */
function diffSpans(a, b) {
  // LCS แบบง่ายพอใช้กับข้อความยาวไม่กี่พันตัวอักษร
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (dp[i + 1][j] >= dp[i][j + 1]) {
      const st = i; while (i < n && a[i] !== b[j]) i++;
      out.push(['deka มีเพิ่ม', a.slice(st, i), '', a.slice(Math.max(0, st - 25), st)]);
    } else {
      const st = j; while (j < m && a[i] !== b[j]) j++;
      out.push(['แหล่งเทียบมีเพิ่ม', '', b.slice(st, j), a.slice(Math.max(0, i - 25), i)]);
    }
  }
  if (i < n) out.push(['deka มีเพิ่ม', a.slice(i), '', a.slice(Math.max(0, i - 25), i)]);
  if (j < m) out.push(['แหล่งเทียบมีเพิ่ม', '', b.slice(j), a.slice(Math.max(0, i - 25), i)]);
  return out;
}

/* ---------- main ---------- */
const refresh = process.argv.includes('--refresh');
const published = new Set();   // id ของมาตราที่เผยแพร่บนเว็บจริง (อ่านจาก data/laws)
{
  global.window = {};
  for (const f of fs.readdirSync(path.join(ROOT, 'data/laws'))) {
    vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'data/laws', f), 'utf8'), { filename: f });
  }
  for (const a of (global.window.TLL_RAW?.articles || [])) published.add(`${a.law}:${a.number}${a.suffix ? ' ' + a.suffix : ''}`);
}

const alt = {};       // law -> Map(key -> row)
const meta = [];
for (const src of SOURCES) {
  const p = await ensureCached(src, refresh);
  const bytes = fs.readFileSync(p);
  const rows = parseCSV(bytes.toString('utf8'));
  const map = new Map();
  let junk = 0;
  for (const r of rows) {
    const k = String(r.article || '').trim();
    if (!/^\d+(\/\d+)?$/.test(k)) { junk++; continue; }   // ข้าม intro-N / null / ค่าว่าง
    map.set(k, r);
  }
  alt[src.law] = map;
  meta.push({ ...src, bytes: bytes.length, sha256: crypto.createHash('sha256').update(bytes).digest('hex'), rows: rows.length, usable: map.size, junk });
}

const stats = { same: 0, diffPublished: [], diffReserve: [], absent: [], footnote: [], repealed: [] };
for (const f of fs.readdirSync(RAW_DIR).sort()) {
  if (!f.endsWith('.json')) continue;
  const rec = JSON.parse(fs.readFileSync(path.join(RAW_DIR, f), 'utf8'));
  const law = rec.law_code, num = rec.number, suf = String(rec.suffix || '').trim();
  const id = `${law}:${num}${suf ? ' ' + suf : ''}`;
  const map = alt[law];
  if (!map) continue;

  // dataset ไม่มีมาตรา ทวิ/ตรี; เลขย่อยแบบ 135/1 ใช้ key "135/1"
  const key = ['ทวิ', 'ตรี', 'จัตวา'].includes(suf) ? null : (suf && /^\d+$/.test(suf) ? `${num}/${suf}` : num);
  const row = key ? map.get(key) : null;
  if (!row) { stats.absent.push(id); continue; }

  if (/^true$/i.test(String(row.is_cancelled || '').trim())) stats.repealed.push(id);
  const foot = (String(row.text || '').match(/\[\d+\]/g) || []);
  if (foot.length) stats.footnote.push({ id, marks: [...new Set(foot)].join(' ') });

  const a = normalize(rec.text), b = normalize(row.text);
  if (a === b) { stats.same++; continue; }
  const entry = { id, published: published.has(id), spans: diffSpans(a, b).slice(0, 6) };
  (entry.published ? stats.diffPublished : stats.diffReserve).push(entry);
}

/* ---------- เขียนรายงาน ---------- */
const esc = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const now = new Date().toISOString().slice(0, 10);
const L = [];
L.push('# รายงานเทียบตัวบทกับแหล่งข้อมูลอิสระ', '');
L.push(`สร้างโดย \`tools/crosscheck-alt-source.mjs\` เมื่อ ${now} — **ไฟล์นี้สร้างอัตโนมัติ ห้ามแก้ด้วยมือ**`, '');
L.push('## แหล่งเทียบ', '');
L.push('| กฎหมาย | release | ไฟล์ | ขนาด | sha256 (12 หลักแรก) | แถวที่ใช้ได้ |');
L.push('|---|---|---|---:|---|---:|');
for (const m of meta) L.push(`| ${m.law === 'pc' ? 'ป.อ.' : 'ป.พ.พ.'} | ${m.release} | \`${m.file}\` | ${(m.bytes / 1048576).toFixed(2)} MB | \`${m.sha256.slice(0, 12)}\` | ${m.usable} (ข้าม key ที่ไม่ใช่เลขมาตรา ${m.junk} แถว) |`);
L.push('');
L.push('> **ข้อจำกัดของแหล่งเทียบ** — dataset นี้เป็นข้อมูลปี 2564 (2021) จึงล้าสมัยสำหรับบทบัญญัติที่แก้ไขภายหลัง',
  '> (เช่น ป.พ.พ. ม.7 ยังเป็นดอกเบี้ยร้อยละเจ็ดครึ่ง ทั้งที่ฉบับที่ 23 พ.ศ. 2565 แก้เป็นร้อยละห้าแล้ว) · ไม่มีมาตรา',
  '> ทวิ/ตรี · ไม่มีใจความฎีกา · มีเศษเชิงอรรถฝังในตัวบทบางมาตรา **ข้อต่างจึงไม่ได้แปลว่า deka ผิดเสมอไป**',
  '> ต้องวินิจฉัยทีละรายการ และบันทึกผลไว้ใน `tools/CORRECTIONS.md`', '');
L.push('## สรุป', '');
L.push(`| รายการ | จำนวน |`, `|---|---:|`);
L.push(`| ตัวบทตรงกันทุกตัวอักษร (หลัง normalize) | ${stats.same} |`);
L.push(`| **ต่างกัน และเผยแพร่บนเว็บแล้ว** | **${stats.diffPublished.length}** |`);
L.push(`| ต่างกัน แต่ยังไม่ได้เผยแพร่ (คลังสำรอง) | ${stats.diffReserve.length} |`);
L.push(`| แหล่งเทียบไม่มีมาตรานั้น (ส่วนใหญ่คือ ทวิ/ตรี) | ${stats.absent.length} |`);
L.push(`| แหล่งเทียบมีเศษเชิงอรรถ \`[n]\` ฝังในตัวบท | ${stats.footnote.length} |`);
L.push(`| แหล่งเทียบระบุว่ามาตรานี้ถูกยกเลิก | ${stats.repealed.length} |`);
L.push('');

function table(title, list) {
  L.push(`## ${title}`, '');
  if (!list.length) { L.push('_ไม่มี_', ''); return; }
  L.push('| มาตรา | จุดที่ต่าง (deka ⟷ แหล่งเทียบ) | บริบทใน deka |', '|---|---|---|');
  for (const e of list) {
    const spans = e.spans.map((s) => s[0] === 'deka มีเพิ่ม'
      ? `deka มี \`⟦${esc(s[1])}⟧\` เกินมา`
      : `deka ขาด \`⟦${esc(s[2])}⟧\``).join(' · ') || '(ต่างที่การจัดรูปแบบ)';
    L.push(`| \`${e.id}\` | ${spans} | ${esc((e.spans[0]?.[3] || '').slice(-24))}… |`);
  }
  L.push('');
}
table('ต่างกัน และเผยแพร่บนเว็บแล้ว (ต้องวินิจฉัยก่อนอย่างอื่น)', stats.diffPublished);
table('ต่างกัน แต่ยังไม่ได้เผยแพร่', stats.diffReserve);

if (stats.footnote.length) {
  L.push('## เศษเชิงอรรถในตัวบทของแหล่งเทียบ', '',
    'อย่าคัดลอกข้อความเหล่านี้มาใช้ — เป็น artifact จากการ scrape ของ dataset เอง', '',
    ...stats.footnote.map((x) => `- \`${x.id}\` → ${x.marks}`), '');
}
if (stats.absent.length) {
  L.push('## มาตราที่ไม่มีในแหล่งเทียบ', '',
    'ส่วนใหญ่เป็นมาตรา ทวิ/ตรี ซึ่ง dataset นี้ไม่มีเลย จึงใช้ตรวจมาตรากลุ่มนั้นไม่ได้', '',
    '`' + stats.absent.join('`, `') + '`', '');
}
L.push('## วิธีใช้รายงานนี้', '',
  '1. เริ่มจากตาราง "เผยแพร่บนเว็บแล้ว" เพราะเป็นสิ่งที่ผู้อ่านเห็นอยู่จริง',
  '2. สำหรับแต่ละรายการ ตัดสินว่าแหล่งไหนถูก โดยอาศัย (ก) หลักภาษาไทย/ศัพท์กฎหมาย (ข) แหล่งที่สาม',
  '   (ค) ใจความฎีกาใน `tools/raw` ที่มักสะกดศัพท์กฎหมายถูกต้อง และ (ง) อายุของข้อมูล',
  '3. ถ้าตัดสินว่า `tools/raw` ผิด ให้แก้และบันทึกลง `tools/CORRECTIONS.md` พร้อมเหตุผลและหลักฐาน',
  '   แล้วรัน `node tools/build-data.mjs` ใหม่ — **ห้ามแก้ตัวบทโดยไม่มีบันทึก**',
  '4. ถ้าตัดสินว่า dataset เก่า/ผิด ไม่ต้องทำอะไร แต่น่าจะจดไว้ใน CORRECTIONS.md ว่าตรวจแล้ว', '');

fs.writeFileSync(REPORT, L.join('\n'));
console.log(`\n[crosscheck] ตัวบทตรงกัน ${stats.same} · ต่างกัน ${stats.diffPublished.length + stats.diffReserve.length} (เผยแพร่แล้ว ${stats.diffPublished.length}) · แหล่งเทียบไม่มี ${stats.absent.length}`);
console.log(`[crosscheck] รายงาน → ${path.relative(ROOT, REPORT)}`);
if (stats.diffPublished.length) {
  console.log('[crosscheck] มาตราที่เผยแพร่แล้วและตัวบทต่างจากแหล่งเทียบ:');
  for (const e of stats.diffPublished) console.log('   • ' + e.id);
}
