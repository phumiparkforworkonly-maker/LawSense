# DATA-SCHEMA — สัญญาข้อมูลของ Thai Law Lab

เอกสารนี้คือ **สัญญา (contract)** ระหว่างโค้ดกับไฟล์ข้อมูล ทุกไฟล์ข้อมูลต้องทำตามนี้เป๊ะ
ไม่งั้น `node tools/validate.mjs` จะฟ้อง

## หลักเหล็ก (ห้ามฝ่าฝืน)

1. **ห้ามแต่งหรือเดาตัวบทกฎหมาย** — ตัวบททั้งหมดมาจาก `data/laws/*.js` ซึ่ง build จากแหล่งที่ scrape มาจริง
   ห้ามเขียน `text` ใหม่ในไฟล์อื่น
2. **ห้ามแต่งเลขฎีกา / ชื่อตำรา / URL** — ถ้าไม่มีหลักฐาน ให้เขียน
   `"ยังไม่มีแหล่งอ้างอิงเพิ่มเติม"` และตั้ง `status: "needs_verification"`
3. ทุกรายการ (article / scenario / quiz_item) **ต้องมี `sources` อย่างน้อย 1 รายการ**
4. ใช้เลขอารบิกใน id และใน `article_ids` เสมอ (เช่น `pc:288`, `ccc:420`) —
   ตัวบทใน `text` ใช้เลขไทยตามที่กฎหมายเขียน
5. ทุกไฟล์ข้อมูลเป็น **classic script** ที่ push เข้า `window.TLL_RAW` (ห้ามใช้ ES module, ห้าม import/export)

## article id

รูปแบบ `"<law>:<number>[ <suffix>]"` เช่น `pc:288`, `pc:335 ทวิ`, `pc:340 ตรี`, `ccc:420`
กฎหมายที่มี: `pc` (ป.อ.), `ccc` (ป.พ.พ.) — ส่วน `cpc`/`ccp`/`labour`/`computer`/`pdpa`/`consumer` ยังไม่ได้นำเข้า
**ห้ามอ้าง id ที่ไม่มีในฐาน** (ตรวจด้วย `node tools/validate.mjs`)

มาตราที่มีอยู่จริงในชุดนี้:
- `pc` 288–300, 334–366 (รวม 335 ทวิ, 336 ทวิ, 339 ทวิ, 340 ทวิ, 340 ตรี, 360 ทวิ)
- `ccc` 420–448, 453–517

## source object

```jsonc
{
  "type": "statute" | "case" | "textbook" | "article",
  "citation": "ข้อความอ้างอิงที่แสดงให้ผู้ใช้เห็น",
  "url": "https://…",          // จำเป็นสำหรับ statute; ควรมีสำหรับ case
  "number": "2392/2569",        // จำเป็นสำหรับ case เท่านั้น รูปแบบ N/YYYY
  "checked": true,              // true = เปิดดูจริงในเซสชันนี้
  "note": "ใจความย่อ / หมายเหตุ"
}
```

**แหล่งอ้างอิงกลางที่มีอยู่จริง — ใช้ id เหล่านี้ได้เลย** (นิยามใน `data/sources.js`):
- `src-statute-pc` — ประมวลกฎหมายอาญา (ราชกิจจานุเบกษา)
- `src-statute-ccc` — ประมวลกฎหมายแพ่งและพาณิชย์ (ราชกิจจานุเบกษา)
- `src-krisdika-pc`, `src-krisdika-ccc` — ระบบกฎหมายกลาง กฤษฎีกา
- `src-deka` — ThaiDeka ฐานข้อมูลกฎหมายสำนักงานศาลยุติธรรม

ในไฟล์ scenario/quiz ให้ **อ้างอิงแบบ inline** (ใส่ object เต็ม) ได้เลย ไม่จำเป็นต้องใช้ `$ref`
สำหรับฎีกา: ใช้เฉพาะเลขที่ปรากฏใน `sources` ของมาตราใน `data/laws/*.js` เท่านั้น
(ดึงมาดูได้ด้วย `node tools/list-cases.mjs <article-id>`)

---

## 1) annotations — คำอธิบายเพิ่มเติมรายมาตรา

ไฟล์: `data/annotations/<ชื่อชุด>.json` (JSON ล้วน ไม่ใช่ JS)
โครงสร้าง: object ที่มี key เป็น article id

