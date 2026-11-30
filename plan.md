# Kế hoạch dự án website thần số học

## 1. Mục tiêu và phạm vi

Xây dựng website tiếng Việt, ưu tiên trải nghiệm trên điện thoại. Người dùng nhập **họ tên khai sinh** và **ngày sinh dương lịch** một lần để xem hồ sơ thần số học, đọc theo chủ đề đời sống và tra cứu theo **ngày, tháng, năm**.

- **Tính được và đối chiếu được.** Mỗi chỉ số có dữ liệu đầu vào, phép tính từng bước và tài liệu tham chiếu.
- **Diễn giải có căn cứ.** Trình duyệt chọn và ghép các đoạn tiếng Việt đã duyệt theo chỉ số, chủ đề và kỳ tra cứu. Mỗi đoạn ghi chỉ số liên quan và nguồn tham chiếu. Gợi ý do website biên soạn có nhãn riêng.
- **Giữ dữ liệu cá nhân trong phiên tra cứu.** Họ tên, ngày sinh và hồ sơ chỉ nằm trong bộ nhớ của trang. API bài đọc nhận chủ đề và, khi cần, kỳ cùng chỉ số chu kỳ đã tính để chọn nội dung dùng chung. Người dùng nhập lại thông tin khi tải lại hoặc mở trang lần sau.
- **Bắt đầu bằng bản local.** Hoàn thiện và kiểm thử luồng trên máy trước, sau đó dùng kết quả rà soát để chuẩn bị bản phát hành.

## 2. Sản phẩm người dùng nhìn thấy

| Màn hình | Nội dung và thao tác |
| --- | --- |
| **Nhập thông tin** | Hai trường họ tên khai sinh và ngày sinh `DD/MM/YYYY`. Báo lỗi ngay cạnh trường. Có mục xem và chỉnh cách tách họ, tên đệm và tên khi gặp tên ghép. |
| **Tổng quan** | Số chủ đạo nổi bật nhất, tiếp theo là Sứ mệnh và Linh hồn. Ba thẻ Hôm nay, Tháng này và Năm nay dẫn thẳng vào lịch. Kết quả tính xuất hiện ngay sau khi nhập. |
| **Hồ sơ cá nhân** | Năm chỉ số cốt lõi, các chỉ số mở rộng, dòng thời gian 4 Đỉnh cao và 4 Thử thách theo mốc tuổi. Mỗi chỉ số có tóm tắt, bài đọc chi tiết và cách tính. |
| **Chủ đề đời sống** | Tình duyên, Gia đình, Sự nghiệp và Sức khỏe xuất hiện trước. Mục Tất cả chủ đề hiển thị đủ 15 chủ đề. Mỗi chủ đề có bài đọc theo hồ sơ và phần xem theo thời gian. |
| **Lịch cá nhân** | Ba chế độ Ngày, Tháng và Năm đồng bộ theo ngày đang chọn. Năm hiển thị 12 tháng. Tháng có lịch từng ngày. Ngày hiển thị bài đọc chi tiết. Mặc định mở ngày hiện tại theo giờ Việt Nam. |

### Danh mục 15 chủ đề

