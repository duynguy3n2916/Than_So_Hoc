# Bản Đồ Số

Website tiếng Việt tra cứu thần số học theo họ tên và ngày sinh. Kết quả gồm hồ sơ cá nhân, bài đọc theo 15 chủ đề và lịch Ngày–Tháng–Năm. Phép tính và kho bài đọc chạy trong trình duyệt. Họ tên và ngày sinh chỉ được giữ trong phiên tra cứu.

## Chạy local trên Windows

Để bật frontend và backend cùng lúc, chạy `.\run-local.ps1` từ thư mục gốc của dự án.

Mở terminal trong `frontend/` rồi chạy:

```powershell
npm.cmd ci
npm.cmd run dev
```

Mở [website local](http://127.0.0.1:3000). Khi backend Fastify chạy ở cổng 4000, bài đọc theo chủ đề được lấy qua API. Khi chạy riêng frontend, ứng dụng dùng kho JSON đi kèm. Kho nội dung và nguồn nằm trong `shared/content/` ở cấp dự án.

Sau khi nhập thông tin, trang mở phần **Tổng quan**. Danh sách bên trái gồm 15 chủ đề cùng hai mục **Chỉ số chi tiết** và **Lịch cá nhân**. Mỗi mục có bảng màu và hình chòm sao riêng: khi chuyển mục, nền tinh vân đổi màu và các ngôi sao bay sang hình mới (cấu hình trong `src/features/cosmos/themes.ts`). Ứng dụng chỉ gọi AI cho chủ đề bạn đang mở (lúc vào trang là phần Tổng quan). Bài đã viết được giữ lại trong phiên, mở lại không gọi lần nữa. Cách bật khóa OpenAI có trong `backend/README.md`. Khi backend chưa bật AI, tab này hiển thị bài đọc ghép từ kho nội dung có sẵn.

## Kiểm tra

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run test:e2e
npm.cmd run build
```

Kiểm thử giao diện dùng Google Chrome đã cài trên máy. Lệnh build tạo bản tĩnh trong `out/` để phục vụ bằng máy chủ tệp tĩnh.

## Công thức và nội dung

Bộ tính không làm tròn ngày sinh qua múi giờ. Lịch dùng giờ Việt Nam để xác định ngày hiện tại. Với tên tiếng Việt, quy ước mặc định là bỏ dấu, đổi Đ thành D và coi Y là nguyên âm. Trong biểu mẫu có thể sửa cách tách tên hoặc đổi một chữ Y thành phụ âm.

Các bài đọc bằng tiếng Việt là nội dung biên soạn để tự suy ngẫm. Từng bước tính và đường dẫn tham chiếu có trong mục **Cách tính và nguồn** trên giao diện. [Tài liệu công thức của Hans Decoz](https://www.worldnumerology.com/do-your-own-reading/)
