# คู่มือเพิ่มเนื้อหา (มาตรา / เหตุการณ์ / ข้อสอบ / ศัพท์)

เว็บนี้แยก **ข้อมูล** ออกจาก **โค้ด** โดยสิ้นเชิง: โค้ดใน `js/` ไม่รู้จักเนื้อหาใด ๆ เลย
เนื้อหาทั้งหมดอยู่ใน `data/` และถูกโหลดตามบัญชีใน `data/manifest.js`

> หลักเหล็ก: ห้ามแต่งตัวบทกฎหมายและห้ามแต่งเลขฎีกา
> ตัวบทต้องมาจากแหล่งที่ดึงได้จริง (ดูหัวข้อ "ตัวบท") และเลขฎีกาต้องคัดจาก `tools/show.mjs`

---

## 0) ภาพรวมไฟล์

```
thai-law-lab/
├── index.html                 # เปลือกเว็บ (ไม่ต้องแก้เมื่อเพิ่มเนื้อหา)
├── css/app.css                # design system
├── js/                        # โค้ดแอป — ไม่ต้องแก้เมื่อเพิ่มเนื้อหา
├── data/
│   ├── manifest.js            # ★ บัญชีไฟล์ข้อมูล: เพิ่มเนื้อหา = เพิ่มบรรทัดที่นี่
│   ├── structure.js           # ★ โครงสร้างชั้น (บรรพ/ภาค→ลักษณะ→หมวด→ส่วน) + หมวดเหตุการณ์
│   ├── sources.js             # แหล่งอ้างอิงกลาง
│   ├── glossary.js            # อรรถาภิธาน (tooltip)
│   ├── laws/*.js              # ตัวบท — สร้างโดย tools/build-data.mjs (ห้ามแก้ด้วยมือ)
│   ├── annotations/*.json     # ★ คำอธิบายรายมาตรา (แก้ด้วยมือได้)
│   ├── scenarios/*.js         # ★ เหตุการณ์จำลอง
│   └── quiz/*.js              # ★ ธนาคารโจทย์
├── tools/
│   ├── scrape.mjs             # ดึงตัวบท+ฎีกา จาก deka.in.th
│   ├── build-data.mjs         # raw → data/laws/*.js + รายงาน coverage + ตรวจ integrity
│   ├── validate.mjs           # ตรวจ schema/id/sources/gap ทั้งโปรเจกต์
│   ├── show.mjs               # ดูตัวบท+ฎีกาจริงของมาตราใด ๆ
│   ├── list-cases.mjs         # รายชื่อฎีกาจริงรายมาตรา
│   ├── headings.json          # ชื่อเรื่องสั้นรายมาตราที่ตรวจทานแล้ว
│   ├── target_urls.txt        # บัญชี URL มาตราที่จะ scrape
│   └── uitest.sh              # โหลดทุก route ด้วย headless Chrome
└── docs/
    ├── DATA-SCHEMA.md         # สัญญาข้อมูลฉบับเต็ม (อ่านก่อนเขียนเนื้อหา)
    ├── ADDING-CONTENT.md      # ไฟล์นี้
    └── COVERAGE.md            # รายงานความครอบคลุม (สร้างใหม่ได้ทุกเมื่อ)
```

สัญลักษณะ ★ = ไฟล์ที่คุณเพิ่ม/แก้เนื้อหาได้โดยตรง

---

## 1) เพิ่ม "คำอธิบาย" ให้มาตราที่มีตัวบทแล้ว (งานที่พบบ่อยที่สุด)

ตัวบทอยู่ใน `data/laws/*.js` แล้ว คุณเพิ่มได้เฉพาะส่วนคำอธิบาย ผ่าน `data/annotations/*.json`

1. ดูตัวบทและฎีกาจริงก่อน:
   ```bash
   node tools/show.mjs pc:341          # ตัวบท + ฎีกาจริงพร้อมใจความ
   ```
