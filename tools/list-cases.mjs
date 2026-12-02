#!/usr/bin/env node
/* tools/list-cases.mjs — ดูรายชื่อคำพิพากษาฎีกา "จริง" ที่อ้างถึงมาตราที่กำหนด
   ใช้สำหรับเติม sources ของ scenario / quiz โดยไม่ต้องเดาเลขฎีกา

   ใช้งาน:
     node tools/list-cases.mjs                  # สรุปทุกมาตรา
     node tools/list-cases.mjs pc:288           # ฎีกาของมาตราเดียว
     node tools/list-cases.mjs pc:288 ccc:420   # หลายมาตรา
*/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW = path.join(ROOT, 'tools/raw');

const want = process.argv.slice(2);
const recs = fs.readdirSync(RAW).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(RAW, f), 'utf8')));

const idOf = (r) => `${r.law_code}:${r.number}${r.suffix ? ' ' + r.suffix : ''}`;
const list = want.length ? recs.filter((r) => want.includes(idOf(r))) : recs;

if (!want.length) {
  console.log('มาตรา | จำนวนฎีกาที่อ้างถึง (ทั้งหมดในฐาน) | ที่ดึงใจความมาได้');
  for (const r of list.sort((a, b) => a.law_code.localeCompare(b.law_code) || a.number - b.number)) {
    console.log(`${idOf(r).padEnd(13)} ${String(r.dika_citing_count || 0).padStart(6)}  ${(r.dikas || []).length}`);
  }
  console.log(`\nรวม ${(list || []).reduce((s, r) => s + (r.dikas || []).length, 0)} รายการที่มีใจความ`);
} else {
  for (const r of list) {
    console.log(`\n=== ${idOf(r)} — ${(r.dikas || []).length} รายการ (ฐานข้อมูลมีทั้งหมด ${r.dika_citing_count || 0} คดีที่อ้างมาตรานี้)`);
    for (const d of (r.dikas || [])) {
      console.log(`  ${d.number.padEnd(11)} ${d.url}`);
      console.log(`    ${(d.holding || '(ไม่มีใจความ)').slice(0, 300)}`);
    }
  }
}
