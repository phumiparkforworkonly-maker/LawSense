#!/usr/bin/env node
/* tools/make-coverage.mjs — สร้าง docs/COVERAGE.md จากผลการตรวจล่าสุด
   ใช้งาน: node tools/build-data.mjs && node tools/validate.mjs && node tools/make-coverage.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const br = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/build-report.json'), 'utf8'));
const vr = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/validation-report.json'), 'utf8'));

const L = [];
const push = (s = '') => L.push(s);

push('# รายงานความครอบคลุม (Coverage Report)');
push('');
push(`สร้างเมื่อ ${new Date().toISOString()} · ตัวบทตรวจสอบจาก ThaiDeka (deka.in.th) เมื่อ ${br.fetch_date}`);
push('');
push('> รายงานนี้สร้างอัตโนมัติ — สร้างใหม่ได้ด้วย `node tools/make-coverage.mjs`');
push('> สถานะแต่ละมาตรา: `verified` = มีตัวบทที่ดึงจากฐานข้อมูลศาลและตรวจแล้ว · `needs_verification` = มีร่างตัวบทแต่ยังไม่ยืนยัน · `summary_only` = มีแต่สรุปสาระ');
push('');

push('## 1) สรุปปริมาณ');
push('');
push('| รายการ | จำนวน |');
push('|---|---:|');
push(`| มาตราในฐาน | ${vr.counts.articles} |`);
push(`| — มีตัวบท verified | ${br.articles} |`);
push(`| — มีคำอธิบายเพิ่มเติมแล้ว | ${br.annotated} |`);
push(`| คำพิพากษาฎีกาจริงที่อ้างอิง | ${br.cases_total} |`);
push(`| เหตุการณ์จำลอง | ${vr.counts.scenarios} |`);
push(`| ข้อสอบ | ${vr.counts.quiz} |`);
push(`| ศัพท์ในอรรถาภิธาน | ${vr.counts.glossary} |`);
push(`| ปัญหาข้อมูลที่ตรวจพบ (error) | ${vr.errors.length} |`);
push('');

push('## 2) ความครอบคลุมรายช่วงโครงสร้าง');
push('');
push('`ครบ` = มีครบทุกเลขมาตราในช่วง · `บางส่วน` = ช่วงแม่ที่ยังนำเข้าไม่หมดทั้งช่วง (ปกติ) · `ขาด` = มีเลขมาตราหายในช่วงใบ (ต้องแก้) · `รอ` = ยังไม่ได้นำเข้า');
push('');
push('| ช่วง | มี/ควร | สถานะ | เลขที่ขาด |');
push('|---|---:|---|---|');
const ICON = { complete: 'ครบ', partial: 'บางส่วน', gap: '**ขาด**', planned: 'รอ', 'planned-placeholder': 'รอ (ยังไม่ยืนยันโครงสร้าง)' };
for (const g of br.coverage) {
  if (g.state === 'planned' || g.state === 'planned-placeholder') continue;
  push(`| ${g.title} | ${g.have}/${g.expected} | ${ICON[g.state]} | ${g.missing.length ? g.missing.slice(0, 20).join(', ') + (g.missing.length > 20 ? ' …' : '') : '—'} |`);
}
push('');
const planned = br.coverage.filter((g) => g.state === 'planned' || g.state === 'planned-placeholder');
push(`### ช่วงที่ยังไม่ได้นำเข้า (${planned.length})`);
push('');
planned.forEach((g) => push(`- ${g.title}${g.note ? ' — ' + g.note : ''}`));
push('');

push('## 3) การกระจายเนื้อหา');
push('');
for (const line of vr.info) push('- ' + line);
push('');

push('## 4) รายการที่ต้องตรวจสอบเพิ่ม');
push('');
if (vr.warnings.length) {
  vr.warnings.slice(0, 60).forEach((w) => push(`- ⚠ ${w}`));
  if (vr.warnings.length > 60) push(`- … และอีก ${vr.warnings.length - 60} รายการ (ดู tools/validation-report.json)`);
} else push('- ไม่มีคำเตือน');
push('');
if (vr.errors.length) {
  push('### ERROR');
  vr.errors.slice(0, 60).forEach((e) => push(`- ✗ ${e}`));
} else push('### ERROR: ไม่มี');
push('');

push('## 5) วิธีการได้มาซึ่งตัวบท (provenance)');
push('');
push('- ตัวบททุกมาตราคัดจาก **ThaiDeka (deka.in.th)** ฐานข้อมูลกฎหมายของสำนักงานศาลยุติธรรม ผ่าน `tools/scrape.mjs` เมื่อ ' + br.fetch_date);
push('- การจัดวรรคเพื่อการอ่านผ่านการตรวจ integrity แล้วว่าไม่ทำให้ตัวอักษรสูญหายหรือเปลี่ยนแปลง (`tools/build-data.mjs`)');
push('- เลขคำพิพากษาฎีกาทั้งหมดคัดจากระบบค้นฎีกาของ ThaiDeka พร้อมใจความย่อ — ไม่มีเลขที่สร้างขึ้น');
push('- ลิงก์ทางการ (ราชกิจจานุเบกษา / ระบบกฎหมายกลางกฤษฎีกา) แนบไว้เป็นแหล่งเทียบเคียง และติดป้ายว่าไม่ได้เรียกดูในเซสชันนี้');
push('');

fs.writeFileSync(path.join(ROOT, 'docs/COVERAGE.md'), L.join('\n'));
console.log('เขียน docs/COVERAGE.md แล้ว (' + L.length + ' บรรทัด)');
