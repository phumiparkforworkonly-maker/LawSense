#!/usr/bin/env node
/**
 * scrape.mjs — ดึงตัวบทกฎหมาย + รายชื่อคำพิพากษาฎีกา จาก deka.in.th (ThaiDeka)
 *
 * ThaiDeka ฝังตัวบทไว้ใน attribute  x-data="readerToolbar({ segments: JSON.parse('...') })"
 * ซึ่งเป็นตัวบทฉบับรวมแก้ไขล่าสุด (เลขไทย) — เราแกะจากตรงนั้น ไม่ต้องพึ่ง HTML ส่วนอื่น
 *
 * ใช้งาน:
 *   node tools/scrape.mjs                    # ดึงทุกรายการใน tools/target_urls.txt
 *   node tools/scrape.mjs --no-dekas         # ข้ามหน้าฎีกา
 *   node tools/scrape.mjs --only 420,453     # ดึงเฉพาะบางมาตรา
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RAW_DIR = path.join(__dirname, 'raw');
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 ThaiLawLab/1.0 (research)';

const args = process.argv.slice(2);
const WITH_DEKAS = !args.includes('--no-dekas');
const onlyIdx = args.indexOf('--only');
const ONLY = onlyIdx >= 0 ? new Set(args[onlyIdx + 1].split(',').map((s) => s.trim())) : null;

const LAW_NAME = { pc: 'ประมวลกฎหมายอาญา', ccc: 'ประมวลกฎหมายแพ่งและพาณิชย์', ccp: 'ประมวลกฎหมายวิธีพิจารณาความแพ่ง', cpc: 'ประมวลกฎหมายวิธีพิจารณาความอาญา' };

fs.mkdirSync(RAW_DIR, { recursive: true });

/* ---------- helpers ---------- */

const decodeEntities = (s) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
   .replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

const stripTags = (s) => decodeEntities(s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')).trim();

/** แปลง JS string literal (ที่มี \u0022 ฯลฯ) ให้เป็นข้อความจริง */
function unescapeJsString(s) {
  return s
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\x([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t')
    .replace(/\\(['"\\])/g, '$1');
}

const WAIT = { v: 0 };   // global backoff gate so all workers slow down together on 429
// 401/403 แปลว่าแหล่งข้อมูลปฏิเสธเรา (มักเป็น IP/WAF block) — การยิงซ้ำมีแต่จะทำให้บล็อกนานขึ้น
// จึงหยุดทั้งกองทันทีแทนที่จะ retry ต่อ URL ตามปกติ (บทเรียนจากการรัน 2026-12-02:
// script เดิมยิงซ้ำ 6 ครั้งต่อ URL ไปเรื่อย ๆ เกือบ 100 URL หลังโดนบล็อกแล้ว)
const BLOCKED = { v: false };

async function get(url, tries = 6) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    if (WAIT.v > Date.now()) await new Promise((r) => setTimeout(r, WAIT.v - Date.now()));
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 30000);
      const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'th-TH,th;q=0.9' }, signal: ctl.signal });
      clearTimeout(t);
      if (res.status === 404) return { status: 404, html: '' };
      if (res.status === 401 || res.status === 403) {
        BLOCKED.v = true;
        const e = new Error('HTTP ' + res.status + ' — แหล่งข้อมูลปฏิเสธการเข้าถึง หยุดทั้งกอง');
        e.fatal = true;
        throw e;
      }
      if (res.status === 429 || res.status >= 500) {
        // เคารพ Retry-Header ถ้ามี แล้วหน่วงทั้งกอง
        const ra = Number(res.headers.get('retry-after'));
        const wait = Math.max(isFinite(ra) && ra > 0 ? ra * 1000 : 0, 6000 * (i + 1));
        WAIT.v = Math.max(WAIT.v, Date.now() + wait);
        throw new Error('HTTP ' + res.status + ' (wait ' + Math.round(wait / 1000) + 's)');
      }
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return { status: res.status, html: await res.text() };
    } catch (e) {
      lastErr = e;
      if (e && e.fatal) throw e;              // บล็อกแล้ว — อย่าเสียเวลายิงซ้ำ
      await new Promise((r) => setTimeout(r, 600 * (i + 1)));
    }
  }
  throw lastErr;
}

/* ---------- extractors ---------- */

