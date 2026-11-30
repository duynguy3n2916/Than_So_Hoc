#!/bin/sh
# Lệnh khởi động cho Lambda Web Adapter: chạy server Fastify đã build.
# Adapter gọi server qua 127.0.0.1:$PORT và chuyển luồng SSE ra Function URL.
cd "$(dirname "$0")" || exit 1
exec node dist/server.js
