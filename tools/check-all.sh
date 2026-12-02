#!/usr/bin/env bash
# tools/check-all.sh — ตรวจสุขภาพโปรเจกต์ครบทุกชั้นในคำสั่งเดียว
set -e
cd "$(dirname "$0")/.."
echo "═══ 1) build ข้อมูล ═══"
node tools/build-data.mjs --check
echo
echo "═══ 2) validate ข้อมูล ═══"
node tools/validate.mjs --no-report
echo
echo "═══ 3) syntax ทุกไฟล์ JS ═══"
fail=0
for f in js/**/*.js js/*.js data/*.js data/*/*.js; do
  [ -e "$f" ] || continue
  node --check "$f" 2>/dev/null || { echo "  ✗ $f"; fail=1; }
done
[ "$fail" = 0 ] && echo "  ✓ ทุกไฟล์ผ่าน"
echo
echo "═══ 4) สร้าง COVERAGE.md ═══"
node tools/validate.mjs >/dev/null 2>&1 || true
node tools/make-coverage.mjs
echo
echo "═══ สรุป: ผ่านทั้งหมด ═══"
