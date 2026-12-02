#!/usr/bin/env node
/* tools/paren-check.mjs — หาบรรทัดที่วงเล็บ/ปีกกาไม่สมดุล (ข้าม string และ comment) */
import fs from 'node:fs';

function strip(src) {
  let out = '', i = 0, st = null;
  while (i < src.length) {
    const c = src[i], n = src[i + 1];
    if (!st) {
      if (c === '/' && n === '/') { st = '//'; i += 2; continue; }
      if (c === '/' && n === '*') { st = '/*'; i += 2; continue; }
      if (c === '\'' || c === '"' || c === '`') { st = c; out += ' '; i++; continue; }
      out += c; i++; continue;
    }
    if (st === '//') { if (c === '\n') { st = null; out += '\n'; } i++; continue; }
    if (st === '/*') { if (c === '*' && n === '/') { st = null; i += 2; continue; } if (c === '\n') out += '\n'; i++; continue; }
    if (c === '\\') { i += 2; continue; }
    if (c === st) st = null;
    if (c === '\n' && st !== '`') { st = null; out += '\n'; i++; continue; }
    out += ' '; i++;
  }
  return out;
}

let bad = 0;
for (const f of process.argv.slice(2)) {
  const src = fs.readFileSync(f, 'utf8');
  const lines = strip(src).split('\n');
  const raw = src.split('\n');
  let depth = 0;
  const probs = [];
  lines.forEach((line, idx) => {
    const start = depth;
    for (const ch of line) {
      if (ch === '(' || ch === '[' || ch === '{') depth++;
      else if (ch === ')' || ch === ']' || ch === '}') { depth--; if (depth < 0) { probs.push(idx + 1); depth = 0; } }
    }
    // แถวที่ปิดเกินจน depth ลดต่ำกว่าจุดเริ่มของ statement ก่อนหน้า มักคือจุดเกิน
    if (depth < start - 0 && start > 0 && depth === 0 && /;\s*$/.test(line) === false && line.includes(')')) { /* ignore */ }
  });
  if (depth !== 0 || probs.length) {
    bad++;
    console.log(`${f}: final depth=${depth} negative-at=${probs.join(',') || '-'}`);
    // แสดงบริบทรอบบรรทัดที่น่าสงสัย: หาบรรทัดสุดท้ายที่ depth กลับเป็น 0 ก่อนจบไฟล์
    let d = 0, lastZero = 0;
    lines.forEach((line, idx) => {
      for (const ch of line) {
        if (ch === '(' || ch === '[' || ch === '{') d++;
        else if (ch === ')' || ch === ']' || ch === '}') d--;
      }
      if (d === 0) lastZero = idx;
    });
    console.log('   last balanced line:', lastZero + 1, '|', (raw[lastZero] || '').trim().slice(0, 100));
    for (let k = lastZero + 1; k < Math.min(raw.length, lastZero + 6); k++) console.log('   ', k + 1, raw[k].trim().slice(0, 110));
  }
}
process.exit(bad ? 1 : 0);