```jsonc
{
  "pc:288": {
    "plain_explanation": "อธิบายภาษาง่าย ระดับมัธยมปลายเข้าใจได้ 2–5 ประโยค …",
    "elements": [
      { "label": "องค์ประกอบภายนอก", "text": "ผู้ใด ฆ่า ผู้อื่น — การกระทำต้องทำให้บุคคลอื่นตาย …" },
      { "label": "องค์ประกอบภายใน", "text": "เจตนาฆ่า (ตาม ป.อ. ม.59) …" }
    ],
    "examples": [
      { "title": "ตัวอย่างที่เข้าองค์ประกอบ", "text": "…" },
      { "title": "ตัวอย่างที่ไม่เข้าองค์ประกอบ", "text": "…" }
    ],
    "notes": "ข้อสังเกต / จุดที่มักสับสน",
    "compare": "เปรียบเทียบกับมาตราใกล้เคียง เช่น ต่างจาก ม.290 ตรงที่…",
    "status": "verified",
    "sources": [ { "type": "case", "number": "…", "citation": "…", "url": "…", "note": "…" } ]
  }
}
```

### กติกาการเขียน annotations
- `plain_explanation` **บังคับมี** ทุกมาตรา — อธิบายเป็นภาษาง่าย ห้ามคัดลอกตัวบททั้งดุ้น
- `elements` **บังคับมี** อย่างน้อย 2 ข้อ สำหรับมาตราที่เป็นความผิดอาญา
  (แยก องค์ประกอบภายนอก / ภายใน หรือ เงื่อนไขของสิทธิ สำหรับกฎหมายแพ่ง)
- `examples` 1–2 ตัวอย่าง
- `notes` และ `compare` ใส่เมื่อมีสาระจริง (เว้นว่างได้)
- ถ้าอ้างมาตราอื่นในข้อความ ให้เขียนเป็น `มาตรา 288` (เลขอารบิก) — ระบบจะแปลงเป็นลิงก์ให้อัตโนมัติ
- **ห้าม** ใส่ field `text` หรือ `heading` (ระบบจัดการให้)
- `sources` ใน annotation จะถูก **ต่อท้าย** sources ที่ build สร้างให้อัตโนมัติ — ใส่เฉพาะฎีกา/ตำราที่คุณแน่ใจ
- `exclude_cases` (ไม่บังคับ) — array ของเลขฎีกา `"N/YYYY"` ที่ต้องการกันออกจากรายการที่ build
  แนบมาอัตโนมัติ ใช้เมื่อดัชนีของแหล่งผูกคดีที่ใจความเป็นคนละเรื่องกับมาตรานั้นมา
  ข้อมูลใน `tools/raw/` ไม่ถูกแตะต้อง จึงเป็นการควบคุมการนำเสนอ ไม่ใช่การลบหลักฐาน
  `validate.mjs` ตรวจว่าทุกค่าตรงรูปแบบ `N/YYYY`
- ถ้าไม่แน่ใจข้อเท็จจริงทางกฎหมายข้อใด ให้เขียนเท่าที่แน่ใจ แล้วเติมท้ายว่า
  `"⚠ ควรตรวจสอบเพิ่มเติม"` และตั้ง `"status": "needs_verification"`

---

## 2) scenario — เหตุการณ์จำลอง

ไฟล์: `data/scenarios/<ชื่อชุด>.js`

```js
(function () {
  'use strict';
  const RAW = (window.TLL_RAW = window.TLL_RAW || {});
  RAW.scenarios = RAW.scenarios || [];
  RAW.scenarios.push(
  {
    id: "sim-online-fraud-01",
    category: "property-crime",            // ต้องมีใน data/structure.js → RAW.categories
    difficulty: "easy" | "medium" | "hard",
    title: "สั่งของออนไลน์แล้วได้ก้อนอิฐ",
    story: "เรื่องย่อ 3–6 ประโยค เขียนเป็นเหตุการณ์จริงในชีวิตประจำวัน …",
    scenes: [
      { "scene": "online-shop", "characters": [{"role":"buyer","id":"woman-young","emotion":"happy"}],
        "objects": [{"id":"phone"},{"id":"parcel"}], "caption": "คำบรรยายใต้ภาพ 1–2 ประโยค", "mood": "day" },
      …  // 3–6 ฉาก
    ],
    expected: {
      facts: ["ข้อเท็จจริงสำคัญข้อ 1", "ข้อ 2"],          // 2–5 ข้อ
      issues: ["ประเด็นปัญหา 1", "ประเด็น 2"],              // 1–4 ข้อ
      articles: ["pc:341", "ccc:420"],                     // ห้ามอ้าง id ที่ไม่มีในฐาน
      conclusion: "ข้อสรุป: ผิด/ไม่ผิด, ความรับผิด, โทษหรือผลทางแพ่ง 2–5 ประโยค"
    },
    explanation_steps: [
      { "step": "ข้อเท็จจริง", "text": "…" },
      { "step": "ตัวบท", "text": "… (อ้าง มาตรา 341 — ระบบจะลิงก์ให้)" },
      { "step": "องค์ประกอบ", "text": "…" },
      { "step": "ผลทางกฎหมาย", "text": "…" }
    ],
    what_if: [
      { "change": "ถ้าผู้ซื้อโอนเงินไปก่อนโดยยังไม่ได้รับของ", "result": "…", "articles": ["pc:341"] }
    ],
    scoring: { "facts": 25, "issues": 25, "articles": 30, "conclusion": 20 },
    sources: [ … ]
  },
  );
})();
```

