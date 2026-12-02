#!/usr/bin/env bash
# เปิดเว็บ Thai Law Lab ด้วยเซิร์ฟเวอร์ท้องถิ่น
cd "$(dirname "$0")"
PORT="${1:-8765}"
echo "เปิด http://127.0.0.1:$PORT  (Ctrl-C เพื่อหยุด)"
python3 -m http.server "$PORT"
