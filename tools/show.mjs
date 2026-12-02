#!/usr/bin/env node
/* tools/show.mjs — ดูตัวบท + หัวข้อ + ฎีกาจริงของมาตราที่กำหนด
   ใช้ตอนเขียน annotations / scenarios / quiz เพื่อไม่ต้องเดาอะไรเลย

   ใช้งาน:
     node tools/show.mjs pc:288
     node tools/show.mjs pc:288 pc:290 ccc:420
     node tools/show.mjs pc:334-366        # ช่วงมาตรา
     node tools/show.mjs --cases pc:288    # เน้นรายชื่อฎีกา
*/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW = path.join(ROOT, 'tools/raw');

const recs = fs.readdirSync(RAW).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(RAW, f), 'utf8')));
const idOf = (r) => `${r.law_code}:${r.number}${r.suffix ? ' ' + r.suffix : ''}`;
const byId = new Map(recs.map((r) => [idOf(r), r]));

const args = process.argv.slice(2);
const casesOnly = args.includes('--cases');
const targets = args.filter((a) => !a.startsWith('--'));

let ids = [];
for (const t of targets) {
  const rng = t.match(/^([a-z]+):(\d+)-(\d+)$/);
  if (rng) {
    const [, law, a, b] = rng;
    ids.push(...recs.filter((r) => r.law_code === law && r.number >= +a && r.number <= +b).map(idOf));
  } else ids.push(t);
}
if (!ids.length) { console.log('ใช้งาน: node tools/show.mjs pc:288  |  node tools/show.mjs pc:334-366  |  --cases'); process.exit(1); }

for (const id of ids) {
  const r = byId.get(id);
  if (!r) { console.log(`\n### ${id} — ไม่พบในฐาน\n`); continue; }
  console.log(`\n${'='.repeat(78)}\n### ${id}   (บังคับใช้ พ.ศ. ${r.in_force_since || '?'} · ฎีกาอ้างถึง ${r.dika_citing_count || 0} คดี · หัวข้อ: ${(r.topics || []).map((t) => t.label).join(', ') || '-'})`);
  if (!casesOnly) {
    console.log('--- ตัวบท ---');
    console.log(r.text);
  }
  console.log(`--- ฎีกาจริงที่อ้างมาตรานี้ (${(r.dikas || []).length}) ---`);
  for (const d of (r.dikas || [])) {
    console.log(`  ${d.number}  ${d.url}`);
    console.log(`    ${(d.holding || '').slice(0, 260)}`);
  }
}
console.log();
