#!/usr/bin/env bash
# Đóng gói backend thành tệp zip cho Lambda (Node.js 22 + Lambda Web Adapter).
# Chạy trên Linux hoặc macOS (GitHub Actions đã chạy sẵn). Không zip từ Windows:
# zip của Windows làm mất quyền chạy của backend/run.sh và Lambda sẽ không khởi động được.
#
#   bash scripts/package-lambda.sh [đường-dẫn-zip]   (mặc định: lambda.zip ở gốc repo)
#
# Cấu trúc trong zip giữ nguyên backend/ cạnh shared/content/, vì backend đọc nội dung
# theo đường dẫn ../../shared/content. Handler của Lambda là backend/run.sh.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
out="${1:-$root/lambda.zip}"
case "$out" in /*) ;; *) out="$PWD/$out" ;; esac
stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT

(cd "$root/backend" && npm ci --no-audit --no-fund && npm run build)

mkdir -p "$stage/backend" "$stage/shared"
cp -R "$root/backend/dist" "$root/backend/package.json" "$root/backend/package-lock.json" "$root/backend/run.sh" "$stage/backend/"
cp -R "$root/shared/content" "$stage/shared/content"
(cd "$stage/backend" && npm ci --omit=dev --ignore-scripts --no-audit --no-fund)
chmod 755 "$stage/backend/run.sh"

rm -f "$out"
(cd "$stage" && zip -qr -X "$out" backend shared)
echo "Đã tạo $out ($(du -h "$out" | cut -f1))"