2. สร้าง/แก้ไฟล์ เช่น `data/annotations/pc-fraud.json`:
   ```json
   {
     "pc:341": {
       "plain_explanation": "ฉ้อโกงคือการโกหกหรือปิดบังความจริงเพื่อให้เหยื่อส่งมอบทรัพย์…",
       "elements": [
         { "label": "องค์ประกอบภายนอก", "text": "มีการหลอกลวงด้วยการแสดงข้อความอันเป็นเท็จ หรือปกปิดข้อความจริงที่ควรบอก" },
         { "label": "องค์ประกอบภายใน", "text": "เจตนาทุจริต เพื่อเอาทรัพย์สินไป" }
       ],
       "examples": [ { "title": "เข้าองค์ประกอบ", "text": "…" } ],
       "notes": "…",
       "compare": "ต่างจาก ม.352 ตรงที่…",
       "sources": [ { "type": "case", "number": "1234/2567", "citation": "คำพิพากษาศาลฎีกาที่ 1234/2567", "url": "https://deka.in.th/deka/2567-1234", "checked": true, "note": "ใจความย่อคัดจาก show.mjs" } ]
     }
   }
   ```
   - ไม่ต้องใส่ `text` / `heading` (ระบบเป็นเจ้าของ)
   - อ้างมาตราอื่นในข้อความด้วยเลขอารบิก เช่น `มาตรา 352` → เว็บจะลิงก์ให้เอง
3. สร้างข้อมูลใหม่และตรวจ:
   ```bash
   node tools/build-data.mjs && node tools/validate.mjs
   ```

---

## 2) เพิ่ม "มาตราใหม่" (นำเข้าตัวบทเพิ่ม)

### 2.1 ดึงตัวบทจากฐานข้อมูลศาล
1. เพิ่ม URL มาตราใน `tools/target_urls.txt` รูปแบบ `https://deka.in.th/laws/<code>/<เลข>`
   - code: `pc` = ป.อ., `ccc` = ป.พ.พ., `cpc` = ป.วิ.อ., `ccp` = ป.วิ.พ.
   - มาตรา ทวิ/ตรี: `https://deka.in.th/laws/pc/335%20%E0%B8%97%E0%B8%A7%E0%B8%B4` (เว้นวรรค = `%20`)
   - ดูบัญชี URL ที่มีอยู่ทั้งหมดได้จาก `tools/pc_urls.txt` / `tools/ccc_urls.txt` (มาจาก sitemap จริง)
2. ดึง:
   ```bash
   node tools/scrape.mjs            # ข้ามไฟล์ที่มีอยู่แล้วโดยอัตโนมัติ ปลอดภัยต่อการรันซ้ำ
   ```
3. เพิ่มชื่อเรื่องสั้นใน `tools/headings.json` (key = `pc:349` ฯลฯ) — ตรวจกับตัวบทจริงก่อนเสมอ

### 2.2 ประกาศโครงสร้าง
แก้ `data/structure.js`: เพิ่ม/ขยายช่วง `from`/`to`/`expected`/`suffixes` ในโหนดที่เหมาะสม
- ถ้ายังไม่แน่ใจขอบเขต **ห้ามเดา** — ให้ใส่ `placeholder: true` พร้อม `note` (ระบบจะแสดงเป็น "รอตรวจโครงสร้าง" และไม่อ้างตัวเลข)
- `expected` = จำนวนมาตราที่ควรมีในช่วง (รวม ทวิ/ตรี)

### 2.3 สร้างและตรวจ
```bash
node tools/build-data.mjs     # สร้าง data/laws/*.js + รายงาน coverage + ตรวจว่าจัดวรรคไม่ทำตัวอักษรหาย
node tools/validate.mjs       # ต้องไม่มี ERROR
```
หากต้องการให้มาตราใหม่ไปโผล่ในไฟล์ `data/laws/<ชื่อ>.js` ใหม่ ให้เพิ่ม chunk ในส่วน `CHUNKS` ของ `tools/build-data.mjs` แล้วเพิ่มชื่อไฟล์ใน `data/manifest.js`

---

## 3) เพิ่มเหตุการณ์จำลอง (Simulator)

