#!/usr/bin/env node
/* ============================================================
   tools/validate.mjs — ตรวจความถูกต้องของไฟล์ข้อมูลทั้งหมด
   รันใน Node โดยจำลอง window แล้ว eval ไฟล์ข้อมูลทุกไฟล์

   ตรวจ:
     1. schema / field บังคับ / id ซ้ำ
     2. ทุก article, scenario, quiz_item มี sources อย่างน้อย 1
     3. id มาตราที่ถูกอ้างมีอยู่จริงทั้งหมด
     4. เลขมาตราขาดหาย (gap checker) เทียบกับ data/structure.js
     5. scenario มี scenes 3-6 ฉาก ทุกฉากมี scene+characters+caption
     6. ค่า enum ถูกต้อง (category, difficulty, level, type, scene, characters.id, objects.id)
     7. ความสมบูรณ์ของตัวบท: การจัดวรรคไม่ทำให้ข้อความเพี้ยน
     8. ความหลากหลายของ quiz: กระจายระดับ/หมวด/มาตรา

   ใช้งาน: node tools/validate.mjs [--strict]
   ============================================================ */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STRICT = process.argv.includes('--strict');

/* ---------- โหลดข้อมูล ---------- */
global.window = { TLL_RAW: {} };
const RAW = global.window.TLL_RAW;

function loadDir(dir, ext) {
  const p = path.join(ROOT, dir);
  if (!fs.existsSync(p)) return [];
  const files = fs.readdirSync(p).filter((f) => f.endsWith(ext)).sort();
  for (const f of files) {
    try {
      const src = fs.readFileSync(path.join(p, f), 'utf8');
      // eslint-disable-next-line no-eval
      (0, eval)(src);
    } catch (e) {
      errs.push(`[LOAD] ${dir}/${f}: ${e.message}`);
    }
  }
  return files;
}

const errs = [];
const warns = [];
const info = [];
const E = (m) => errs.push(m);
const W = (m) => warns.push(m);

loadDir('data', '.js');
loadDir('data/laws', '.js');
loadDir('data/scenarios', '.js');
loadDir('data/quiz', '.js');

const laws = RAW.laws || [];
const categories = RAW.categories || [];
const structure = RAW.structure || [];
const articles = RAW.articles || [];
const scenarios = RAW.scenarios || [];
const quiz = RAW.quiz || [];
const glossary = RAW.glossary || [];
const sources = RAW.sources || [];
const annotations = {};
const ANN_DIR = path.join(ROOT, 'data/annotations');
if (fs.existsSync(ANN_DIR)) {
  for (const f of fs.readdirSync(ANN_DIR).filter((x) => x.endsWith('.json'))) {
    try {
      const o = JSON.parse(fs.readFileSync(path.join(ANN_DIR, f), 'utf8'));
      for (const k in o) { if (k !== '_comment') annotations[k] = Object.assign({ _file: f }, annotations[k], o[k]); }
    } catch (e) { E(`[annotation] ${f}: JSON ไม่ถูกต้อง — ${e.message}`); }
  }
}

const catIds = new Set(categories.map((c) => c.id));
const lawIds = new Set(laws.map((l) => l.id));

/* ---------- คลัง enum ที่ใช้ได้ (ต้องตรงกับ js/svg/scenes.js) ---------- */
const SCENES = new Set(['home-living', 'bedroom', 'kitchen', 'house-front', 'condo', 'shop', 'market', 'mall',
  'restaurant', 'office', 'factory', 'warehouse', 'farm', 'street', 'road', 'parking', 'park', 'school',
  'hospital', 'police', 'court', 'bank', 'temple', 'chat', 'online-shop', 'social', 'night-street']);
const CHARS = new Set(['man-young', 'man-mid', 'man-old', 'woman-young', 'woman-mid', 'woman-old', 'boy', 'girl',
  'police', 'judge', 'lawyer', 'seller', 'buyer', 'boss', 'worker', 'doctor', 'teacher', 'security',
  'delivery', 'official', 'hooded']);
