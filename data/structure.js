/* ============================================================
   data/structure.js — นิยามกฎหมาย, หมวดหมู่, และโครงสร้างชั้น
   (บรรพ/ภาค → ลักษณะ → หมวด → ส่วน → มาตรา)

   ไฟล์นี้คือ "กรอบที่ควรมี" — gap checker ใช้ from/to/expected
   ตรวจว่าเลขมาตราใดขาดหายไป

   กฎการเติม: ถ้ายังไม่แน่ใจขอบเขตโครงสร้างช่วงใด ห้ามใส่ from/to
   ให้ใส่ placeholder: true พร้อม note — ระบบจะแสดงเป็น "ยังไม่ได้นำเข้า"
   โดยไม่อ้างตัวเลขที่ตรวจสอบไม่ได้
   ============================================================ */
(function () {
  'use strict';
  const RAW = (window.TLL_RAW = window.TLL_RAW || {});

  /* ---------- กฎหมาย ---------- */
  RAW.laws = [
    {
      id: 'pc', short: 'ป.อ.', name: 'ประมวลกฎหมายอาญา',
      official_name: 'ประมวลกฎหมายอาญา พ.ศ. 2499',
      enacted: '2499', color: 'var(--c-life)',
      official_url: 'https://www.ratchakitcha.soc.go.th/',
      krisdika_url: 'https://www.krisdika.go.th/law?lawcode=%E0%B8%9B06&lawtype=4',
      mirror_url: 'https://deka.in.th/laws/pc',
      total_articles: 398,
      note: 'ประกอบด้วย ภาค 1 บทบัญญัติทั่วไป (ม.1-106), ภาค 2 ความผิด (ม.107-366), ภาค 3 ความผิดลหุโทษ (ม.367-398) — แก้ไขเพิ่มเติมล่าสุดถึงฉบับที่ 30 พ.ศ. 2568',
    },
    {
      id: 'ccc', short: 'ป.พ.พ.', name: 'ประมวลกฎหมายแพ่งและพาณิชย์',
      official_name: 'ประมวลกฎหมายแพ่งและพาณิชย์',
      enacted: '2468', color: 'var(--c-contract)',
      official_url: 'https://www.ratchakitcha.soc.go.th/',
      krisdika_url: 'https://www.krisdika.go.th/law?lawcode=%E0%B8%9B03&lawtype=4',
      mirror_url: 'https://deka.in.th/laws/ccc',
      total_articles: 1755,
      note: '6 บรรพ: หลักทั่วไป, หนี้, เอกเทศสัญญา, ทรัพย์สิน, ครอบครัว, มรดก — แก้ไขเพิ่มเติมล่าสุดถึงฉบับที่ 24 พ.ศ. 2567',
    },
    /* P2 — ยังไม่ได้นำเข้า แต่ประกาศไว้เพื่อให้ roadmap ชัดเจน */
    { id: 'cpc', short: 'ป.วิ.อ.', name: 'ประมวลกฎหมายวิธีพิจารณาความอาญา', official_name: 'ประมวลกฎหมายวิธีพิจารณาความอาญา พ.ศ. 2477', enacted: '2477', color: 'var(--c-liberty)', official_url: 'https://www.ratchakitcha.soc.go.th/', krisdika_url: 'https://www.krisdika.go.th/', mirror_url: 'https://deka.in.th/laws/cpc', total_articles: 252, planned: true },
    { id: 'ccp', short: 'ป.วิ.พ.', name: 'ประมวลกฎหมายวิธีพิจารณาความแพ่ง', official_name: 'ประมวลกฎหมายวิธีพิจารณาความแพ่ง พ.ศ. 2477', enacted: '2477', color: 'var(--c-repute)', official_url: 'https://www.ratchakitcha.soc.go.th/', krisdika_url: 'https://www.krisdika.go.th/', mirror_url: 'https://deka.in.th/laws/ccp', total_articles: 310, planned: true },
    { id: 'labour', short: 'พ.ร.บ.คุ้มครองแรงงาน', name: 'พระราชบัญญัติคุ้มครองแรงงาน พ.ศ. 2541', official_name: 'พระราชบัญญัติคุ้มครองแรงงาน พ.ศ. 2541', enacted: '2541', color: 'var(--c-labour)', official_url: 'https://www.ratchakitcha.soc.go.th/', krisdika_url: 'https://www.krisdika.go.th/', total_articles: 153, planned: true },
    { id: 'computer', short: 'พ.ร.บ.คอมพิวเตอร์ฯ', name: 'พระราชบัญญัติว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์ พ.ศ. 2550', official_name: 'พระราชบัญญัติว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์ พ.ศ. 2550 และที่แก้ไขเพิ่มเติม (ฉบับที่ 2) พ.ศ. 2560', enacted: '2550', color: 'var(--c-cyber)', official_url: 'https://www.ratchakitcha.soc.go.th/', krisdika_url: 'https://www.krisdika.go.th/', total_articles: 28, planned: true },
    { id: 'pdpa', short: 'PDPA', name: 'พระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562', official_name: 'พระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562', enacted: '2562', color: 'var(--c-pdpa)', official_url: 'https://www.ratchakitcha.soc.go.th/', krisdika_url: 'https://www.krisdika.go.th/', total_articles: 97, planned: true },
    { id: 'consumer', short: 'พ.ร.บ.คุ้มครองผู้บริโภค', name: 'พระราชบัญญัติคุ้มครองผู้บริโภค พ.ศ. 2522', official_name: 'พระราชบัญญัติคุ้มครองผู้บริโภค พ.ศ. 2522 และที่แก้ไขเพิ่มเติม', enacted: '2522', color: 'var(--c-consumer)', official_url: 'https://www.ratchakitcha.soc.go.th/', krisdika_url: 'https://www.krisdika.go.th/', total_articles: 50, planned: true },
  ];

  /* ---------- หมวดหมู่เหตุการณ์ (Simulator/Quiz) ---------- */
  RAW.categories = [
    { id: 'general', name: 'หลักทั่วไปของกฎหมายอาญา', icon: 'scale', color: 'var(--c-general)', laws: ['pc'], note: 'บทบัญญัติทั่วไปภาค 1 เช่น การพยายาม ตัวการ ผู้สนับสนุน กรรมเดียว/หลายกรรม อายุความ — ไม่ใช่กลุ่มความผิด จึงไม่มีเหตุการณ์จำลองหรือโจทย์ผูกกับหมวดนี้' },
    { id: 'life', name: 'ความผิดต่อชีวิต', icon: 'heart', color: 'var(--c-life)', laws: ['pc'] },
    { id: 'body', name: 'ความผิดต่อร่างกาย', icon: 'shield', color: 'var(--c-body)', laws: ['pc'] },
    { id: 'property-crime', name: 'ความผิดต่อทรัพย์', icon: 'box', color: 'var(--c-property)', laws: ['pc'] },
    { id: 'liberty', name: 'ความผิดต่อเสรีภาพ', icon: 'unlock', color: 'var(--c-liberty)', laws: ['pc'] },
    { id: 'reputation', name: 'ความผิดต่อชื่อเสียง', icon: 'chat', color: 'var(--c-repute)', laws: ['pc'] },
    { id: 'contract', name: 'สัญญาและหนี้', icon: 'file', color: 'var(--c-contract)', laws: ['ccc'] },
    { id: 'tort', name: 'ละเมิด', icon: 'alert', color: 'var(--c-tort)', laws: ['ccc'] },
    { id: 'family', name: 'ครอบครัวและมรดก', icon: 'home', color: 'var(--c-family)', laws: ['ccc'] },
    { id: 'labour', name: 'แรงงาน', icon: 'briefcase', color: 'var(--c-labour)', laws: ['labour', 'ccc'] },
    { id: 'cyber', name: 'ไซเบอร์/ออนไลน์', icon: 'globe', color: 'var(--c-cyber)', laws: ['computer', 'pc'] },
    { id: 'consumer', name: 'ผู้บริโภค', icon: 'cart', color: 'var(--c-consumer)', laws: ['consumer', 'ccc'] },
    { id: 'pdpa', name: 'ข้อมูลส่วนบุคคล', icon: 'lock', color: 'var(--c-pdpa)', laws: ['pdpa'] },
    { id: 'traffic', name: 'จราจร/อุบัติเหตุ', icon: 'car', color: 'var(--c-traffic)', laws: ['pc', 'ccc'] },
  ];

  /* ---------- โครงสร้างชั้น ----------
     expected = จำนวนมาตราที่ควรมีในช่วง (รวม ทวิ/ตรี แล้ว)
     known_repealed = เลขมาตราที่ถูกยกเลิกไปแล้ว จึงไม่นับว่า "ขาด" */
  RAW.structure = [
    /* ============ ประมวลกฎหมายอาญา ============ */
    {
      law: 'pc', kind: 'part', id: 'pc-p2', title: 'ภาค 2 ความผิด', from: 107, to: 366,
      children: [
        {
          kind: 'title', id: 'pc-p2-t10', title: 'ลักษณะ 10 ความผิดเกี่ยวกับชีวิตและร่างกาย', from: 288, to: 308,
          children: [
            { kind: 'chapter', id: 'pc-p2-t10-c1', title: 'หมวด 1 ความผิดต่อชีวิต', from: 288, to: 294, expected: 7, category: 'life' },
            { kind: 'chapter', id: 'pc-p2-t10-c2', title: 'หมวด 2 ความผิดต่อร่างกาย', from: 295, to: 300, expected: 6, category: 'body' },
            { kind: 'chapter', id: 'pc-p2-t10-c3', title: 'หมวด 3 ความผิดฐานทำให้แท้งลูก', from: 301, to: 305, expected: 5, category: 'life', note: '301, 302, 303, 304, 305 — ยืนยันขอบเขตจากตัวบทจริงที่ดึงจาก ThaiDeka เมื่อ 2026-12-02: ทั้งห้ามาตราว่าด้วยการทำให้แท้งลูก (301 หญิงทำให้ตนเองแท้งลูก, 302 ทำให้หญิงแท้งลูกโดยยินยอม, 303 โดยไม่ยินยอม, 304 พยายามไม่ต้องรับโทษ, 305 ข้อยกเว้นผู้ประกอบวิชาชีพเวชกรรม)' },
            { kind: 'chapter', id: 'pc-p2-t10-c4', title: 'หมวด 4 ความผิดฐานทอดทิ้งเด็ก คนป่วยเจ็บหรือคนไร้ความสามารถ', from: 306, to: 308, expected: 3, category: 'life', note: '306, 307, 308 — ยืนยันขอบเขตจากตัวบทจริงที่ดึงจาก ThaiDeka เมื่อ 2026-12-02: ทั้งสามมาตราว่าด้วยการทอดทิ้ง (306 ทอดทิ้งเด็กอายุไม่เกินเก้าปี, 307 ทอดทิ้งผู้พึ่งตนเองมิได้โดยผู้มีหน้าที่ดูแล, 308 เป็นเหตุให้ถึงแก่ความตายหรือรับอันตรายสาหัส)' },
          ],
        },
        {
          kind: 'title', id: 'pc-p2-t11', title: 'ลักษณะ 11 ความผิดเกี่ยวกับเสรีภาพและชื่อเสียง', from: 309, to: 333,
          note: 'ขอบเขตหมวดทั้งสามยืนยันจากตัวบทจริงที่ดึงจาก ThaiDeka (ตรวจซ้ำ 2026-12-03): มาตรา 325 และมาตรา 333 ต่างขึ้นต้นด้วย “ความผิดในหมวดนี้เป็นความผิดอันยอมความได้” จึงเป็นตัวปิดหมวด 2 และหมวด 3 ที่ชัดเจน ส่วนมาตรา 321 ปิดหมวด 1 ด้วยการระบุเจาะจงว่า “ความผิดตามมาตรา ๓๐๙ วรรคแรก มาตรา ๓๑๐ วรรคแรก และมาตรา ๓๑๑ วรรคแรก เป็นความผิดอันยอมความได้” · ชื่อลักษณะใช้คำว่า “เกี่ยวกับ” ให้ตรงกับลักษณะอื่นในไฟล์นี้ (ลักษณะ 10 ความผิดเกี่ยวกับชีวิตและร่างกาย, ลักษณะ 12 ความผิดเกี่ยวกับทรัพย์) และตรงกับสารบบของประมวลกฎหมายอาญา — ควรเทียบเคียงกับราชกิจจานุเบกษาอีกครั้งก่อนใช้อ้างอิงอย่างเป็นทางการ',
          children: [
            { kind: 'chapter', id: 'pc-p2-t11-c1', title: 'หมวด 1 ความผิดต่อเสรีภาพ', from: 309, to: 321, expected: 16, category: 'liberty', suffixes: { 310: ['ทวิ'], 312: ['ทวิ', 'ตรี'] }, note: '309, 310, 310 ทวิ, 311, 312, 312 ทวิ, 312 ตรี, 313-321 — ครอบคลุมข่มขืนใจ หน่วงเหนี่ยวกักขัง การเอาคนลงเป็นทาส เรียกค่าไถ่ พรากเด็กและผู้เยาว์ พาคนออกนอกราชอาณาจักร และบทยอมความได้' },
            { kind: 'chapter', id: 'pc-p2-t11-c2', title: 'หมวด 2 ความผิดฐานเปิดเผยความลับ', from: 322, to: 325, expected: 4, category: 'reputation', note: '322, 323, 324, 325 — ขอบเขตยืนยันจากตัวบท: มาตรา 325 ปิดหมวดด้วยข้อความ “ความผิดในหมวดนี้เป็นความผิดอันยอมความได้”' },
            { kind: 'chapter', id: 'pc-p2-t11-c3', title: 'หมวด 3 ความผิดฐานหมิ่นประมาท', from: 326, to: 333, expected: 8, category: 'reputation', note: '326-333 — ขอบเขตยืนยันจากตัวบท: มาตรา 333 ปิดหมวดด้วยข้อความ “ความผิดในหมวดนี้เป็นความผิดอันยอมความได้” และทุกมาตราระหว่าง 326-333 ระบบต้นทางติดป้ายหัวข้อ “หมิ่นประมาท” กำกับไว้' },
          ],
        },
        {
          kind: 'title', id: 'pc-p2-t12', title: 'ลักษณะ 12 ความผิดเกี่ยวกับทรัพย์', from: 334, to: 366,
          children: [
            { kind: 'chapter', id: 'pc-p2-t12-c1', title: 'หมวด 1 ความผิดฐานลักทรัพย์และวิ่งราวทรัพย์', from: 334, to: 336, expected: 5, category: 'property-crime', suffixes: { 335: ['ทวิ'], 336: ['ทวิ'] }, note: '334, 335, 335 ทวิ, 336, 336 ทวิ' },
            { kind: 'chapter', id: 'pc-p2-t12-c2', title: 'หมวด 2 ความผิดฐานกรรโชก รีดเอาทรัพย์ ชิงทรัพย์ และปล้นทรัพย์', from: 337, to: 340, expected: 7, category: 'property-crime', suffixes: { 339: ['ทวิ'], 340: ['ทวิ', 'ตรี'] }, note: '337, 338, 339, 339 ทวิ, 340, 340 ทวิ, 340 ตรี' },
            { kind: 'chapter', id: 'pc-p2-t12-c3', title: 'หมวด 3 ความผิดฐานฉ้อโกง', from: 341, to: 348, expected: 8, category: 'property-crime' },
            { kind: 'chapter', id: 'pc-p2-t12-c4', title: 'หมวด 4 ความผิดฐานโกงเจ้าหนี้', from: 349, to: 351, expected: 3, category: 'property-crime' },
            { kind: 'chapter', id: 'pc-p2-t12-c5', title: 'หมวด 5 ความผิดฐานยักยอก', from: 352, to: 356, expected: 5, category: 'property-crime' },
            { kind: 'chapter', id: 'pc-p2-t12-c6', title: 'หมวด 6 ความผิดฐานรับของโจร', from: 357, to: 357, expected: 1, category: 'property-crime' },
            { kind: 'chapter', id: 'pc-p2-t12-c7', title: 'หมวด 7 ความผิดฐานทำให้เสียทรัพย์', from: 358, to: 361, expected: 5, category: 'property-crime', suffixes: { 360: ['ทวิ'] }, note: '358, 359, 360, 360 ทวิ, 361' },
            { kind: 'chapter', id: 'pc-p2-t12-c8', title: 'หมวด 8 ความผิดฐานบุกรุก', from: 362, to: 366, expected: 5, category: 'property-crime' },
          ],
        },
        /* ลักษณะอื่นของภาค 2 — ประกาศเป็น placeholder เพื่อไม่ให้ระบบอ้างตัวเลขที่ยังไม่ตรวจ */
        { kind: 'title', id: 'pc-p2-t1', title: 'ลักษณะ 1 ความผิดเกี่ยวกับความมั่นคงแห่งราชอาณาจักร', placeholder: true, roadmap: 'P3' },
        { kind: 'title', id: 'pc-p2-t2', title: 'ลักษณะ 2 ความผิดเกี่ยวกับการปกครอง', placeholder: true, roadmap: 'P3' },
        { kind: 'title', id: 'pc-p2-t3', title: 'ลักษณะ 3 ความผิดเกี่ยวกับการยุติธรรม', placeholder: true, roadmap: 'P3' },
        { kind: 'title', id: 'pc-p2-t4', title: 'ลักษณะ 4 ความผิดเกี่ยวกับศาสนา', placeholder: true, roadmap: 'P3' },
        { kind: 'title', id: 'pc-p2-t5', title: 'ลักษณะ 5 ความผิดเกี่ยวกับความสงบสุขของประชาชน', placeholder: true, roadmap: 'P3' },
        { kind: 'title', id: 'pc-p2-t6', title: 'ลักษณะ 6 ความผิดเกี่ยวกับการก่อให้เกิดภยันตรายต่อประชาชน', placeholder: true, roadmap: 'P3' },
        { kind: 'title', id: 'pc-p2-t7', title: 'ลักษณะ 7 ความผิดเกี่ยวกับการปลอมและการแปลง', placeholder: true, roadmap: 'P3' },
        { kind: 'title', id: 'pc-p2-t9', title: 'ลักษณะ 9 ความผิดเกี่ยวกับเพศ', placeholder: true, roadmap: 'P3' },
      ],
    },
    {
      law: 'pc', kind: 'part', id: 'pc-p1', title: 'ภาค 1 บทบัญญัติทั่วไป', from: 1, to: 106,
      note: 'โครงสร้างลักษณะ/หมวดของภาค 1 ยืนยันสองชั้นเมื่อ 2026-12-03: (1) เทียบกับสารบบที่เผยแพร่สาธารณะ (drthawip.com/criminalcode/1-2 และ /1-3 ซึ่งแสดง ลักษณะ 1 มาตรา 1-101 และ ลักษณะ 2 มาตรา 102-106 พร้อมหมวด 1-9) และ (2) ตรวจกับตัวบทจริงของมาตราหัวท้ายทุกช่วงใน tools/raw ซึ่งตรงกันทุกจุด — ม.1 เป็นบทนิยาม, ม.2 เป็นหลักไม่มีความผิดไม่มีโทษโดยไม่มีกฎหมาย, ม.17 ขยายบทภาค 1 ไปใช้กับความผิดตามกฎหมายอื่น (ปิดหมวด 2), ม.18 บัญญัติชนิดของโทษ, ม.39 บัญญัติวิธีการเพื่อความปลอดภัย, ม.58 เป็นบทสุดท้ายเรื่องทัณฑ์บน/การรอลงอาญา, ม.59 ว่าด้วยเจตนาและประมาท, ม.80 ว่าด้วยการพยายาม, ม.83 ว่าด้วยตัวการ, ม.90 ว่าด้วยกรรมเดียวผิดกฎหมายหลายบท, ม.92 ว่าด้วยการทำความผิดอีก, ม.95 ว่าด้วยอายุความ, ม.101 ปิดหมวดอายุความ, ม.102 นิยามความผิดลหุโทษ และ ม.106 ปิดภาค 1 · ชื่อลักษณะ/หมวดคัดจากสารบบสาธารณะ มิใช่จากฐานข้อมูลศาล (หน้า ThaiDeka ที่ scrape มาไม่มี breadcrumb ของโครงสร้างเลย) จึงควรเทียบเคียงกับราชกิจจานุเบกษาก่อนใช้อ้างอิงอย่างเป็นทางการ',
      children: [
        {
          kind: 'title', id: 'pc-p1-t1', title: 'ลักษณะ 1 บทบัญญัติที่ใช้แก่ความผิดทั่วไป', from: 1, to: 101,
          children: [
            { kind: 'chapter', id: 'pc-p1-t1-c1', title: 'หมวด 1 บทนิยาม', from: 1, to: 1, expected: 1, category: 'general', note: 'นิยามศัพท์ที่ใช้ตลอดประมวลกฎหมาย เช่น โดยทุจริต อาวุธ ใช้กำลังประทุษร้าย เอกสาร เคหสถาน กลางคืน' },
            { kind: 'chapter', id: 'pc-p1-t1-c2', title: 'หมวด 2 การใช้กฎหมายอาญา', from: 2, to: 17, expected: 16, category: 'general', note: 'หลักไม่มีความผิดและไม่มีโทษโดยไม่มีกฎหมาย ผลของการยกเลิกกฎหมาย เขตการใช้กฎหมายอาญาในราชอาณาจักร และการกระทำนอกราชอาณาจักร' },
            { kind: 'chapter', id: 'pc-p1-t1-c3', title: 'หมวด 3 โทษและวิธีการเพื่อความปลอดภัย', from: 18, to: 58, expected: 41, category: 'general', note: 'ชนิดของโทษ (ม.18) การลดโทษและเพิ่มโทษ การรอลงอาญา ทัณฑ์บน และการกักกัน' },
            { kind: 'chapter', id: 'pc-p1-t1-c4', title: 'หมวด 4 ความรับผิดในทางอาญา', from: 59, to: 79, expected: 21, category: 'general', roadmap: 'P2', note: 'เจตนาและประมาท (ม.59) ความสำคัญผิด (ม.60-62) จำเลยวิกลจริต บันดาลโทสะ (ม.72) ป้องกันโดยชอบด้วยกฎหมาย (ม.68) ภาวะจำเป็น ความยินยอม และความรับผิดตามช่วงอายุ' },
            { kind: 'chapter', id: 'pc-p1-t1-c5', title: 'หมวด 5 การพยายามกระทำความผิด', from: 80, to: 82, expected: 3, category: 'general' },
            { kind: 'chapter', id: 'pc-p1-t1-c6', title: 'หมวด 6 ตัวการและผู้สนับสนุน', from: 83, to: 89, expected: 7, category: 'general' },
            { kind: 'chapter', id: 'pc-p1-t1-c7', title: 'หมวด 7 การกระทำความผิดหลายบทหรือหลายกระทง', from: 90, to: 91, expected: 2, category: 'general' },
            { kind: 'chapter', id: 'pc-p1-t1-c8', title: 'หมวด 8 การกระทำความผิดอีก', from: 92, to: 94, expected: 3, category: 'general', note: 'การเพิ่มโทษผู้ที่เคยต้องคำพิพากษาให้ลงโทษจำคุกแล้วกลับมากระทำความผิดอีก และข้อยกเว้นสำหรับความผิดประมาท ความผิดลหุโทษ และผู้กระทำที่อายุต่ำกว่าสิบแปดปี' },
            { kind: 'chapter', id: 'pc-p1-t1-c9', title: 'หมวด 9 อายุความ', from: 95, to: 101, expected: 7, category: 'general', note: 'อายุความฟ้องคดีอาญา อายุความในคดีที่ผู้เสียหายไม่ร้องทุกข์ภายในกำหนด และอายุความการบังคับตามคำพิพากษา' },
          ],
        },
        {
          kind: 'title', id: 'pc-p1-t2', title: 'ลักษณะ 2 บทบัญญัติที่ใช้แก่ความผิดลหุโทษ', from: 102, to: 106, expected: 5, category: 'general',
          note: 'นิยามความผิดลหุโทษ (ม.102) และหลักผ่อนปรนที่ใช้กับความผิดลหุโทษ เช่น กระทำโดยไม่มีเจตนาก็เป็นความผิด (ม.104) พยายามไม่ต้องรับโทษ (ม.105) ผู้สนับสนุนไม่ต้องรับโทษ (ม.106)',
          children: [
            { kind: 'chapter', id: 'pc-p1-t2-c1', title: 'บทบัญญัติที่ใช้แก่ความผิดลหุโทษ', from: 102, to: 106, expected: 5, category: 'general', note: 'ลักษณะ 2 มิได้แบ่งออกเป็นหมวดในสารบบของประมวลกฎหมายอาญา จึงประกาศเป็นช่วงเดียวครอบคลุมทั้งลักษณะ (ม.102-106) เพื่อให้ทุกมาตรามีการจัดหมวดตามที่แบบข้อมูลและ validator กำหนด — มิใช่การยืนยันว่ากฎหมายมีหมวดย่อยอยู่จริง' },
          ],
        },
      ],
    },
    { law: 'pc', kind: 'part', id: 'pc-p3', title: 'ภาค 3 ความผิดลหุโทษ', placeholder: true, roadmap: 'P3' },

    /* ============ ประมวลกฎหมายแพ่งและพาณิชย์ ============ */
    {
      law: 'ccc', kind: 'book', id: 'ccc-b2', title: 'บรรพ 2 หนี้', from: 194, to: 448,
      children: [
        {
          kind: 'title', id: 'ccc-b2-t5', title: 'ลักษณะ 5 ละเมิด', from: 420, to: 448,
          children: [
            { kind: 'chapter', id: 'ccc-b2-t5-c1', title: 'หมวด 1 ความรับผิดเพื่อละเมิด', from: 420, to: 437, expected: 18, category: 'tort' },
            { kind: 'chapter', id: 'ccc-b2-t5-c2', title: 'หมวด 2 ค่าสินไหมทดแทนเพื่อละเมิด', from: 438, to: 448, expected: 11, category: 'tort' },
          ],
        },
        { kind: 'title', id: 'ccc-b2-t1', title: 'ลักษณะ 1 บทเบ็ดเสร็จทั่วไป (ม.194-232)', placeholder: true, roadmap: 'P2', note: 'เนื้อหาหลัก: ม.194 นิยามหนี้, ม.213 การบังคับชำระหนี้, ม.215-216 ผลแห่งการผิดนัด, ม.219 พ้นวิสัย, ม.222 ค่าสินไหมทดแทน' },
        { kind: 'title', id: 'ccc-b2-t2', title: 'ลักษณะ 2 สัญญา (ม.354-397)', placeholder: true, roadmap: 'P2' },
        { kind: 'title', id: 'ccc-b2-t3', title: 'ลักษณะ 3 จัดการงานนอกสั่ง (ม.398-405)', placeholder: true, roadmap: 'P3' },
        { kind: 'title', id: 'ccc-b2-t4', title: 'ลักษณะ 4 ลาภมิควรได้ (ม.406-419)', placeholder: true, roadmap: 'P3' },
      ],
    },
    {
      law: 'ccc', kind: 'book', id: 'ccc-b3', title: 'บรรพ 3 เอกเทศสัญญา', from: 453, to: 1434,
      children: [
        {
          kind: 'title', id: 'ccc-b3-t1', title: 'ลักษณะ 1 ซื้อขาย', from: 453, to: 517,
          children: [
            { kind: 'chapter', id: 'ccc-b3-t1-c1', title: 'หมวด 1 สภาพและหลักทั่วไปของการซื้อขาย', from: 453, to: 460, expected: 8, category: 'contract' },
            {
              kind: 'chapter', id: 'ccc-b3-t1-c2', title: 'หมวด 2 หน้าที่และความรับผิดของผู้ขาย', from: 461, to: 485, expected: 25, category: 'contract',
              children: [
                { kind: 'section', id: 'ccc-b3-t1-c2-s1', title: 'ส่วนที่ 1 การส่งมอบ', from: 461, to: 471, expected: 11, category: 'contract' },
                { kind: 'section', id: 'ccc-b3-t1-c2-s2', title: 'ส่วนที่ 2 ความรับผิดเพื่อชำรุดบกพร่อง', from: 472, to: 474, expected: 3, category: 'contract' },
                { kind: 'section', id: 'ccc-b3-t1-c2-s3', title: 'ส่วนที่ 3 ความรับผิดในการรอนสิทธิ', from: 475, to: 482, expected: 8, category: 'contract' },
                { kind: 'section', id: 'ccc-b3-t1-c2-s4', title: 'ส่วนที่ 4 ข้อสัญญาว่าจะไม่ต้องรับผิด', from: 483, to: 485, expected: 3, category: 'contract' },
              ],
            },
            { kind: 'chapter', id: 'ccc-b3-t1-c3', title: 'หมวด 3 หน้าที่ของผู้ซื้อ', from: 486, to: 490, expected: 5, category: 'contract' },
            {
              kind: 'chapter', id: 'ccc-b3-t1-c4', title: 'หมวด 4 การซื้อขายเฉพาะอย่าง', from: 491, to: 517, expected: 27, category: 'contract',
              children: [
                { kind: 'section', id: 'ccc-b3-t1-c4-s1', title: 'ส่วนที่ 1 ขายฝาก', from: 491, to: 502, expected: 12, category: 'contract' },
                { kind: 'section', id: 'ccc-b3-t1-c4-s2', title: 'ส่วนที่ 2 ขายตามตัวอย่าง ขายตามคำพรรณนา และขายเผื่อชอบ', from: 503, to: 508, expected: 6, category: 'contract' },
                { kind: 'section', id: 'ccc-b3-t1-c4-s3', title: 'ส่วนที่ 3 ขายทอดตลาด', from: 509, to: 517, expected: 9, category: 'contract' },
              ],
            },
          ],
        },
        { kind: 'title', id: 'ccc-b3-t2', title: 'ลักษณะ 2 แลกเปลี่ยน (ม.518-520)', placeholder: true, roadmap: 'P3' },
        { kind: 'title', id: 'ccc-b3-t3', title: 'ลักษณะ 3 ให้ (ม.521-536)', placeholder: true, roadmap: 'P3' },
        { kind: 'title', id: 'ccc-b3-t4', title: 'ลักษณะ 4 เช่าทรัพย์สิน (ม.537-571/9)', placeholder: true, roadmap: 'P1', note: 'ผู้ใช้ถามถึง "เช่าห้อง" บ่อย — ควรนำเข้าในชุดถัดไป' },
        { kind: 'title', id: 'ccc-b3-t5', title: 'ลักษณะ 5 เช่าซื้อ (ม.572-574)', placeholder: true, roadmap: 'P2' },
        { kind: 'title', id: 'ccc-b3-t6', title: 'ลักษณะ 6 จ้างแรงงาน (ม.575-587)', placeholder: true, roadmap: 'P2' },
        { kind: 'title', id: 'ccc-b3-t7', title: 'ลักษณะ 7 จ้างทำของ (ม.587-607)', placeholder: true, roadmap: 'P2' },
        { kind: 'title', id: 'ccc-b3-t8', title: 'ลักษณะ 8 รับขน (ม.608-640)', placeholder: true, roadmap: 'P3' },
        { kind: 'title', id: 'ccc-b3-t9', title: 'ลักษณะ 9 ยืม (ม.640-661)', placeholder: true, roadmap: 'P2' },
        { kind: 'title', id: 'ccc-b3-t10', title: 'ลักษณะ 10 ฝากทรัพย์ (ม.659-679/1)', placeholder: true, roadmap: 'P3' },
      ],
    },
    { law: 'ccc', kind: 'book', id: 'ccc-b1', title: 'บรรพ 1 หลักทั่วไป', placeholder: true, roadmap: 'P2', note: 'บุคคล, นิติกรรม, ระยะเวลา, อายุความ — พื้นฐานที่ต้องมีก่อนเรียนบรรพอื่น' },
    { law: 'ccc', kind: 'book', id: 'ccc-b4', title: 'บรรพ 4 ทรัพย์สิน', placeholder: true, roadmap: 'P2', note: 'กรรมสิทธิ์, ครอบครอง, ภาระจำยอม, จำนอง/จำนำ' },
    { law: 'ccc', kind: 'book', id: 'ccc-b5', title: 'บรรพ 5 ครอบครัว', placeholder: true, roadmap: 'P1' },
    { law: 'ccc', kind: 'book', id: 'ccc-b6', title: 'บรรพ 6 มรดก', placeholder: true, roadmap: 'P1' },
  ];

  /* ---------- หมวดที่ยังไม่ได้นำเข้า: ประกาศช่วงมาตราที่ "รู้แน่" จาก sitemap ---------- */
  RAW.known_inventory = {
    pc: { min: 1, max: 398, distinct_numbers: 461, source: 'sitemap.xml ของ ThaiDeka (deka.in.th)', note: 'นับรวมมาตรา ทวิ/ตรี และมาตราที่ถูกเพิ่มใหม่ เช่น 135/1' },
    ccc: { min: 4, max: 1755, distinct_numbers: 1727, source: 'sitemap.xml ของ ThaiDeka (deka.in.th)', note: 'เลขที่ขาดช่วง 1246, 1274-1297 เป็นมาตราที่ยกเลิกไปแล้วในการตรวจชำระ' },
  };
})();