| Nhóm | Chủ đề và nội dung |
| --- | --- |
| **Bản thân** | **Tính cách và điểm mạnh** về thế mạnh và điểm cần lưu ý. **Động lực và giá trị sống** về nhu cầu và điều coi trọng. **Cảm xúc và cân bằng** về cách nhận biết phản ứng và diễn đạt nhu cầu. |
| **Các mối quan hệ** | **Tình duyên và hôn nhân** về cách thể hiện tình cảm, nhu cầu và bất đồng. **Gia đình** về giao tiếp với cha mẹ, anh chị em hoặc con cái và chia sẻ trách nhiệm. **Bạn bè và quan hệ xã hội** về kết nối và ranh giới. **Giao tiếp và hợp tác** về ấn tượng, phản hồi và phối hợp. |
| **Công việc và tài chính** | **Sự nghiệp** về thế mạnh, vai trò và môi trường đáng khám phá. **Học tập và phát triển kỹ năng** về cách thực hành và duy trì tập trung. **Lãnh đạo và làm việc nhóm** về phân công và phối hợp. **Tiền bạc** về thói quen chi tiêu, tiết kiệm và lập ngân sách. |
| **Sức khỏe và đời sống** | **Sức khỏe và sinh hoạt** về tự xem lại nhịp ngủ nghỉ, vận động và thời gian hồi phục. **Thói quen và quản lý thời gian** về cách tổ chức sinh hoạt. **Sở thích và sáng tạo** về hoạt động đáng khám phá và duy trì cảm hứng. |
| **Hành trình dài hạn** | **Trưởng thành và các giai đoạn cuộc đời** về chỉ số Trưởng thành, bài học từ họ tên, các Đỉnh cao và Thử thách. |

## 3. Quy ước tính thần số học