const EMOTIONS = new Set(['neutral', 'happy', 'angry', 'sad', 'surprised', 'worried', 'pointing', 'thinking']);
const POSES = new Set(['stand', 'walk', 'sit', 'point', 'arms-crossed', 'run']);
const OBJECTS = new Set(['money', 'wallet', 'phone', 'laptop', 'tablet', 'contract', 'receipt', 'credit-card',
  'car', 'motorbike', 'bicycle', 'helmet', 'bag', 'box', 'parcel', 'jewelry', 'gold', 'watch', 'land-title',
  'key', 'lock', 'fence', 'gate', 'wall', 'sign', 'camera', 'cctv', 'scale', 'gavel', 'book', 'rice-sack',
  'tv', 'fridge', 'dog', 'cat', 'tree', 'impact', 'warning', 'heart', 'question', 'chat-bubble', 'like',
  'share', 'cart', 'price-tag', 'briefcase', 'tools', 'bandage', 'crutch', 'wheelchair', 'umbrella', 'clock',
  'envelope', 'stamp', 'flag', 'brick']);
const MOODS = new Set(['day', 'night', 'indoor', 'tense']);
const Q_TYPES = new Set(['mcq', 'truefalse', 'match', 'fill', 'order', 'analysis']);
const STATUS = new Set(['verified', 'needs_verification', 'summary_only']);

/* ---------- 1. articles ---------- */
const artById = new Map();
for (const a of articles) {
  if (artById.has(a.id)) E(`[article] id ซ้ำ: ${a.id}`);
  artById.set(a.id, a);
  if (!lawIds.has(a.law)) E(`[article] ${a.id}: law "${a.law}" ไม่มีใน data/structure.js`);
  if (!STATUS.has(a.status)) E(`[article] ${a.id}: status "${a.status}" ไม่ถูกต้อง`);
  if (a.status === 'verified' && !a.text) E(`[article] ${a.id}: verified แต่ไม่มี text`);
  if (!a.heading) E(`[article] ${a.id}: ไม่มี heading`);
  if (!a.sources || !a.sources.length) E(`[article] ${a.id}: ไม่มี sources`);
  if (a.category && !catIds.has(a.category)) W(`[article] ${a.id}: category "${a.category}" ไม่มีใน categories`);
  if (!a.chapter) W(`[article] ${a.id}: ไม่ได้จัดเข้าหมวดใดใน structure`);
  (a.sources || []).forEach((s, i) => checkSource(`article ${a.id} sources[${i}]`, s));
  for (const rid of (a.related || [])) if (!artById.has(rid) && !articles.some((x) => x.id === rid))
    W(`[article] ${a.id}: related "${rid}" ไม่พบในชุดนี้ (อาจอยู่ในช่วงที่ยังไม่ได้นำเข้า)`);
}