function extractArticle(html, url) {
  const out = { url, fetched_at: new Date().toISOString().slice(0, 10), ok: false };

  const segMatch = html.match(/segments:\s*JSON\.parse\('((?:[^'\\]|\\.)*)'\)/);
  if (segMatch) {
    try {
      const segs = JSON.parse(unescapeJsString(segMatch[1]));
      out.segments = segs;
      out.text = segs.filter((s) => s.role === 'body').map((s) => s.text).join('\n').trim();
      out.label = segs.filter((s) => s.role === 'title').map((s) => s.text).join(' ').trim();
      if (out.text) out.ok = true;
    } catch { /* fall through */ }
  }

  const title = html.match(/<title>([\s\S]*?)<\/title>/);
  out.page_title = title ? decodeEntities(title[1]).replace(/\s*\|\s*ThaiDeka\s*$/, '').trim() : null;

  const desc = html.match(/<meta name="description" content="([\s\S]*?)">/);
  out.meta_description = desc ? decodeEntities(desc[1]).trim() : null;

  const eff = html.match(/บังคับใช้\s*พ\.ศ\.\s*([0-9๐-๙]{4})/);
  out.in_force_since = eff ? eff[1] : null;

  const dekCount = html.match(/([\d,]+)\s*ฎีกาอ้างถึง/);
  out.dika_citing_count = dekCount ? Number(dekCount[1].replace(/,/g, '')) : 0;

  out.topics = [...html.matchAll(/href="https:\/\/deka\.in\.th\/topics\/([a-z0-9-]+)"[^>]*class="browse-chip"[^>]*>([^<]+)</g)]
    .map((m) => ({ slug: m[1], label: decodeEntities(m[2]).trim() }));

  const prev = html.match(/href="(https:\/\/deka\.in\.th\/laws\/[a-z]+\/[^"]+)"\s+class="page-head-btn"\s+rel="prev"/);
  const next = html.match(/href="(https:\/\/deka\.in\.th\/laws\/[a-z]+\/[^"]+)"\s+class="page-head-btn"\s+rel="next"/);
  out.prev_url = prev ? prev[1] : null;
  out.next_url = next ? next[1] : null;

  // หัวข้อย่อยของลักษณะ/หมวด (breadcrumb ของ ThaiDeka) — เก็บข้อความดิบไว้ใช้จัดโครงสร้าง
  const crumbs = [...html.matchAll(/class="[^"]*crumb[^"]*"[^>]*>([\s\S]{0,200}?)</g)].map((m) => stripTags(m[1])).filter(Boolean);
  out.crumbs = crumbs.slice(0, 10);

  // ข้อความส่วนอื่นของหน้า (ใช้ค้นหายกเลิก/แก้ไข) ตัด nav ออก
  const bodyOnly = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ');
  out.body_text = stripTags(bodyOnly).slice(0, 6000);
  out.repealed = /ยกเลิก/.test(out.body_text) && !out.ok;

  return out;
}

function extractDikas(html) {
  const rows = [];
  const re = /<a href="https:\/\/deka\.in\.th\/deka\/(\d{4})-(\d+)"[^>]*class="result-row">([\s\S]*?)<\/a>/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    const [, year, num, inner] = m;
    const kindM = inner.match(/class="result-num[^"]*"\s+title="([^"]*)"/);
    const txtM = inner.match(/class="result-row-text"[^>]*>([\s\S]*?)<\/p>/);
    rows.push({
      number: `${num}/${year}`,
      year: Number(year),
      kind: kindM ? decodeEntities(kindM[1]).trim() : 'คำพิพากษาศาลฎีกา',
      url: `https://deka.in.th/deka/${year}-${num}`,
      holding: txtM ? stripTags(txtM[1]).slice(0, 400) : '',
    });
  }
  return rows;
}

/* ---------- main ---------- */

const urls = fs.readFileSync(path.join(__dirname, 'target_urls.txt'), 'utf8')
  .split('\n').map((s) => s.trim()).filter(Boolean);

const jobs = [];
for (const url of urls) {
  const m = url.match(/\/laws\/([a-z]+)\/(.+)$/);
  if (!m) continue;
  const code = m[1];
  const raw = decodeURIComponent(m[2]);
  const nm = raw.match(/^(\d+)(?:\s+(.+))?$/);
  if (!nm) continue;
  const number = nm[1];
  const suffix = nm[2] || '';
  if (ONLY && !ONLY.has(number) && !ONLY.has(raw)) continue;
  jobs.push({ url, code, raw, number, suffix, key: `${code}__${raw.replace(/\s+/g, '-')}` });
}

console.log(`[scrape] ${jobs.length} มาตรา | dekas=${WITH_DEKAS ? 'yes' : 'no'}`);

const CONCURRENCY = 2;
let done = 0, failed = 0;
const queue = [...jobs];

async function worker() {
  while (queue.length && !BLOCKED.v) {
    const job = queue.shift();
    const file = path.join(RAW_DIR, job.key + '.json');
    if (fs.existsSync(file)) { done++; continue; }
    try {
      const { html, status } = await get(job.url);
      if (status === 404) throw new Error('404');
      const rec = extractArticle(html, job.url);
      rec.law_code = job.code;
      rec.law_name = LAW_NAME[job.code] || job.code;
      rec.number = job.number;
      rec.suffix = job.suffix;
      if (WITH_DEKAS && rec.ok) {
        try {
          const d = await get(job.url + '/dekas');
          rec.dikas = d.status === 200 ? extractDikas(d.html).slice(0, 14) : [];
        } catch (e) { if (e && e.fatal) throw e; rec.dikas = []; }
      } else rec.dikas = [];
      fs.writeFileSync(file, JSON.stringify(rec, null, 1));
      done++;
      if (!rec.ok) { failed++; console.log(`  [!] ไม่มีตัวบท: ${job.raw}`); }
      if (done % 10 === 0) console.log(`  ... ${done}/${jobs.length}`);
    } catch (e) {
      failed++; done++;
      console.log(`  [x] ${job.raw}: ${e.message}`);
    }
    await new Promise((r) => setTimeout(r, 900));
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, worker));
if (BLOCKED.v) {
  console.log(`[scrape] หยุดกลางคัน — แหล่งข้อมูลตอบ 401/403 (น่าจะบล็อก IP) · ผ่านไป ${done}/${jobs.length} · เหลือค้าง ${queue.length} รายการ`);
  console.log('[scrape] อย่าเพิ่งรันซ้ำทันที — รอสัก 24-48 ชม. แล้วยิง request เดียวก่อน (curl -sS -o /dev/null -w "%{http_code}" https://deka.in.th/) ว่าหายบล็อกหรือยัง');
  console.log('[scrape] ไฟล์ที่ดึงสำเร็จแล้วถูกบันทึกไว้ครบ และรันซ้ำจะข้ามไฟล์ที่มีอยู่ จึงต่อจากเดิมได้เสมอ');
  process.exitCode = 2;
} else {
  console.log(`[scrape] เสร็จ — สำเร็จ ${done - failed}/${jobs.length}, ล้มเหลว ${failed}`);
}
