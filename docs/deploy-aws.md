# Deploy lên AWS

Frontend (trang tĩnh trong `frontend/out`) nằm trên **S3 + CloudFront**. Backend chạy trên **Lambda + Function URL** ở chế độ streaming, qua Lambda Web Adapter. Region mặc định là `ap-southeast-1` (Singapore). Kế hoạch đầy đủ, gồm chi phí và lý do chọn: [Kế hoạch deploy Thần số học lên AWS](https://claude.ai/artifact/HDb5DJmGLCMVauoRiQmjaB).

Làm tay các bước dưới đây một lần. Sau đó mỗi lần push vào `main`, GitHub Actions tự test và deploy phần đã thay đổi (`.github/workflows/deploy-backend.yml`, `deploy-frontend.yml`). Khi chưa đặt biến `AWS_ROLE_ARN`, hai workflow chỉ chạy test.

## 1. Chuẩn bị tài khoản

1. Bật MFA cho root, tạo người dùng IAM Identity Center (hoặc IAM) để dùng hằng ngày.
2. Tạo AWS Budgets 10 USD/tháng có email cảnh báo.
3. Đặt giới hạn chi tiêu hằng tháng trong tài khoản OpenAI.
4. Cài AWS CLI v2 và chạy `aws configure sso` (hoặc `aws configure`), chọn region `ap-southeast-1`.

## 2. Tạo Lambda cho backend

Làm trong AWS Console, mục Lambda, region Singapore.

1. **Create function**: tên `than-so-hoc-api`, runtime **Node.js 26.x**, architecture **arm64**, để Console tự tạo role có quyền ghi log.
2. **Code**: lần đầu cứ để code mẫu của Console; workflow Backend ở bước 4 sẽ đưa code thật lên. Nếu muốn tự upload, tạo zip trên Linux/macOS/WSL bằng `bash scripts/package-lambda.sh`. Không zip từ Windows Explorer vì sẽ mất quyền chạy của `backend/run.sh`.
3. **Runtime settings**: handler `backend/run.sh`.
4. **Configuration > General**: memory 512 MB, timeout 5 phút (300 giây, khớp giới hạn trong code).
5. **Layers > Add a layer > Specify an ARN**: Lambda Web Adapter bản arm64. Lấy ARN mới nhất ở [awslabs/aws-lambda-web-adapter](https://github.com/awslabs/aws-lambda-web-adapter), dạng `arn:aws:lambda:ap-southeast-1:753240598075:layer:LambdaAdapterLayerArm64:<số>`.
6. **Configuration > Environment variables** (workflow sẽ ghi đè các biến này mỗi lần deploy):

   | Biến | Giá trị |
   | --- | --- |
   | `AWS_LAMBDA_EXEC_WRAPPER` | `/opt/bootstrap` |
   | `AWS_LWA_INVOKE_MODE` | `response_stream` |
   | `AWS_LWA_READINESS_CHECK_PATH` | `/api/health` |
   | `PORT` | `8080` |
   | `TRUST_PROXY` | `true` |
   | `OPENAI_API_KEY` | khóa OpenAI |
   | `FRONTEND_ORIGIN` | địa chỉ CloudFront `https://dxxxx.cloudfront.net` (đổi sang tên miền khi có) |

7. **Actions > Publish new version**, rồi **Aliases > Create alias** tên `live` trỏ vào version đó.
8. Mở alias `live` > **Configuration > Function URL > Create**: auth type `NONE`, invoke mode **`RESPONSE_STREAM`**, **không** bật CORS (Fastify đã xử lý CORS; bật cả hai sẽ trùng header).
9. **Configuration > Concurrency**: reserved concurrency 5 để chặn hóa đơn OpenAI bất ngờ. Tài khoản mới có thể chỉ có hạn mức 10 nên AWS không cho đặt; khi đó xin tăng trong Service Quotas.
10. Kiểm tra: mở `<Function URL>/api/health`, phải thấy `{"status":"ok"}`.

## 3. Tạo S3 + CloudFront cho frontend

1. **S3 > Create bucket** ở Singapore, ví dụ `than-so-hoc-web-<số ngẫu nhiên>`, giữ nguyên **Block all public access**.
2. **CloudFront > Create distribution**: origin là bucket trên, chọn **Origin access control** (để Console cập nhật bucket policy), Viewer protocol policy **Redirect HTTP to HTTPS**, Default root object `index.html`. Chọn gói flat-rate **Free** nếu tài khoản cho phép.
3. **Error pages**: 403 và 404 trả về `/404.html` với mã 404.
4. Ghi lại Distribution ID và địa chỉ `dxxxx.cloudfront.net`.

## 4. Cho GitHub Actions quyền deploy (OIDC, không dùng khóa dài hạn)

1. **IAM > Identity providers > Add provider**: OpenID Connect, URL `https://token.actions.githubusercontent.com`, audience `sts.amazonaws.com`.
2. **IAM > Roles > Create role** tên `github-deploy-than-so-hoc` với trust policy (thay `<ACCOUNT_ID>`):

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [{
       "Effect": "Allow",
       "Principal": { "Federated": "arn:aws:iam::<ACCOUNT_ID>:oidc-provider/token.actions.githubusercontent.com" },
       "Action": "sts:AssumeRoleWithWebIdentity",
       "Condition": {
         "StringEquals": {
           "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
           "token.actions.githubusercontent.com:sub": "repo:duynguy3n2916@206742935/Than_So_Hoc@1477546689:ref:refs/heads/main"
         }
       }
     }]
   }
   ```

   GitHub hiện gửi `sub` kèm mã số cố định của chủ repo và của repo (`tên@id`), không còn dạng `repo:duynguy3n2916/Than_So_Hoc:...`. Nếu trust policy dùng dạng cũ, workflow báo `Not authorized to perform sts:AssumeRoleWithWebIdentity`. Giá trị `sub` thật xem được trong CloudTrail > Event history, sự kiện `AssumeRoleWithWebIdentity`, trường `userIdentity.userName`.

3. Gắn inline policy (thay `<ACCOUNT_ID>`, `<BUCKET>`, `<DISTRIBUTION_ID>`):

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       { "Effect": "Allow", "Action": ["s3:ListBucket"], "Resource": "arn:aws:s3:::<BUCKET>" },
       { "Effect": "Allow", "Action": ["s3:PutObject", "s3:DeleteObject"], "Resource": "arn:aws:s3:::<BUCKET>/*" },
       { "Effect": "Allow", "Action": ["cloudfront:CreateInvalidation"], "Resource": "arn:aws:cloudfront::<ACCOUNT_ID>:distribution/<DISTRIBUTION_ID>" },
       {
         "Effect": "Allow",
         "Action": ["lambda:GetFunction", "lambda:GetFunctionConfiguration", "lambda:UpdateFunctionCode", "lambda:UpdateFunctionConfiguration", "lambda:PublishVersion", "lambda:GetAlias", "lambda:UpdateAlias"],
         "Resource": ["arn:aws:lambda:ap-southeast-1:<ACCOUNT_ID>:function:than-so-hoc-api", "arn:aws:lambda:ap-southeast-1:<ACCOUNT_ID>:function:than-so-hoc-api:*"]
       }
     ]
   }
   ```

4. Trong GitHub, **Settings > Secrets and variables > Actions**:

   | Loại | Tên | Giá trị |
   | --- | --- | --- |
   | Secret | `OPENAI_API_KEY` | khóa OpenAI |
   | Variable | `AWS_ROLE_ARN` | ARN của role ở bước 2 |
   | Variable | `API_URL` | Function URL của alias `live` |
   | Variable | `FRONTEND_ORIGIN` | `https://dxxxx.cloudfront.net` (sau này là `https://<tên-miền>`) |
   | Variable | `S3_BUCKET` | tên bucket |
   | Variable | `CLOUDFRONT_ID` | Distribution ID |
   | Variable (tùy chọn) | `OPENAI_MODEL`, `OPENAI_REASONING_EFFORT`, `AWS_REGION`, `LAMBDA_FUNCTION` | để trống thì dùng mặc định |

5. Vào tab **Actions**, chạy **Backend** rồi **Frontend** bằng nút *Run workflow*. Mở địa chỉ CloudFront và thử một lượt luận giải.

## 5. Tên miền (khi đã mua)

1. Xin chứng chỉ trong ACM ở region **us-east-1** (CloudFront chỉ nhận chứng chỉ ở đây), xác minh bằng DNS.
2. Thêm tên miền vào distribution (Alternate domain names) và chọn chứng chỉ.
3. Trỏ bản ghi A/AAAA alias (Route 53) hoặc CNAME (nhà cung cấp khác) về `dxxxx.cloudfront.net`.
4. Đổi biến `FRONTEND_ORIGIN` trong GitHub thành `https://<tên-miền>` rồi chạy lại workflow Backend. API giữ địa chỉ Function URL.

## Quay lại bản trước

Mỗi lần deploy backend tạo một version mới và chuyển alias `live` sang đó. Nếu `/api/health` không trả lời, workflow tự trỏ alias về version cũ. Muốn quay lại bằng tay: Lambda > Aliases > `live` > Edit, chọn version trước. Function URL không đổi.