Chọn bộ công thức Pitago do **Hans Decoz** công bố làm chuẩn tham chiếu của dự án. Ghi công thức, nguồn, thứ tự rút gọn và quy tắc giữ số 11, 22, 33 theo **từng chỉ số**. Mỗi kết quả đi kèm phiên bản quy tắc. [Hướng dẫn tính của Hans Decoz](https://www.worldnumerology.com/do-your-own-reading/)

| Nhóm | Chỉ số và quy ước đã chốt |
| --- | --- |
| **Cốt lõi** | **Đường đời** từ ngày sinh đầy đủ. **Sứ mệnh** từ toàn bộ họ tên khai sinh, tính từng phần họ tên theo phương pháp Decoz. **Linh hồn** từ nguyên âm. **Nhân cách** từ phụ âm. **Ngày sinh** hiển thị cả ngày gốc và giá trị rút gọn, ví dụ `29 → 11`. [Hướng dẫn tính theo họ tên](https://www.worldnumerology.com/numerology-expression/) · [Số Ngày sinh](https://www.worldnumerology.com/numerology-birthday-numbers/) · [Quy tắc số 11, 22, 33](https://www.worldnumerology.com/numerology-master-numbers/) |
| **Mở rộng** | **Thái độ**, **Trưởng thành**, **Cân bằng** và **Bài học từ họ tên**. Với **4 Đỉnh cao** và **4 Thử thách**, hiển thị giá trị, mốc tuổi và căn cứ xác định giai đoạn. [Công thức mở rộng](https://www.worldnumerology.com/do-your-own-reading/) |
| **Chu kỳ cá nhân** | Năm cá nhân dùng ngày, tháng sinh và năm đang xem. Tháng cá nhân dùng Năm cá nhân cộng tháng đang xem. Ngày cá nhân dùng Tháng cá nhân cộng ngày đang xem. Cả ba rút gọn về 1–9. Năm chuyển vào 1/1 và lịch mặc định dùng giờ Việt Nam. [Công thức chu kỳ](https://www.worldnumerology.com/do-your-own-reading/) · [Mốc năm dương lịch](https://www.worldnumerology.com/personal-numerology-forecast/) |

**Ví dụ đối chiếu chu kỳ.** Người sinh ngày 12/04 tra ngày 30/11/2026. Năm cá nhân là `12 + 4 + 2026 = 2042 → 8`. Tháng cá nhân là `8 + 11 = 19 → 1`. Ngày cá nhân là `1 + 30 = 31 → 4`.

### Quy ước tên tiếng Việt cần khóa trước khi viết bộ tính

- Giữ tên gốc để hiển thị. Bản dùng để tính chuyển chữ có dấu về chữ Latin tương ứng, gồm `Đ → D`.
- Hiện cách tách họ, tên đệm và tên để người dùng sửa với họ ghép, tên ghép hoặc tên một thành phần. Dùng cách tách đã xác nhận khi cộng giá trị từng phần.
- Đề xuất bản đầu xếp **Y** vào nguyên âm với tên thuần Việt. Với tên nước ngoài hoặc tên hỗn hợp, chốt cách phân loại và ví dụ kiểm thử trước khi công bố hỗ trợ. Công khai đây là quy ước của website. [Cách Decoz xử lý chữ Y trong tên](https://www.worldnumerology.com/do-your-own-reading/)
- Xử lý ngày sinh như ngày lịch. Xác định “hôm nay” theo giờ Việt Nam và dùng cùng một ngày tra cứu cho cả ba chế độ lịch.

## 4. Nguồn tài liệu và biên soạn

| Nội dung | Nguồn và phạm vi áp dụng |
| --- | --- |
| **Công thức** | Dùng hướng dẫn gốc của Hans Decoz để đặc tả bộ tính, làm ví dụ đối chiếu và hiển thị nguồn phép tính. Kho diễn giải tra cứu theo kết quả do bộ tính trả về. [Hướng dẫn tính](https://www.worldnumerology.com/do-your-own-reading/) |
| **Ý nghĩa chỉ số** | Dùng các bài về chỉ số cốt lõi, ý nghĩa từng số theo vị trí và số 11, 22, 33 làm tham chiếu biên soạn. [Chỉ số cốt lõi](https://www.worldnumerology.com/numerology-articles/numerology-core-numbers.html) · [Các số 1–9](https://www.worldnumerology.com/numerology-single-digit-numbers/) · [Số 11, 22, 33](https://www.worldnumerology.com/numerology-master-numbers/) |
| **Ngày, Tháng và Năm cá nhân** | Dùng các bài theo chu kỳ để đối chiếu nội dung. Với bài nguồn viết cho một ngày, tháng, năm hoặc tổ hợp cụ thể, lưu điều kiện áp dụng trong kho. Đoạn dùng chung cho một số cần được biên soạn và duyệt riêng. [Ngày cá nhân](https://www.worldnumerology.com/free-forecasts/daily-number-forecast/) · [Tháng cá nhân](https://www.worldnumerology.com/free-forecasts/monthly-numerology-forecast.html) · [Năm cá nhân](https://www.worldnumerology.com/personal-numerology-forecast/) |
| **Gia đình và giao tiếp** | Bài đọc thần số học được biên soạn bằng tiếng Việt để tự suy ngẫm. Gợi ý cụ thể về giao tiếp giữa cha mẹ và con dẫn tài liệu theo đúng nhóm tuổi. [UNICEF về giao tiếp với trẻ nhỏ](https://www.unicef.org/lac/en/parenting-lac/nurturing-care/how-communicate-effectively-young-child) · [UNICEF về giao tiếp với thanh thiếu niên](https://www.unicef.org/eca/11-tips-communicating-your-teen) |
| **Sự nghiệp và tiền bạc** | Dùng nguồn chuyên môn để kiểm chứng mô tả công việc, kỹ năng và phương pháp lập ngân sách. O*NET dùng làm tham chiếu mô tả nghề. CFPB dùng cho công cụ lập ngân sách và theo dõi chi tiêu. [O*NET](https://www.dol.gov/agencies/eta/onet) · [CFPB](https://www.consumerfinance.gov/consumer-tools/educator-tools/your-money-your-goals/toolkit/) |
| **Sức khỏe và sinh hoạt** | Thông tin thực tế về vận động và giấc ngủ lấy từ tài liệu y tế công cộng đã duyệt. Chỉ số chọn câu hỏi để người dùng tự nhìn lại thói quen. [WHO về vận động](https://www.who.int/publications/i/item/9789240015128) · [CDC về giấc ngủ](https://www.cdc.gov/sleep/about/) |

### Chuẩn bị kho nội dung local

1. Đọc tài liệu gốc và lập danh mục nguồn với tiêu đề, tác giả hoặc tổ chức, URL, ngày đối chiếu và quyền sử dụng. Tải bản gốc khi cần kiểm tra hoặc xử lý tài liệu được phép đưa vào kho.
2. Biên soạn các đoạn tiếng Việt ngắn, mỗi đoạn về một ý, rồi đối chiếu với mục cụ thể trong tài liệu gốc. Với bản sao hoặc trích đoạn, đưa vào kho theo quyền sử dụng áp dụng. Lưu mỗi đoạn đã duyệt vào JSON với mã định danh, nguồn, vị trí trong nguồn, phiên bản kho, loại chỉ số, giá trị, chủ đề, kỳ và điều kiện áp dụng.
3. Frontend và API dùng cùng kho JSON trong `shared/content/`. Frontend lấy bài theo chủ đề và kỳ từ API khi đang chạy. Kho đi kèm frontend tiếp tục phục vụ bài đọc tại chỗ khi API không truy cập được. Phần **Cách tính và nguồn** dùng URL lưu trong kho và ghi rõ đoạn do website biên soạn.

Soạn **27 bài nền** gồm 9 giá trị ở mỗi cấp Ngày, Tháng và Năm. Chuẩn bị nội dung theo hồ sơ và theo kỳ cho đủ 15 chủ đề. Bài ngày có gợi ý ngắn. Bài tháng có trọng tâm và cách áp dụng. Bài năm đặt chủ đề dài hạn trong chu kỳ 9 năm và liên kết sang 12 tháng. Lập bảng kiểm độ phủ theo chỉ số, giá trị và chủ đề trước khi mở từng chuyên mục.

## 5. Kiến trúc bản local

```mermaid
flowchart LR
    A["Họ tên và ngày sinh"] --> B["Bộ tính trong trình duyệt"]
    B --> C["Chỉ số, lịch và từng bước tính"]
    C --> D["Chọn nội dung"]
    E["Chủ đề và kỳ đang xem"] --> D
    F["Kho bài đọc và nguồn JSON dùng chung"] --> D
    F --> H["API bài đọc Fastify"]
    H --> D
    D --> G["Bài đọc tiếng Việt kèm nguồn"]
```

1. Trình duyệt kiểm tra họ tên và ngày sinh, chuẩn hóa dữ liệu, tính chỉ số rồi hiển thị hồ sơ và lịch cá nhân.
2. Khi người dùng chọn chủ đề hoặc đổi kỳ, ứng dụng lấy nội dung theo **loại chỉ số, giá trị, chủ đề và kỳ**. API cung cấp bài chủ đề và phần đọc theo chu kỳ. Trình duyệt ghép với các chỉ số hồ sơ đã tính, chẳng hạn **Linh hồn 2** và **Nhân cách 4** khi đọc về Gia đình.
3. Giao diện trình bày bài đọc theo thứ tự cố định. Phần **Cách tính và nguồn** cho biết phép tính, chỉ số dùng cho từng đoạn và liên kết tham chiếu.

### Lưu dữ liệu người dùng

**Bản local dùng bộ nhớ trang cho mỗi phiên tra cứu.** Với cùng họ tên, ngày sinh, kỳ và phiên bản công thức, ứng dụng có thể tính lại kết quả. Kho JSON lưu nội dung dùng chung và nguồn tham chiếu.

Nếu về sau có yêu cầu **nhớ hồ sơ trên cùng thiết bị**, có thể thêm lựa chọn lưu trong trình duyệt và nút xóa hồ sơ. Cơ sở dữ liệu phía máy chủ chỉ cần xem xét khi có tính năng **hồ sơ hoặc lịch sử gắn với tài khoản, hay đồng bộ nhiều thiết bị**. Khi đó, xác định rõ trường dữ liệu thật sự cần lưu, quyền truy cập và cách xóa hồ sơ. Kết quả có thể tính lại từ thông tin đầu vào và phiên bản công thức.

## 6. Công nghệ đã chọn

Mã nguồn ứng dụng tách thành `frontend/` và `backend/`. Frontend chứa Next.js, bộ tính và kiểm thử giao diện. Backend chứa API Fastify và kiểm thử riêng. Hai ứng dụng dùng chung kho bài đọc trong `shared/content/`.

| Phần | Công nghệ và vai trò |
| --- | --- |
| **Ứng dụng web** | **Next.js App Router và TypeScript**. Giao diện, bộ tính tương tác và tra cứu bài đọc chạy trong trình duyệt. [Next.js App Router](https://nextjs.org/docs/app/getting-started/server-and-client-components) |
| **Giao diện** | **Tailwind CSS** và CSS cho nền xanh đêm, họa tiết thiên thể, các đề mục có màu nhấn và bố cục thích ứng. **Lora** dùng cho tiêu đề và **Be Vietnam Pro** cho biểu mẫu, điều hướng và nội dung. Cả hai hỗ trợ tiếng Việt và được đóng gói cùng ứng dụng. [Lora](https://fontsource.org/fonts/lora/use) · [Be Vietnam Pro](https://github.com/bettergui/BeVietnamPro) |
| **API backend** | **Node.js, TypeScript và Fastify** cho API chỉ đọc chủ đề, bài đọc và nguồn. Kiểm tra kiểu và phạm vi giá trị của kỳ tra cứu. [Fastify với TypeScript](https://fastify.dev/docs/latest/Reference/TypeScript/) |
| **Bộ tính** | **TypeScript thuần** cho hàm chuẩn hóa tên, tính chỉ số, tính lịch và xuất từng bước tính. |
| **Kho bài đọc** | **JSON có phiên bản** theo chỉ số, giá trị, chủ đề và kỳ. Kho chứa nội dung dùng chung và thông tin nguồn tham chiếu. |
| **Kiểm tra đầu vào** | Dùng các hàm TypeScript trong biểu mẫu để kiểm tra tên và ngày sinh, rồi thực hiện chuẩn hóa trước khi tính. |
| **Kiểm thử** | **Vitest** cho bộ tính và việc chọn đúng đoạn nội dung. **Playwright** cho luồng từ nhập liệu đến mở bài đọc, đổi kỳ và kiểm tra nguồn. [Vitest](https://vitest.dev/guide/learn/writing-tests.html) · [Playwright](https://playwright.dev/docs/intro) |

### Cách chạy bản local dự kiến

- Trên Windows, chạy `.\run-local.ps1` từ thư mục gốc để cài các gói còn thiếu, bật cả hai dịch vụ và mở website. Giữ terminal mở trong lúc sử dụng. Nhấn `Ctrl+C` để dừng những dịch vụ do script khởi động.
- Chạy Next.js bằng `npm run dev` trong `frontend/` và mở `http://127.0.0.1:3000`.
- Chạy Fastify bằng `npm run dev` trong `backend/` để thử API ở `http://127.0.0.1:4000`. Frontend dùng được kho bài đọc đi kèm khi chỉ mở Next.js.
- Bản local dùng cấu hình mặc định, không yêu cầu tệp `.env` hay khóa API. Nếu bổ sung dịch vụ bên ngoài có yêu cầu khóa, cấu hình khóa bằng biến môi trường phía backend.
- Khi phát hành, đóng gói giao diện và kho JSON để triển khai dưới dạng website tĩnh.

## 7. Các giai đoạn triển khai

| Giai đoạn | Bàn giao | Điều kiện hoàn tất |
| --- | --- | --- |
| **1. Đặc tả công thức và nguồn** | Bảng công thức, quy ước tên tiếng Việt, nguồn theo từng loại nội dung, bộ ví dụ tính tay. | Các quy tắc rút gọn và phân loại tên có ví dụ đối chiếu. Ưu tiên khóa các trường hợp 11, 22, 33 và chữ Y. |
| **2. Bộ tính và giao diện local** | Biểu mẫu, Tổng quan, Hồ sơ và Lịch cá nhân. | Tính đúng các ví dụ. Đổi ngày, tháng, năm đồng bộ. Mở được từng bước tính ngay trên trang. |
| **3. Kho bài đọc và API local** | Kho JSON dùng chung, API Fastify và giao diện Cách tính và nguồn. Thử trước với Tình duyên, Gia đình, Sự nghiệp và Sức khỏe. | Chọn đúng bài theo hồ sơ và cả ba cấp thời gian. Frontend dùng được API và kho đi kèm. Nội dung được đối chiếu với nguồn. |
| **4. Hoàn thiện nội dung** | Đủ 15 chủ đề, 27 bài nền theo kỳ, nội dung hồ sơ và nội dung đọc sâu. | Kiểm tra độ phủ, nội dung tiếng Việt, điều hướng và trích dẫn theo từng chủ đề. |
| **5. Chuẩn bị phát hành** | Hướng dẫn chạy, báo cáo kiểm thử và bản triển khai thử. | Đạt tiêu chí nghiệm thu và kiểm tra luồng tra cứu trên điện thoại và máy tính. |

## 8. Tiêu chí nghiệm thu

- **Phép tính.** Toàn bộ bộ ví dụ đối chiếu khớp kết quả và bước tính. Bao gồm tên có dấu, Đ, Y, họ tên ghép, ngày 29/2, ngày sai, số 11–22–33, chuyển tháng và chuyển năm.
- **Truy xuất.** Bài theo ngày, tháng hoặc năm lấy đúng loại chỉ số. Kiểm tra riêng trường hợp trùng giá trị giữa các chỉ số và trường hợp thiếu tài liệu phù hợp.
- **Bài đọc.** Các ý chính trong bộ bài mẫu bám đoạn tham chiếu. Người dùng mở được **Cách tính và nguồn** tại chỗ. Phần tự suy ngẫm và thông tin chuyên môn có nhãn rõ ràng.
- **Trải nghiệm.** Người dùng nhập một lần, xem được 5 chỉ số chính, các phần mở rộng, đủ 15 chủ đề và ba chế độ lịch trên điện thoại lẫn máy tính. Đổi kỳ hoặc chủ đề sẽ chọn lại nội dung từ kho tại chỗ.
- **Dữ liệu cá nhân.** Kiểm tra họ tên, ngày sinh và hồ sơ chỉ tồn tại trong phiên của trang. Khi tải lại, biểu mẫu trở về trạng thái ban đầu. Yêu cầu API bài đọc chỉ chứa chủ đề và thông tin chu kỳ đã tính cần để chọn nội dung.

## 9. Mở rộng sau bản đầu

- So sánh hai hồ sơ cho chủ đề Tình duyên, Gia đình hoặc Hợp tác.
- Xuất báo cáo PDF có chỉ số, kỳ tra cứu và nguồn tham chiếu.
- **Lưu hồ sơ.** Lưu tùy chọn trên thiết bị nếu cần tra cứu lại. Khi có tài khoản, lịch sử hoặc đồng bộ, thiết kế cơ sở dữ liệu theo phạm vi tính năng.
- **RAG và LLM.** Xem xét khi có nhu cầu tạo bài tổng hợp mới hoặc hỏi đáp tự do. Có thể dùng Vercel AI SDK để gọi LLM và Zod để xác thực cấu trúc yêu cầu và đầu ra. Máy chủ nhận chỉ số cần dùng, chủ đề và kỳ tra cứu, rồi đối chiếu mã trích dẫn với đoạn đã chọn. Kho bài đã duyệt dùng làm nội dung dự phòng. Cân nhắc LangChain và tìm kiếm ngữ nghĩa khi thử nghiệm cho thấy cần. [AI SDK](https://ai-sdk.dev/docs/ai-sdk-core/generating-structured-data) · [Zod](https://zod.dev/basics) · [LangChain](https://docs.langchain.com/oss/javascript/langchain/knowledge-base)