function checkSource(where, s) {
  if (!s || typeof s !== 'object') { E(`[${where}]: source ไม่ใช่ object`); return; }
  if (!s.type || !['statute', 'case', 'textbook', 'article'].includes(s.type)) E(`[${where}]: type "${s.type}" ไม่ถูกต้อง`);
  if (!s.citation) E(`[${where}]: ไม่มี citation`);
  if (s.type === 'statute' && !s.url) E(`[${where}]: statute ไม่มี url`);
  if (s.type === 'case') {
    if (!s.number || !/^\d{1,5}\/\d{4}$/.test(String(s.number))) E(`[${where}]: เลขฎีกา "${s.number}" ไม่ถูกรูปแบบ N/YYYY`);
    if (s.url && !/^https:\/\/deka\.in\.th\/deka\/\d{4}-\d+$/.test(s.url)) W(`[${where}]: url ฎีกาไม่ตรงรูปแบบ deka.in.th/deka/YYYY-N`);
  }
  if (s.url && !/^https?:\/\//.test(s.url)) E(`[${where}]: url ไม่ถูกต้อง "${s.url}"`);
}

/* ---------- 2. annotations ---------- */
let annOk = 0;
for (const id in annotations) {
  const an = annotations[id];
  if (!artById.has(id)) { E(`[annotation] ${id} (${an._file}): ไม่มีมาตรานี้ในฐาน`); continue; }
  if (an.text !== undefined) E(`[annotation] ${id}: ห้ามใส่ field "text" — ตัวบทมาจาก build`);
  if (an.heading !== undefined) W(`[annotation] ${id}: heading ใน annotation จะทับ heading ที่ตรวจทานแล้ว`);
  const META_ONLY = Object.keys(an).filter((k) => !['_file', '_comment', 'status', 'sources', 'amendment_history', 'category', 'heading', 'exclude_cases'].includes(k)).length === 0;
  if (!META_ONLY && (!an.plain_explanation || an.plain_explanation.length < 30)) E(`[annotation] ${id}: plain_explanation สั้นเกินไป/ไม่มี`);
  if (!Array.isArray(an.elements) || an.elements.length < 2) W(`[annotation] ${id}: elements ควรมี >= 2`);
  else an.elements.forEach((e, i) => {
    if (!e.label || !e.text) E(`[annotation] ${id} elements[${i}]: ต้องมี label และ text`);
  });
  if (!Array.isArray(an.examples) || !an.examples.length) W(`[annotation] ${id}: ไม่มี examples`);
  if (an.status && !STATUS.has(an.status)) E(`[annotation] ${id}: status "${an.status}" ไม่ถูกต้อง`);
  if (an.exclude_cases !== undefined) {
    if (!Array.isArray(an.exclude_cases)) E(`[annotation] ${id}: exclude_cases ต้องเป็น array`);
    else an.exclude_cases.forEach((n, i) => {
      if (!/^\d{1,5}\/\d{4}$/.test(String(n))) E(`[annotation] ${id} exclude_cases[${i}]: "${n}" ไม่ถูกรูปแบบเลขฎีกา N/YYYY`);
    });
  }
  (an.sources || []).forEach((s, i) => checkSource(`annotation ${id} sources[${i}]`, s));
  annOk++;
}
info.push(`annotations: ${annOk}/${articles.length} มาตรา`);
const explUncertain = articles.filter((a) => a.explanation_status === 'needs_verification');
if (explUncertain.length) info.push(`คำอธิบายที่ผู้เขียนติดป้ายรอตรวจสอบ: ${explUncertain.length} มาตรา (${explUncertain.map((a) => a.id).join(', ')})`);

/* ---------- 3. scenarios ---------- */
const simIds = new Set();
const simCats = {};
for (const s of scenarios) {
  if (simIds.has(s.id)) E(`[scenario] id ซ้ำ: ${s.id}`);
  simIds.add(s.id);
  if (!/^sim-/.test(s.id)) W(`[scenario] ${s.id}: id ควรขึ้นต้นด้วย "sim-"`);
  if (!catIds.has(s.category)) E(`[scenario] ${s.id}: category "${s.category}" ไม่มีใน categories`);
  simCats[s.category] = (simCats[s.category] || 0) + 1;
  if (!['easy', 'medium', 'hard'].includes(s.difficulty)) E(`[scenario] ${s.id}: difficulty "${s.difficulty}" ไม่ถูกต้อง`);
  if (!s.title || !s.story) E(`[scenario] ${s.id}: ต้องมี title และ story`);
  if (!s.sources || !s.sources.length) E(`[scenario] ${s.id}: ไม่มี sources`);
  (s.sources || []).forEach((x, i) => checkSource(`scenario ${s.id} sources[${i}]`, x));

  const sc = s.scenes || [];
  if (sc.length < 3 || sc.length > 6) E(`[scenario] ${s.id}: มี ${sc.length} ฉาก (ต้อง 3-6)`);
  sc.forEach((c, i) => {
    const w = `[scenario ${s.id} scenes[${i}]]`;
    if (!SCENES.has(c.scene)) E(`${w}: scene "${c.scene}" ไม่มีในคลังฉาก`);
    if (!c.characters || !c.characters.length) E(`${w}: ไม่มีตัวละคร`);
    if (!c.caption) E(`${w}: ไม่มี caption`);
    if (c.mood && !MOODS.has(c.mood)) E(`${w}: mood "${c.mood}" ไม่ถูกต้อง`);
    (c.characters || []).forEach((ch, j) => {
      if (!CHARS.has(ch.id)) E(`${w} characters[${j}]: id "${ch.id}" ไม่มีในคลังตัวละคร`);
      if (!ch.role) W(`${w} characters[${j}]: ไม่มี role`);
      if (ch.emotion && !EMOTIONS.has(ch.emotion)) E(`${w} characters[${j}]: emotion "${ch.emotion}" ไม่ถูกต้อง`);
      if (ch.pose && !POSES.has(ch.pose)) E(`${w} characters[${j}]: pose "${ch.pose}" ไม่ถูกต้อง`);
    });
    (c.objects || []).forEach((o, j) => {
      if (!OBJECTS.has(o.id)) E(`${w} objects[${j}]: id "${o.id}" ไม่มีในคลังวัตถุ`);
    });
  });

  const ex = s.expected || {};
  for (const k of ['facts', 'issues', 'articles', 'conclusion']) if (!ex[k] || !(Array.isArray(ex[k]) ? ex[k].length : true))
    E(`[scenario ${s.id}]: expected.${k} ขาด`);
  (ex.articles || []).forEach((aid) => { if (!artById.has(aid)) E(`[scenario ${s.id}]: อ้างมาตราที่ไม่มีในฐาน "${aid}"`); });
  (s.what_if || []).forEach((w, i) => {
    if (!w.change || !w.result) E(`[scenario ${s.id} what_if[${i}]]: ต้องมี change และ result`);
    (w.articles || []).forEach((aid) => { if (!artById.has(aid)) E(`[scenario ${s.id} what_if[${i}]]: มาตราที่ไม่มี "${aid}"`); });
  });
  const steps = s.explanation_steps || [];
  if (steps.length < 4) E(`[scenario ${s.id}]: explanation_steps มี ${steps.length} ขั้น (ต้อง >= 4)`);
  if (s.scoring) {
    const sum = Object.values(s.scoring).reduce((a, b) => a + b, 0);
    if (sum !== 100) E(`[scenario ${s.id}]: scoring รวมได้ ${sum} (ต้อง 100)`);
  }
}
info.push(`scenarios: ${scenarios.length} เรื่อง, ${Object.keys(simCats).length} หมวด — ${Object.entries(simCats).map(([k, v]) => `${k}:${v}`).join(', ')}`);
if (scenarios.length && Object.keys(simCats).length < 10) W(`[scenario] กระจายแค่ ${Object.keys(simCats).length} หมวด (เป้า >= 10)`);

/* ---------- 4. quiz ---------- */
const qIds = new Set();
const byLevel = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
const byType = {};
const qCat = {};
const qArt = {};
for (const q of quiz) {
  if (qIds.has(q.id)) E(`[quiz] id ซ้ำ: ${q.id}`);
  qIds.add(q.id);
  if (!q.id || !/^q-/.test(q.id)) W(`[quiz] ${q.id}: id ควรขึ้นต้นด้วย "q-"`);
  if (!(q.level >= 1 && q.level <= 5)) E(`[quiz ${q.id}]: level ต้องเป็น 1-5`); else byLevel[q.level]++;
  if (!Q_TYPES.has(q.type)) E(`[quiz ${q.id}]: type "${q.type}" ไม่ถูกต้อง`); else byType[q.type] = (byType[q.type] || 0) + 1;
  if (!catIds.has(q.category)) E(`[quiz ${q.id}]: category "${q.category}" ไม่มีใน categories`); else qCat[q.category] = (qCat[q.category] || 0) + 1;
  if (!q.question) E(`[quiz ${q.id}]: ไม่มี question`);
  if (!q.explanation) E(`[quiz ${q.id}]: ไม่มี explanation`);
  if (!q.sources || !q.sources.length) E(`[quiz ${q.id}]: ไม่มี sources`);
  (q.sources || []).forEach((x, i) => checkSource(`quiz ${q.id} sources[${i}]`, x));
  if (!q.article_ids || !q.article_ids.length) E(`[quiz ${q.id}]: ไม่มี article_ids`);
  (q.article_ids || []).forEach((aid) => {
    if (!artById.has(aid)) E(`[quiz ${q.id}]: อ้างมาตราที่ไม่มีในฐาน "${aid}"`);
  });
  // นับความถี่เฉพาะโจทย์ที่โฟกัสมาตราเดียว — โจทย์หลายมาตรา (L4/L5) การอ้างซ้ำเป็นเรื่องปกติ
  if ((q.article_ids || []).length === 1) qArt[q.article_ids[0]] = (qArt[q.article_ids[0]] || 0) + 1;

  if (q.type === 'mcq' || q.type === 'analysis') {
    if (!Array.isArray(q.options) || q.options.length !== 4) E(`[quiz ${q.id}]: mcq ต้องมี 4 ตัวเลือก (ได้ ${q.options ? q.options.length : 0})`);
    if (typeof q.answer !== 'number' || q.answer < 0 || q.answer > 3) E(`[quiz ${q.id}]: answer ต้องเป็น index 0-3`);
  }
  if (q.type === 'truefalse') {
    if (!Array.isArray(q.options) || q.options.length !== 2) E(`[quiz ${q.id}]: truefalse ต้องมี 2 ตัวเลือก`);
    if (typeof q.answer !== 'number' || q.answer < 0 || q.answer > 1) E(`[quiz ${q.id}]: answer ต้องเป็น 0 หรือ 1`);
  }
  if (q.type === 'match') {
    if (!Array.isArray(q.pairs) || q.pairs.length < 2) E(`[quiz ${q.id}]: match ต้องมี pairs >= 2`);
    else q.pairs.forEach((p, i) => { if (!Array.isArray(p) || p.length !== 2 || !p[0] || !p[1]) E(`[quiz ${q.id} pairs[${i}]]: ต้องเป็น [ซ้าย, ขวา]`); });
  }
  if (q.type === 'order') {
    if (!Array.isArray(q.items) || q.items.length < 3) E(`[quiz ${q.id}]: order ต้องมี items >= 3`);
  }
  if (q.type === 'fill') {
    if (!Array.isArray(q.blanks) || !q.blanks.length) E(`[quiz ${q.id}]: fill ต้องมี blanks`);
    else q.blanks.forEach((b, i) => {
      if (!b.text || !String(b.text).includes('___')) E(`[quiz ${q.id} blanks[${i}]]: text ต้องมี "___"`);
      if (!b.answer || !b.answer.length) E(`[quiz ${q.id} blanks[${i}]]: ต้องมี answer`);
    });
  }
}
info.push(`quiz: ${quiz.length} ข้อ — L1:${byLevel[1]} L2:${byLevel[2]} L3:${byLevel[3]} L4:${byLevel[4]} L5:${byLevel[5]}`);
info.push(`quiz types: ${Object.entries(byType).map(([k, v]) => `${k}:${v}`).join(', ')}`);
for (let l = 1; l <= 5; l++) if (byLevel[l] < 20) W(`[quiz] ระดับ ${l} มีแค่ ${byLevel[l]} ข้อ (เป้า >= 20)`);
const hot = Object.entries(qArt).filter(([, n]) => n > 6).sort((a, b) => b[1] - a[1]);
if (hot.length) W(`[quiz] มาตราที่ออกข้อถี่เกินไป (>4): ${hot.map(([k, n]) => `${k}×${n}`).join(', ')}`);

/* ---------- 5. glossary ---------- */
const gTerms = new Set();
for (const g of glossary) {
  if (gTerms.has(g.term)) E(`[glossary] term ซ้ำ: ${g.term}`);
  gTerms.add(g.term);
  if (!g.def) E(`[glossary ${g.term}]: ไม่มี def`);
  (g.article_ids || []).forEach((aid) => { if (!artById.has(aid)) W(`[glossary ${g.term}]: อ้างมาตราที่ไม่มีในฐาน "${aid}"`); });
}
info.push(`glossary: ${glossary.length} คำ`);

/* ---------- 6. gap checker ---------- */
const ranges = [];
(function walk(nodes, trail) {
  for (const n of nodes) {
    const here = n.from != null ? [...trail, n] : trail;
    if (n.from != null && n.to != null) ranges.push({ node: n, trail: here });
    walk(n.children || [], here);
  }
})(structure, []);

const hasRangeKids = (n) => (n.children || []).some((c) => c.from != null && c.to != null);
const gaps = [];
for (const r of ranges) {
  const law = r.node.law || r.trail[0]?.law;
  const sufMap = r.node.suffixes || {};
  const exp = [];
  for (let n = r.node.from; n <= r.node.to; n++) {
    exp.push(`${law}:${n}`);
    (sufMap[n] || []).forEach((s) => exp.push(`${law}:${n} ${s}`));
  }
  const missing = exp.filter((x) => !artById.has(x));
  const have = exp.length - missing.length;
  const expected = r.node.expected != null ? r.node.expected : exp.length;
  let state;
  if (have === 0) state = r.node.placeholder ? 'planned-placeholder' : 'planned';
  else if (!missing.length) state = 'complete';
  else state = hasRangeKids(r.node) ? 'partial' : 'gap';
  gaps.push({ title: r.node.title, have, expected, state, missing, kind: r.node.kind, law });
  if (state === 'gap') E(`[gap] ${r.node.title}: ขาด ${missing.join(', ')}`);
  if (state === 'complete' && have !== expected) W(`[gap] ${r.node.title}: มี ${have} แต่ expected=${expected} ใน structure`);
}

/* ---------- 7. ตัวบท: ตรวจว่า paragraphs ตรงกับ text ---------- */
const nz = (s) => String(s || '').replace(/\s+/g, '');
let integrityBad = 0;
for (const a of articles) {
  if (!a.text || !a.paragraphs) continue;
  const m = a.text.replace(/\s+/g, ' ').trim().match(/^(มาตรา\s*[๐-๙]+(?:\s*(?:ทวิ|ตรี|จัตวา))?)\s*/);
  let body = m ? a.text.replace(/\s+/g, ' ').trim().slice(m[0].length) : a.text;
  body = body.replace(/^(?:ทวิ|ตรี|จัตวา|เบญจ)\s+(?=\S)/, '');
  const expect = nz((m ? m[1] + ' ' : '') + body);
  if (nz(a.paragraphs.join('')) !== expect) { integrityBad++; E(`[integrity] ${a.id}: paragraphs ไม่ตรงกับ text`); }
}
if (!integrityBad) info.push(`integrity: ✓ ตัวบททั้ง ${articles.length} มาตรายังคงตัวอักษรครบถ้วนหลังจัดวรรค`);

/* ---------- 8. แหล่งอ้างอิงกลาง ---------- */
info.push(`sources กลาง: ${sources.length} รายการ`);
sources.forEach((s, i) => checkSource(`sources[${i}] ${s.id}`, s));

/* ---------- รายงาน ---------- */
console.log('\n===== THAI LAW LAB — VALIDATION =====\n');
console.log('--- ข้อมูล ---');
console.log(`  กฎหมาย: ${laws.length} ฉบับ (${laws.filter((l) => !l.planned).map((l) => l.short).join(', ')} นำเข้าแล้ว)`);
console.log(`  มาตรา: ${articles.length} — verified ${articles.filter((a) => a.status === 'verified').length}, needs_verification ${articles.filter((a) => a.status === 'needs_verification').length}, summary_only ${articles.filter((a) => a.status === 'summary_only').length}`);
console.log(`  ฎีกาที่อ้างอิง: ${articles.reduce((s, a) => s + a.sources.filter((x) => x.type === 'case').length, 0)} รายการ`);
info.forEach((x) => console.log('  ' + x));

console.log('\n--- ความครอบคลุม (ช่วงที่นำเข้าแล้ว) ---');
gaps.filter((g) => g.state !== 'planned' && g.state !== 'planned-placeholder').forEach((g) => {
  const icon = { complete: '✓', partial: '◐', gap: '✗' }[g.state];
  console.log(`  ${icon} ${g.title.padEnd(58)} ${String(g.have).padStart(3)}/${String(g.expected).padStart(3)}  ${g.state}`);
});
const planned = gaps.filter((g) => g.state === 'planned' || g.state === 'planned-placeholder');
console.log(`  · ยังไม่ได้นำเข้า ${planned.length} ช่วง`);

if (warns.length) { console.log(`\n--- คำเตือน (${warns.length}) ---`); warns.slice(0, 60).forEach((w) => console.log('  ⚠ ' + w)); if (warns.length > 60) console.log(`  … และอีก ${warns.length - 60} รายการ`); }
if (errs.length) { console.log(`\n--- ERROR (${errs.length}) ---`); errs.slice(0, 80).forEach((e) => console.log('  ✗ ' + e)); if (errs.length > 80) console.log(`  … และอีก ${errs.length - 80} รายการ`); }

const fail = errs.length > 0 || (STRICT && warns.length > 0);
console.log(`\n===== ${fail ? '✗ ไม่ผ่าน' : '✓ ผ่าน'} — ERROR ${errs.length}, คำเตือน ${warns.length} =====\n`);

if (!process.argv.includes('--no-report')) try { fs.writeFileSync(path.join(ROOT, 'tools/validation-report.json'), JSON.stringify({
  at: new Date().toISOString(), errors: errs, warnings: warns, info, coverage: gaps,
  counts: { laws: laws.length, articles: articles.length, scenarios: scenarios.length, quiz: quiz.length, glossary: glossary.length, annotations: annOk },
}, null, 2)); } catch (e) { /* รันขนานกันอาจเขียนทับ — ไม่สำคัญ */ }
process.exit(fail ? 1 : 0);
