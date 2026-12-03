#!/usr/bin/env node
/* tools/prep-dist.mjs — คัดลอกเฉพาะไฟล์ที่เว็บใช้จริงลง dist/ สำหรับ deploy
   (ไม่รวม tools/, docs/, raw JSON, annotation inputs, test harness)
   ใช้งาน: node tools/prep-dist.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');

function cp(src, dest) {
  const s = path.join(ROOT, src);
  const d = path.join(DIST, dest);
  if (!fs.existsSync(s)) { console.warn('  [!] ข้าม (ไม่มีไฟล์):', src); return; }
  fs.mkdirSync(path.dirname(d), { recursive: true });
  fs.cpSync(s, d, { recursive: true });
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

cp('index.html', 'index.html');
cp('css', 'css');
cp('js', 'js');
cp('data/manifest.js', 'data/manifest.js');
cp('data/structure.js', 'data/structure.js');
cp('data/sources.js', 'data/sources.js');
cp('data/glossary.js', 'data/glossary.js');
cp('data/laws', 'data/laws');
cp('data/scenarios', 'data/scenarios');
cp('data/quiz', 'data/quiz');

/* ไฟล์เสริมสำหรับ static host
   จงใจไม่สร้าง _redirects (`/*  /index.html  200`) ทั้งที่เว็บนี้เป็น SPA:
   1. เว็บใช้ hash routing (#/law/pc/288) — path ฝั่งเซิร์ฟเวอร์เป็น "/" เสมอ
      จึงไม่ต้องมี fallback ฝั่งเซิร์ฟเวอร์เลย ลิงก์แบบ path ล้วนก็ไม่เคยรองรับอยู่แล้ว
   2. Cloudflare Workers static assets ปฏิเสธกฎนี้ตรง ๆ ด้วย error 100324
      "Infinite loop detected" เพราะ html_handling แบบ auto-trailing-slash จะยุบ
      /index.html → / ซึ่งไปตรง /* แล้ววกกลับมา /index.html ไม่จบสิ้น
   3. การให้ path ที่ไม่มีอยู่จริงตอบ 404 แท้ ๆ ดีกว่าตอบ index.html เพราะทำให้
      ตรวจได้ว่าไฟล์ที่ไม่ควรเผยแพร่ (/tools/, /docs/) ไม่หลุดออกไปจริง
      — เดิมทีทุก path ตอบ 200 หมด จึงแยกไม่ออกว่า 200 นั้นคือไฟล์จริงหรือ fallback */
fs.writeFileSync(path.join(DIST, 'robots.txt'), 'User-agent: *\nAllow: /\n');

/* สรุป */
let bytes = 0, files = 0;
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else { bytes += fs.statSync(p).size; files++; }
  }
})(DIST);
console.log(`[dist] ${files} ไฟล์, ${(bytes / 1e6).toFixed(2)} MB → ${DIST}`);
