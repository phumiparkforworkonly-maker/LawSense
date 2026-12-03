/* ============================================================
   data/manifest.js — บัญชีไฟล์ข้อมูล
   เพิ่มเนื้อหาใหม่ = สร้างไฟล์ + เพิ่ม 1 บรรทัดที่นี่ (ไม่ต้องแตะโค้ดแอป)
   ============================================================ */
window.TLL_MANIFEST = {
  /* โครงสร้าง/กฎหมาย/หมวด/ศัพท์/แหล่งอ้างอิงกลาง */
  core: [
    'data/structure.js',
    'data/sources.js',
    'data/glossary.js',
  ],
  /* ตัวบทกฎหมาย (สร้างโดย tools/build-data.mjs) */
  laws: [
    'data/laws/criminal-general-provisions.js',
    'data/laws/criminal-punishment.js',
    'data/laws/criminal-liability.js',
    'data/laws/criminal-general-liability.js',
    'data/laws/criminal-general-prescription.js',
    'data/laws/criminal-life-body.js',
    'data/laws/criminal-freedom.js',
    'data/laws/criminal-property.js',
    'data/laws/civil-tort.js',
    'data/laws/civil-sale.js',
  ],
  /* เหตุการณ์จำลอง */
  scenarios: [
    'data/scenarios/batch-a.js',
    'data/scenarios/batch-b.js',
  ],
  /* ธนาคารโจทย์ */
  quiz: [
    'data/quiz/pc-l123.js',
    'data/quiz/ccc-l123.js',
    'data/quiz/mixed-l4.js',
    'data/quiz/mixed-l5.js',
    'data/quiz/mixed-l5b.js',
  ],
};