### คลังฉาก/ตัวละคร/วัตถุที่ใช้ได้ (ต้องตรงตัว)

**scene** (ฉาก): `home-living` ห้องนั่งเล่น · `bedroom` ห้องนอน · `kitchen` ห้องครัว ·
`house-front` หน้าบ้าน/รั้ว · `condo` ห้องเช่า/คอนโด · `shop` ร้านค้า · `market` ตลาด ·
`mall` ห้าง · `restaurant` ร้านอาหาร · `office` สำนักงาน · `factory` โรงงาน · `warehouse` โกดัง ·
`farm` ไร่/นา · `street` ทางเท้า/ถนนในเมือง · `road` ถนนใหญ่ · `parking` ลานจอดรถ ·
`park` สวนสาธารณะ · `school` โรงเรียน · `hospital` โรงพยาบาล · `police` สถานีตำรวจ ·
`court` ศาล · `bank` ธนาคาร · `temple` วัด · `chat` หน้าจอแชท · `online-shop` หน้าจอร้านค้าออนไลน์ ·
`social` หน้าจอโซเชียลมีเดีย · `night-street` ถนนตอนกลางคืน

**characters.id** (ตัวละคร): `man-young` `man-mid` `man-old` `woman-young` `woman-mid` `woman-old`
`boy` `girl` `police` `judge` `lawyer` `seller` `buyer` `boss` `worker` `doctor` `teacher`
`security` `delivery` `official` `hooded` (บุคคลไม่เปิดเผยตัว)

**characters.role** (บทในเรื่อง — ใช้แสดง label ใต้ตัวละคร): ข้อความไทยอิสระ เช่น `ผู้เสียหาย` `จำเลย` `ผู้ขาย`
**characters.emotion**: `neutral` `happy` `angry` `sad` `surprised` `worried` `pointing` `thinking`
**characters.pose**: `stand` `walk` `sit` `point` `arms-crossed` `run` (ค่าเริ่มต้น `stand`)
**characters.x / y**: ตำแหน่งในพิกัด 0–1000 (x: ซ้าย→ขวา, y: บน→ล่าง) — ใส่ `x` อย่างน้อย, ระบบจัด `y` ให้อัตโนมัติถ้าไม่ใส่

**objects.id**: `money` `wallet` `phone` `laptop` `tablet` `contract` `receipt` `credit-card`
`car` `motorbike` `bicycle` `helmet` `bag` `box` `parcel` `jewelry` `gold` `watch` `land-title`
`key` `lock` `fence` `gate` `wall` `sign` `camera` `cctv` `scale` `gavel` `book` `rice-sack`
`tv` `fridge` `dog` `cat` `tree` `impact` (สัญลักษณ์แรงกระแทก) `warning` `heart` `question`
`chat-bubble` `like` `share` `cart` `price-tag` `briefcase` `tools` `bandage` `crutch` `wheelchair`
`umbrella` `clock` `envelope` `stamp` `flag` `brick`

**mood**: `day` `night` `indoor` `tense`

### กติกา scenario
- **ทุกเหตุการณ์ต้องมีภาพ** — `scenes` อย่างน้อย 3 ฉาก ไม่เกิน 6 ฉาก ทุกฉากต้องมี `scene`, `characters` ≥1, `caption`
- **ห้ามวาดความรุนแรงโจ่งแจ้ง** — เหตุการณ์ทำร้ายร่างกาย/ฆ่า ให้ใช้ `impact` + `bandage` + emotion `worried`/`sad`
  ห้ามใส่อาวุธ และห้ามบรรยายภาพเลือด
- `category` ต้องกระจายอย่างน้อย 10 หมวด (ดูรายการใน `data/structure.js`)
- `expected.articles` ต้องมี ≥1 และต้องเป็น id ที่มีจริง
- `explanation_steps` อย่างน้อย 4 ขั้น: ข้อเท็จจริง → ตัวบท → องค์ประกอบ → ผลทางกฎหมาย
- `what_if` อย่างน้อย 1 รายการ
- `sources` อย่างน้อย 1 รายการ (แนะนำ: statute ของมาตราที่ใช้ + ฎีกาจริงถ้ามี)
- `scoring` ต้องรวมกันได้ 100
- `id` ต้องไม่ซ้ำ และขึ้นต้นด้วย `sim-`

