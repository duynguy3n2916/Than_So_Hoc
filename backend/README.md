# Bản Đồ Số API

Backend Fastify phục vụ nội dung tiếng Việt từ kho dùng chung trong `shared/content/` ở cấp dự án. API nhận các con số đã tính và ngày đang xem, rồi viết bài đọc có nguồn cho từng câu. Họ tên và ngày sinh được xử lý trong frontend.

## Chạy local trên Windows

Mở terminal trong `backend/` và chạy:

```powershell
npm.cmd ci
npm.cmd run dev
```

API chạy ở [http://127.0.0.1:4000](http://127.0.0.1:4000/api/health). Cấu hình mặc định dùng cùng frontend ở cổng 3000. Có thể dùng biến `PORT` và `FRONTEND_ORIGIN` nếu đổi cổng. API dùng dữ liệu tệp JSON, nên chạy được ngay với cấu hình mặc định.

| Endpoint | Kết quả |
| --- | --- |
| `GET /api/health` | Trạng thái backend |
| `GET /api/topics` | Danh mục 15 chủ đề |
| `GET /api/sources` | Danh mục nguồn tham chiếu |
| `GET /api/knowledge` | Toàn bộ kho tri thức (để duyệt nội dung) |
| `GET /api/interpretations/status` | Cho biết luận giải AI đã bật hay chưa |
| `POST /api/readings/stream` | Bài đọc gửi dần qua Server-Sent Events (`meta`, `line`, `done` hoặc `error`) |
| `POST /api/readings` | Cùng bài đọc, trả một lần dạng JSON |

Thân yêu cầu: `{ kind: "topic", topicId }` hoặc `{ kind: "period", period: "day" | "month" | "year" }`, kèm `chart` (các chỉ số, ngày trong tháng sinh, Đỉnh cao, Thử thách, Bài học, giai đoạn hiện tại) và `when` (ngày đang xem cùng Năm cá nhân của ngày đó).

## Cách backend tạo bài đọc

1. **Kho tri thức** (`shared/content/knowledge.json` cùng các tệp nội dung cũ): mỗi đoạn có mã, thẻ (số, vị trí, khía cạnh, kỳ), nguồn trong `references.json` và trạng thái `draft` (chờ duyệt) hoặc `reviewed`. Sửa nội dung trực tiếp trong tệp này.
2. **Phân tích bản đồ** (`src/analysis.ts`): tìm số lặp lại, số bậc thầy, khoảng cách Linh hồn và Nhân cách, Số chủ đạo và Sứ mệnh, Đỉnh cao và Thử thách hiện tại. Với từng ngày, tháng, năm: đặt số của kỳ vào ba lớp năm, tháng, ngày, xét cộng hưởng với chỉ số gốc, thứ trong tuần, vị trí trong tháng, kỳ trước và kỳ sau, chu kỳ chín ngày. Nhờ vậy các ngày cùng con số vẫn có bài khác nhau.
3. **Tra theo thẻ** (`ground`): chọn đúng các đoạn cho chủ đề hoặc kỳ. Không dùng RAG, vector hay embedding.
4. **Viết bài** (`src/llm.ts`): mô hình viết từng câu theo ba loại: theo nguồn (`S`), suy luận (`I`, kết hợp nhiều nguồn hoặc một nhận định) và câu chung không nguồn (`U`). Backend kiểm tra lại mã, hạ loại câu có mã bịa. Không có khóa hoặc OpenAI lỗi thì trả bản ghép trực tiếp từ kho, vẫn ghi nguồn từng câu.

## Bật luận giải bằng AI (OpenAI)

Khóa API chỉ nằm ở backend, không bao giờ được đưa vào frontend.

1. Trong `backend/`, sao chép `.env.example` thành `.env`:

   ```powershell
   Copy-Item .env.example .env
   notepad .env
   ```

2. Điền `OPENAI_API_KEY=sk-...` rồi lưu. Có thể đổi mô hình bằng `OPENAI_MODEL` (mặc định `gpt-5-mini`), tắt stream bằng `OPENAI_STREAM=false`.
3. Khởi động lại backend. Dòng `Luận giải AI: bật` trong terminal cho biết khóa đã được nhận.

Cách khác là đặt biến môi trường trước khi chạy, ví dụ `$env:OPENAI_API_KEY = "sk-..."` trong PowerShell rồi chạy `.\run-local.ps1`.

Frontend chỉ gửi các con số đã tính và ngày đang xem, không gửi họ tên, năm sinh hay ngày sinh đầy đủ. Kết quả được lưu tạm trong bộ nhớ để tra lại không tốn thêm lượt gọi.

## Kiểm tra và build

```powershell
npm.cmd test
npm.cmd run build
```

Lệnh `npm.cmd start` chạy mã đã build trong `dist/`. Giữ thư mục `shared/content/` cùng cấp với `backend/` để API đọc nội dung.

## Deploy

Backend chạy trên AWS Lambda (Function URL có streaming), frontend trên S3 + CloudFront. Cách thiết lập và các biến cần đặt: [docs/deploy-aws.md](../docs/deploy-aws.md). Gói zip cho Lambda tạo bằng `bash scripts/package-lambda.sh` (chạy trên Linux, macOS hoặc WSL; GitHub Actions tự làm việc này).
