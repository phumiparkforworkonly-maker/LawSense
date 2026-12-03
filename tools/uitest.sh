#!/usr/bin/env bash
# tools/uitest.sh — โหลดทุก route ด้วย headless Chrome แล้วรายงานเนื้อหา + console errors
# ใช้งาน: bash tools/uitest.sh [base-url]
BASE="${1:-http://127.0.0.1:8765}"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
LOG=/tmp/uitest-console.log
: > "$LOG"
ROUTES=(
  ""
  "#/law"
  "#/law/pc"
  "#/law/pc/1"
  "#/law/pc/3"
  "#/law/pc/33"
  "#/law/pc/56"
  "#/law/pc/59"
  "#/law/pc/68"
  "#/law/pc/78"
  "#/law/pc/83"
  "#/law/pc/90"
  "#/law/pc/95"
  "#/law/pc/102"
  "#/law/pc/288"
  "#/law/pc/301"
  "#/law/pc/306"
  "#/law/pc/309"
  "#/law/pc/326"
  "#/law/pc/333"
  "#/law/ccc/453"
  "#/sim"
  "#/quiz"
  "#/progress"
  "#/sources"
  "#/coverage"
  "#/search?q=ลักทรัพย์"
)
for r in "${ROUTES[@]}"; do
  echo "=== ${r:-/}"
  "$CHROME" --headless --disable-gpu --no-sandbox --enable-logging=stderr --v=0 \
    --virtual-time-budget=9000 --dump-dom "$BASE/index.html$r" 2>>"$LOG" \
  | python3 -c "
import sys,re,html
d=sys.stdin.read()
if not d:
    print('  !! DOM ว่าง (เซิร์ฟเวอร์หรือเบราว์เซอร์ล้มเหลว)'); sys.exit()
m=re.search(r'<main id=\"app-main\"[^>]*>(.*?)</main>',d,re.S)
body=m.group(1) if m else ''
txt=re.sub(r'<[^>]+>',' ',body); txt=html.unescape(re.sub(r'\s+',' ',txt)).strip()
print('  เนื้อหา %d ตัวอักษร | boot หายไป: %s' % (len(txt), 'id=\"boot\"' not in d))
print('  ตัวอย่าง:', txt[:170])
"
done
echo
echo "=== console errors (JS) ==="
grep -oE 'CONSOLE\([0-9]+\): "[^"]{0,200}' "$LOG" | grep -viE "Download the|DevTools|font" | sort -u | head -30
echo "=== end ==="