---

## 3) quiz_item — ข้อสอบ

ไฟล์: `data/quiz/<ชื่อชุด>.js`

```js
(function () {
  'use strict';
  const RAW = (window.TLL_RAW = window.TLL_RAW || {});
  RAW.quiz = RAW.quiz || [];
  RAW.quiz.push(
  {
    id: "q-pc288-L1-01",
    category: "life",
    level: 1,                       // 1..5
    type: "mcq",                    // mcq | truefalse | match | fill | order | analysis
    question: "ข้อความโจทย์",
    options: ["ตัวเลือก 1", "ตัวเลือก 2", "ตัวเลือก 3", "ตัวเลือก 4"],   // mcq: 4 ตัว, truefalse: 2 ตัว
    answer: 2,                      // mcq/truefalse = index (0-based); truefalse ใช้ ["ถูก","ผิด"]
    pairs: [["ซ้าย","ขวา"]],        // match อย่างน้อย 2 คู่
    items: ["…","…","…"],           // order: ลำดับที่ถูกต้อง (≥3)
    blanks: [{ "text": "ผู้ใดฆ่าผู้อื่น ต้องระวางโทษประหารชีวิต จำคุกตลอดชีวิต หรือจำคุกตั้งแต่ ___ ปี", "answer": ["15","สิบห้า"] }],  // fill
    hint: "คำใบ้ (ไม่บังคับ)",
    explanation: "เฉลย + เหตุผล 2–5 ประโยค อ้าง มาตรา 288 (ระบบจะลิงก์ให้)",
    article_ids: ["pc:288"],
    sources: [ … ]
  },
  );
})();
```

### ระดับความยาก
| level | ชื่อ | ลักษณะ |
|---|---|---|
| 1 | จำและรู้จัก | ถามนิยาม/ตัวเลข/ฐานความผิดตรง ๆ จากมาตราเดียว |
| 2 | เข้าใจ | อธิบายความหมาย เลือกข้อความที่ถูกต้อง |
| 3 | ประยุกต์ | ให้ข้อเท็จจริงสั้น ๆ แล้วถามว่าผิดฐานใด/มาตราใด |
| 4 | วิเคราะห์/เปรียบเทียบ | เปรียบเทียบ 2 มาตราขึ้นไป แยกองค์ประกอบ |
| 5 | เนติ/ตั๋วรุ่น | ข้อเท็จจริงยาว หลายประเด็น หลายมาตรา (ใช้ `type: "analysis"` หรือ `mcq`) |

### กติกา quiz
- ธนาคารโจทย์ต้องมี **ไม่น้อยกว่า 20 ข้อต่อระดับ** และรวม ≥150 ข้อ
- `id` ไม่ซ้ำ ขึ้นต้นด้วย `q-`
- ทุกข้อมี `article_ids` ≥1 และเป็น id ที่มีจริง
- ทุกข้อมี `sources` ≥1 และ `explanation`
- **ในหมวดเดียวกัน กระจายมาตราให้ทั่ว** — อย่าออกข้อจากมาตราเดียวซ้ำเกิน 3 ข้อ
- `type` ต้องหลากหลาย: mcq ~50%, truefalse ~15%, match ~10%, fill ~15%, order/analysis ~10%
- สำหรับ `analysis` (level 5) ให้ใช้รูปแบบเดียวกับ `mcq` แต่โจทย์ยาวและมี `options` 4 ตัว
- ห้ามแต่งฎีกา — ใช้เฉพาะเลขที่ดึงมาจาก `tools/list-cases.mjs`

---

## 4) glossary — อรรถาภิธานศัพท์กฎหมาย

ไฟล์: `data/glossary.js`

```js
RAW.glossary.push({ term: "เจตนา", def: "ความตั้งใจ…", alias: ["intent"], example: "…", article_ids: ["pc:59"] });
```
- `term` ต้องไม่ซ้ำ · `def` สั้น กระชับ (tooltip) · `article_ids` ว่างได้ถ้าเป็นศัพท์ทั่วไป
- ระบบจะขีดเส้นใต้ศัพท์เหล่านี้ในเนื้อหาทุกหน้าและแสดง tooltip

## วิธีตรวจสอบก่อนส่งงาน

```bash
node tools/build-data.mjs        # สร้าง data/laws/*.js ใหม่ (ต้องไม่พัง)
node tools/validate.mjs          # ตรวจ schema / id / sources / gap
```
`validate.mjs` ต้องผ่านโดยไม่มี ERROR