1. อ่าน `docs/DATA-SCHEMA.md` หัวข้อ 2 (มีรายการ scene/character/object ที่ใช้ได้ทั้งหมด)
2. สร้างไฟล์ใหม่ เช่น `data/scenarios/batch-c.js` (คัดลอกโครงจากไฟล์เดิม)
3. เพิ่มชื่อไฟล์ใน `data/manifest.js` → `scenarios`
4. ตรวจ:
   ```bash
   node tools/validate.mjs
   ```
   ข้อบังคับที่ validator ตรวจ: 3–6 ฉากต่อเรื่อง, ทุกฉากมี scene+characters+caption,
   id ใน `expected.articles` มีอยู่จริง, sources ≥ 1, scoring รวม 100, id ไม่ซ้ำ

เคล็ดลับภาพ: ดูคลังภาพทั้งหมดได้โดยเปิด `js/svg/scenes.js` → `TLL.svg.LIBRARY`
หรือรันสคริปต์เล็ก ๆ เพื่อเจนหน้า preview แล้วเปิดในเบราว์เซอร์

---

## 4) เพิ่มข้อสอบ

1. อ่าน `docs/DATA-SCHEMA.md` หัวข้อ 3
2. สร้าง `data/quiz/<ชื่อ>.js` — ตั้ง prefix id ของตัวเองกันชน (เช่น `q-pc2-`)
3. เพิ่มใน `data/manifest.js` → `quiz`
4. `node tools/validate.mjs` — ตรวจ: ระดับ 1–5, ประเภทโจทย์, ตัวเลือก/คำตอบครบ,
   แต่ละมาตราถูกออกไม่เกิน 4 ข้อ, ทุกข้อมี sources และ explanation

กฎการสุ่ม (อยู่ใน `js/pages/quiz.js`) ทำงานอัตโนมัติ:
- มาตราเดียวกันไม่เกิน 2 ข้อต่อชุด · หมวดเดียวไม่เกิน 40% ในโหมดผสม
- ถ่วงน้ำหนักหมวดที่คะแนนต่ำ/ยังไม่เคยทำ · สลับตัวเลือกทุกครั้ง · ไม่ออกข้อซ้ำจนวนครบธนาคาร

---

## 5) เพิ่มศัพท์ในอรรถาภิธาน

แก้ `data/glossary.js` — เพิ่ม `{ term, def, alias, example, article_ids }`
`article_ids` ต้องเป็น id ที่มีในฐานเท่านั้น (validator ตรวจ)

---

## 6) เพิ่มกฎหมายใหม่ทั้งฉบับ (P2/P3)

1. เพิ่มนิยามกฎหมายใน `data/structure.js` → `RAW.laws` (ใส่ `planned: true` จนกว่าจะนำเข้า)
2. ทำขั้นตอนข้อ 2 สำหรับทุกมาตราที่ต้องการ
3. เพิ่มหมวดเหตุการณ์ใหม่ (ถ้าจำเป็น) ใน `RAW.categories` + เพิ่มสีใน `css/app.css` (`--c-<id>`)
4. เพิ่ม chunk ใน `tools/build-data.mjs` และไฟล์ใน `data/manifest.js`

---

## 7) คำสั่งตรวจสุขภาพโปรเจกต์

```bash
node tools/build-data.mjs --check   # exit 0 ถ้าไม่มี gap จริง / ไม่มี integrity fail
node tools/validate.mjs             # ตรวจ schema + sources + id + gap + ความหลากหลายโจทย์
node tools/validate.mjs --strict    # ถือคำเตือนเป็นความล้มเหลวด้วย
bash tools/uitest.sh                # โหลดทุก route ด้วย headless Chrome ดู console errors
node tools/show.mjs pc:288-300      # อ่านตัวบท+ฎีกาเป็นช่วง
```

รายงานที่สร้างอัตโนมัติ:
- `tools/build-report.json` — coverage รายช่วง + integrity
- `tools/validation-report.json` — ผล validate ล่าสุด
- `docs/COVERAGE.md` — สร้างใหม่ได้ด้วยคำสั่งในไฟล์นั้น
