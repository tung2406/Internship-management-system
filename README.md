# Intern Management System

Khung dự án quản lý thực tập sinh dùng NestJS 11, TypeORM, MySQL, React 19 và Vite 8. Repo tổ chức backend và frontend bằng npm workspaces.

## 1. Yêu cầu môi trường

| Công cụ | Phiên bản |
|---|---|
| Node.js | Khuyến nghị 22.18+ trong nhánh 22 hoặc 24 LTS |
| npm | 10+ |
| MySQL Community Server | 8.4 LTS để chạy kiểm tra kết nối cơ sở dữ liệu |
| Git | 2.x |

Tải công cụ tại [Node.js](https://nodejs.org/), [MySQL](https://dev.mysql.com/downloads/mysql/) và [Git](https://git-scm.com/).

## 2. Cài đặt

Chạy từ thư mục gốc.

```bash
npm ci
```

Sao chép `.env.example` thành `.env` ở thư mục gốc để cấu hình backend.

```powershell
Copy-Item .env.example .env
```

| Biến | Giá trị mặc định hoặc cách cấu hình |
|---|---|
| `PORT` | `3000` |
| `FRONTEND_ORIGIN` | Để trống khi chạy Vite ở `http://localhost:5173` hoặc `http://127.0.0.1:5173`. Điền URL đầy đủ của frontend nếu dùng origin khác. |
| `MAILERSEND_API_KEY` | API token có quyền gửi email. Chỉ cấu hình ở backend. |
| `MAILERSEND_FROM_EMAIL`, `MAILERSEND_FROM_NAME` | Địa chỉ gửi thuộc tên miền đã xác minh và tên hiển thị, ví dụ `Edunera`. |
| `MAILERSEND_TEMPLATE_*` | Tùy chọn cho từng mẫu. Bỏ trống để dùng HTML và văn bản thuần trong dự án. |
| `OTP_SECRET` | Khóa HMAC độc lập, ít nhất 32 ký tự và khác cả hai khóa JWT. |
| `DB_HOST` | `127.0.0.1` |
| `DB_PORT` | `3306` |
| `DB_NAME` | `intern_management` |
| `DB_USER` | Mặc định là `root`. Có thể dùng tài khoản MySQL có quyền truy cập cơ sở dữ liệu. |
| `DB_PASSWORD` | Mật khẩu của tài khoản MySQL |
| `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` | Mặc định `false`. Với MySQL local tại `127.0.0.1`, có thể đặt `true` khi driver báo `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED`. |
| `JWT_ACCESS_SECRET` | Khóa ký Access Token, bắt buộc và dài ít nhất 32 ký tự. |
| `JWT_ACCESS_EXPIRES_IN` | Thời hạn Access Token tính bằng giây, mặc định `3600` (1 giờ). |
| `JWT_REFRESH_SECRET` | Khóa ký Refresh Token, bắt buộc, dài ít nhất 32 ký tự và khác khóa Access Token. |
| `JWT_REFRESH_EXPIRES_IN` | Thời hạn Refresh Token và phiên đăng nhập tính bằng giây, mặc định `1209600` (14 ngày). |
| `ADMIN_EMAIL` | Email dùng để tạo quản trị viên đầu tiên. Để trống cả hai biến `ADMIN_*` để bỏ qua bước này. |
| `ADMIN_PASSWORD` | Mật khẩu ban đầu của quản trị viên phải theo quy tắc đăng ký, ít nhất 15 ký tự và tối đa 72 byte UTF-8. |

Khi cài mới, chạy lệnh sau ba lần để tạo ba khóa độc lập cho `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` và `OTP_SECRET`. Nếu đã có cấu hình cũ, đổi tên `JWT_SECRET` thành `JWT_ACCESS_SECRET` và `JWT_EXPIRES_IN` thành `JWT_ACCESS_EXPIRES_IN`, sau đó tạo khóa riêng cho `JWT_REFRESH_SECRET`. Khởi động lại backend sau khi đổi cấu hình. Giữ khóa và mật khẩu ngoài Git.

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Khởi động MySQL và tạo cơ sở dữ liệu trước khi chạy backend. TypeORM kết nối khi NestJS khởi động. Tạo cơ sở dữ liệu bằng tài khoản có quyền tạo database.

```sql
CREATE DATABASE IF NOT EXISTS intern_management CHARACTER SET utf8mb4;
```

Với database mới hoặc đang dùng migration của TypeORM, chạy `npm run migration:run -w backend` theo mục 5 trước khi khởi động backend. Nếu đã nhập schema bằng SQL, xem hướng dẫn tạo bảng phiên ở mục 5 và kiểm tra hai bảng `tai_khoan`, `vai_tro` cùng vai trò `QUAN_TRI` trước khi cấu hình admin.

Khi có đủ `ADMIN_EMAIL` và `ADMIN_PASSWORD`, backend chỉ tạo tài khoản nếu chưa có quản trị viên. Backend giữ nguyên mật khẩu của admin hiện có. Nếu email đã thuộc về tài khoản khác và chưa có admin, backend báo lỗi khi khởi động để tránh cấp nhầm quyền. Có thể xóa hai giá trị này khỏi `.env` sau lần tạo thành công.

Nếu thay đổi cổng hoặc địa chỉ backend, tạo `frontend/.env.local` và đặt `VITE_API_URL` thành URL API tương ứng, bao gồm tiền tố `/api`.

```dotenv
VITE_API_URL=http://localhost:3000/api
```

Để trình duyệt gửi cookie Refresh Token, dùng cùng tên máy cho frontend và backend khi chạy local. Ví dụ, dùng `localhost` cho cả hai hoặc `127.0.0.1` cho cả hai. Khi triển khai, dùng HTTPS, đặt `NODE_ENV=production` để bật `Secure` và đặt frontend cùng site với backend vì cookie dùng `SameSite=Lax`.

Giữ thông tin đăng nhập MySQL trong `.env` ở thư mục gốc và tránh đưa tệp này lên Git.

### Cấu hình email Edunera

1. Xác minh tên miền với MailerSend, tạo API token cho phép gửi thư và điền ba biến `MAILERSEND_API_KEY`, `MAILERSEND_FROM_EMAIL`, `MAILERSEND_FROM_NAME` ở thư mục gốc. Cấu hình cũ `SMTP_*` không còn dùng trên backend chính.
2. Tạo `OTP_SECRET` riêng, chạy `npm run migration:run -w backend` và khởi động lại backend. Thiếu cấu hình sẽ chặn các luồng cần OTP. Admin, HR và Mentor vẫn đăng nhập bằng mật khẩu.
3. Mặc định [MailService](backend/src/features/mail/mail.service.ts) dùng [mẫu Edunera](backend/src/features/mail/mail.templates.ts) có HTML và văn bản thuần. Đặt `FRONTEND_ORIGIN` thành origin HTTPS công khai của web để tải logo. Khi ảnh bị chặn, tên Edunera vẫn hiển thị.
4. Muốn dùng mẫu trên MailerSend, tạo cả bản HTML và văn bản thuần trên dashboard, xuất bản rồi đặt ID vào biến tương ứng bên dưới. Provider gửi `template_id` và `personalization` theo [Email API của MailerSend](https://developers.mailersend.com/api/v1/email). Mỗi biến có thể cấu hình riêng.

| Mẫu | Biến ID | Dữ liệu động |
|---|---|---|
| OTP đăng ký | `MAILERSEND_TEMPLATE_REGISTER_OTP` | `{{code}}`, `{{minutes}}` |
| OTP đăng nhập | `MAILERSEND_TEMPLATE_LOGIN_OTP` | `{{code}}`, `{{minutes}}` |
| OTP khôi phục | `MAILERSEND_TEMPLATE_RECOVERY_OTP` | `{{code}}`, `{{minutes}}` |
| Đăng ký thành công | `MAILERSEND_TEMPLATE_REGISTER_SUCCESS` | `{{fullName}}` |
| Đặt lại mật khẩu thành công | `MAILERSEND_TEMPLATE_RESET_SUCCESS` | `{{fullName}}` |
| Đổi mật khẩu trong hồ sơ | `MAILERSEND_TEMPLATE_CHANGE_PASSWORD_SUCCESS` | `{{fullName}}` |
| Đăng nhập mới | `MAILERSEND_TEMPLATE_NEW_LOGIN` | `{{fullName}}` (mẫu dự phòng, chưa gửi tự động) |

Backend dùng `fetch` của Node.js để gửi từng email với thời gian chờ 8 giây. HTTP 202 kèm `x-message-id` cho biết MailerSend đã nhận thư vào hàng đợi. Kiểm tra mục Activity của MailerSend để xác nhận phát thư. Lỗi thư thông báo sau đăng ký hoặc đổi mật khẩu không làm mất kết quả đã lưu. Giữ API key, mã OTP, mật khẩu và token ngoài log, Git và các biến môi trường `VITE_*`.

## 3. Chạy dự án

Mở hai terminal ở thư mục gốc. Chạy backend với chế độ tự tải lại trong terminal thứ nhất.

```bash
npm run dev:backend
```

Chạy frontend trong terminal thứ hai.

```bash
npm run dev:frontend
```

| Địa chỉ mặc định | Kết quả |
|---|---|
| [Frontend](http://localhost:5173) | Giao diện React |
| `POST /api/auth/register` | Kiểm tra dữ liệu và gửi OTP đăng ký thực tập sinh. |
| `POST /api/auth/forgot-password` | Yêu cầu OTP khôi phục mật khẩu. |
| `POST /api/auth/reset-password` | Đổi mật khẩu bằng token nhận sau khi xác thực OTP và thu hồi các phiên cũ. |
| `POST /api/auth/change-password` | Xác minh mật khẩu hiện tại, đổi mật khẩu và chỉ giữ phiên gửi yêu cầu. |
| `POST /api/auth/otp/send` | Gửi lại OTP của một yêu cầu còn hiệu lực. |
| `POST /api/auth/otp/verify` | Xác thực OTP và hoàn tất bước tương ứng. |
| `POST /api/auth/login` | Đăng nhập bằng `email`, `password` và tùy chọn `rememberMe`. |
| `POST /api/auth/refresh-token` | Cấp Access Token mới, trả về tài khoản hiện tại và thay cookie Refresh Token. |
| `POST /api/auth/logout` | Thu hồi phiên hiện tại và xóa cookie Refresh Token. |
| `GET /api/auth/me` | Trả về thông tin `user` hiện tại của tài khoản đã đăng nhập. |
| `GET /api/profile/me` | Trả thông tin hồ sơ hiện tại, CCCD đã che; yêu cầu đăng nhập. |
| `GET /api/departments` | Cả bốn vai trò đã đăng nhập được xem danh sách phòng ban. |
| `POST /api/departments`, `PATCH /api/departments/:id`, `DELETE /api/departments/:id` | `QUAN_TRI` và `HR` được thêm, sửa, xóa phòng ban. |
| `GET /api/accounts` | Chỉ `QUAN_TRI` được xem danh sách tài khoản với CCCD đã che. |
| `POST /api/accounts` | Chỉ `QUAN_TRI` được tạo tài khoản `HR`, `MENTOR` hoặc `THUC_TAP_SINH`. |
| `GET`, `POST /api/internship-programs`, `PATCH`, `DELETE /api/internship-programs/:id` | Chỉ `HR` được xem và quản lý chương trình thực tập. |
| [`GET /api/health`](http://localhost:3000/api/health) | HTTP 200 nếu API đang chạy |
| [`GET /api/health/db`](http://localhost:3000/api/health/db) | HTTP 200 nếu kết nối MySQL thành công, HTTP 503 nếu không kết nối được |

### Đăng ký thực tập sinh

Trang [Đăng ký](http://localhost:5173/sign-up) yêu cầu người dùng điền đủ cả hai bước và xác nhận mật khẩu trùng khớp. API công khai `POST /api/auth/register` yêu cầu đủ bảy trường trong ví dụ dưới đây.

```json
{
  "email": "intern@example.test",
  "password": "mat-khau-minh-hoa",
  "fullName": "Nguyễn Văn An",
  "phoneNumber": "0901234567",
  "dateOfBirth": "2004-02-29",
  "gender": "NAM",
  "identityNumber": "012345678901"
}
```

Frontend và backend dùng [cùng bộ quy tắc xác thực](backend/src/shared/auth-validation.ts). Email hỗ trợ Unicode, tối đa 150 ký tự và tối đa 64 byte trước dấu `@`. Mật khẩu mới phải dài ít nhất 15 ký tự, tối đa 72 byte UTF-8 và có ít nhất một ký tự khác khoảng trắng. Hệ thống giữ nguyên khoảng trắng trong mật khẩu hợp lệ.

Họ tên phải có nội dung và dài tối đa 150 ký tự sau khi bỏ khoảng trắng ở hai đầu. Số điện thoại gồm 10–11 chữ số và số CCCD gồm 12 chữ số. Ngày sinh phải là ngày hợp lệ dạng `YYYY-MM-DD` từ năm 1000 đến hôm nay theo giờ Việt Nam. Giới tính nhận một trong ba giá trị `NAM`, `NU` hoặc `KHAC`.

| HTTP | Kết quả |
|---|---|
| 200 | Trả yêu cầu OTP với `purpose: "register"`. Chưa tạo tài khoản. |
| 400 | Dữ liệu không hợp lệ hoặc gửi thêm trường ngoài danh sách, kể cả `role` và `roleId`. |
| 409 | Email hoặc số căn cước đã được sử dụng. Backend kiểm tra trước khi tạo yêu cầu OTP và gửi thư. Người dùng có thể sửa thông tin ngay trên form. |
| 429 | Mỗi tiến trình cho phép 5 lần đăng ký/email/phút và 30 lần/IP/phút, độc lập với đăng nhập. Yêu cầu OTP đang chờ còn có giới hạn gửi riêng. Đọc `retryAfter` để biết số giây cần chờ. |
| 503 | Thiếu vai trò `THUC_TAP_SINH`, lỗi cấu hình OTP hoặc không gửi được thư. Xem bảng lỗi OTP bên dưới. |

Sau khi xác thực OTP, backend tự gán vai trò `THUC_TAP_SINH` và ghi vào `tai_khoan`. Bảng `thuc_tap_sinh` cần mã sinh viên, trường và ngành nên chưa tạo bản ghi ở bước đăng ký.

### Admin xem và tạo tài khoản

Trang `/admin/accounts` gọi `GET /api/accounts` để xem tài khoản HR, Mentor và thực tập sinh. API tìm theo họ tên hoặc email, lọc theo vai trò và trạng thái, sắp xếp và phân trang trên máy chủ. Mỗi dòng trong `items` gồm `id`, `fullName`, `email`, `identityNumber` đã che hoặc `null`, `role`, `status` (`HOAT_DONG` hoặc `KHOA`) và `createdAt`. Sau khi tạo thành công, giao diện tải lại danh sách theo bộ lọc hiện tại. Chưa có API khóa, mở khóa hoặc đặt lại mật khẩu thay người khác.

Admin đã đăng nhập gọi `POST /api/accounts` với Access Token dạng Bearer. Các trường bắt buộc gồm `email`, `password`, `fullName` và `role`. Admin chỉ được chọn `HR`, `MENTOR` hoặc `THUC_TAP_SINH`. Backend không cho phép chỉ định vai trò `QUAN_TRI` qua API này.

Admin có thể bỏ qua `phoneNumber`, `dateOfBirth`, `gender` và `identityNumber` khi tạo tài khoản. Các trường được gửi lên, bao gồm mật khẩu mới, phải tuân theo quy tắc đăng ký ở trên.

```json
{
  "email": "mentor@example.test",
  "password": "mat-khau-mau-cho-mentor",
  "fullName": "Nguyễn Văn An",
  "role": "MENTOR"
}
```

API trả HTTP 201 với `{"message":"Tạo tài khoản thành công."}`. Trả HTTP 401 nếu chưa đăng nhập, 403 nếu người dùng không phải admin, 400 nếu dữ liệu hoặc vai trò không hợp lệ, 409 nếu email/CCCD đã được sử dụng và 503 nếu vai trò chưa được khởi tạo. API tạo bản ghi trong `tai_khoan`; hồ sơ chi tiết ở bảng `thuc_tap_sinh` hoặc `mentor` cần thông tin bổ sung nên chưa được tạo tại đây.

### Hồ sơ hiện tại

`GET /api/profile/me` dùng Access Token Bearer và chỉ đọc dữ liệu của tài khoản trong phiên hiện tại. Frontend có thể dùng chung dữ liệu cho `ProfileBanner`, `ProfileDropdown` và trang `/profile`, rồi cache phía client bằng TanStack Query. API đặt `Cache-Control: no-store`; CCCD chỉ trả dạng che giữa, ví dụ `1234****9012`.

Phản hồi có các trường chung `accountNo`, `fullName`, `email`, `phoneNumber`, `dateOfBirth`, `gender`, `identityNumber` và `role`. Với vai trò `THUC_TAP_SINH`, API trả thêm `intern` (mã sinh viên, trường, ngành) và `internships` dạng danh sách (hồ sơ, chương trình, mentor). Với `MENTOR`, API trả `mentor` và `department`. `HR` và `QUAN_TRI` chỉ có thông tin chung. Nếu tài khoản chưa có bản ghi hồ sơ intern/mentor, phần tương ứng là `null`; intern không có hồ sơ thực tập thì `internships` là mảng rỗng. Endpoint này hiện chỉ đọc, chưa có API sửa hoặc xóa.

Dashboard, menu tài khoản và trang `/profile` dùng chung `GET /api/profile/me`. Trong mục **Đổi mật khẩu**, người dùng nhập mật khẩu hiện tại, mật khẩu mới và xác nhận mật khẩu mới ngay tại trang hồ sơ. Các thống kê mẫu trên dashboard, trang xem trước của thực tập sinh và danh sách hồ sơ mẫu trong chương trình chưa có API tương ứng.

Ví dụ phần dữ liệu bổ sung cho thực tập sinh:

```json
{
  "accountNo": "12",
  "fullName": "Nguyễn Văn An",
  "email": "intern@example.test",
  "phoneNumber": "0901234567",
  "dateOfBirth": "2004-02-29",
  "gender": "NAM",
  "identityNumber": "0123****8901",
  "role": ["THUC_TAP_SINH"],
  "intern": {
    "studentCode": "SV001",
    "university": { "id": 3, "code": "UNI", "name": "Đại học Ví dụ" },
    "major": { "id": 4, "code": "IT", "name": "Công nghệ thông tin" }
  },
  "internships": [
    {
      "id": 21,
      "status": "DA_DUYET",
      "program": {
        "id": 8,
        "code": "INT-01",
        "name": "Frontend",
        "status": "TIEP_NHAN",
        "startDate": "2026-01-01",
        "endDate": "2026-03-31"
      },
      "mentor": { "id": 5, "employeeCode": "NV005", "fullName": "Trần Thị Mentor" }
    }
  ]
}
```

### API Contract OTP

Dùng `authClient` với `withCredentials: true`, JSON, không gửi Bearer. Trình duyệt gửi `Origin` khớp với `FRONTEND_ORIGIN` khi đăng nhập hoặc xác thực OTP. Các API Auth trả `Cache-Control: no-store`. Không gửi thêm trường ngoài hợp đồng.

| Bắt đầu bằng POST | Body | Phản hồi HTTP 200 |
|---|---|---|
| `/api/auth/register` | Bảy trường ở mục Đăng ký thực tập sinh | Yêu cầu OTP `register` |
| `/api/auth/login` | `email`, `password`, `rememberMe?` kiểu boolean | Thực tập sinh nhận yêu cầu OTP `login` sau khi đúng mật khẩu. Ba vai trò khác nhận phiên ngay. |
| `/api/auth/forgot-password` | `email` | Yêu cầu OTP `forgot-password` cho mọi email hợp lệ về định dạng |

Ví dụ phản hồi yêu cầu OTP. Frontend kiểm tra `otpRequired` trước khi lưu phiên. Ở bước này API không cấp JWT và không đặt cookie.

```json
{
  "otpRequired": true,
  "purpose": "login",
  "requestId": "57db71de-b4c4-4e73-8f15-eb68d5b0db5e",
  "expiresIn": 300,
  "resendAfter": 60,
  "message": "Mã OTP đã được gửi đến email của bạn."
}
```

- `POST /api/auth/otp/send` nhận `{ email, purpose, requestId }` của yêu cầu đang chờ. Trả cùng cấu trúc trên, giữ `requestId` và vô hiệu mã trước. Được gửi lại tối đa 3 lần trong một yêu cầu.
- Khi còn yêu cầu đang chờ, chờ 60 giây từ lần cấp mã gần nhất cho cùng email và mục đích, kể cả khi bắt đầu lại. Sau khi xác thực thành công, yêu cầu đã đóng nên lần đăng nhập hoặc khôi phục mới không phải chờ hết 60 giây. Giới hạn theo email và IP vẫn áp dụng.
- Khi nhận `resendAfter` hoặc `retryAfter` từ thao tác gửi lại, frontend cập nhật mốc `resendAt` trong trạng thái điều hướng. Tải lại trang chỉ đếm phần thời gian còn lại.
- `POST /api/auth/otp/verify` nhận thêm `code` dạng chuỗi 6 chữ số, giữ số 0 đầu. Mỗi mã có hạn 5 phút. Nhập sai tối đa 5 lần cho cả yêu cầu, kể cả khi gửi lại. Sau khi thành công, không thể dùng lại mã hoặc yêu cầu. Bắt đầu lại sẽ thay thế yêu cầu cũ.
- Khi hết thời gian hoặc hết lượt, quay về form tương ứng. Gửi lại và xác thực dùng chung giới hạn 30 lần/IP/phút trên mỗi tiến trình.

```json
{
  "email": "intern@example.test",
  "purpose": "login",
  "requestId": "57db71de-b4c4-4e73-8f15-eb68d5b0db5e",
  "code": "012345"
}
```

| Mục đích | Kết quả xác thực HTTP 200 | Xử lý trên web |
|---|---|---|
| `register` | `{"message":"Đăng ký thành công."}` | Tài khoản đã được tạo, chuyển sang đăng nhập. |
| `login` | `{ accessToken, user }` và cookie HttpOnly như mục Đăng nhập | Cập nhật auth store, giữ lựa chọn `rememberMe` ban đầu và chuyển hướng nội bộ. |
| `forgot-password` | `{ token, expiresIn: 900 }` | Hiển thị form đặt lại mật khẩu. Giữ token trong bộ nhớ, không đưa vào URL hoặc bộ nhớ lâu dài. |

Lỗi OTP có dạng `{ statusCode, code, message, retryAfter? }`. Các khoảng thời gian trả về tính bằng giây.

| HTTP | `code` | Xử lý |
|---|---|---|
| 400 | `OTP_INVALID` | Mã sai, hết hạn, đã dùng hoặc sai email, mục đích hay yêu cầu. Kiểm tra mã mới nhất hoặc bắt đầu lại. |
| 400 | `RESET_TOKEN_INVALID` | Quyền đặt lại mật khẩu đã hết hạn, đã dùng hoặc không hợp lệ. Yêu cầu OTP khôi phục mới. |
| 400 | `PASSWORD_UNCHANGED` | Chọn mật khẩu khác mật khẩu hiện tại. |
| 429 | `OTP_COOLDOWN` | Đợi `retryAfter` giây trước khi gửi tiếp. |
| 429 | `OTP_ATTEMPTS_EXCEEDED` | Hết lượt nhập mã, bắt đầu yêu cầu mới. |
| 429 | `OTP_RESEND_LIMIT` | Hết lượt gửi lại. Dùng mã mới nhất nếu còn hạn hoặc bắt đầu lại. |
| 429 | `RATE_LIMITED` | Đợi theo header `Retry-After` hoặc trường `retryAfter`. |
| 503 | `MAIL_UNAVAILABLE` | Kiểm tra dịch vụ gửi thư. Nếu lỗi khi gửi mã đăng ký hoặc đăng nhập đã cấp, mã bị vô hiệu và `retryAfter` cho biết số giây còn phải chờ trước khi thử lại. Lỗi cấu hình trước khi cấp mã không tạo thời gian chờ mới. |
| 503 | `OTP_UNAVAILABLE` | Kiểm tra cấu hình khóa OTP. Không có phiên mới. |

Các lỗi HTTP hiện có vẫn dùng `statusCode` và `message`. Lỗi DTO trả 400 với mảng thông báo. Thông tin đăng nhập thay đổi có thể trả 401, origin hoặc vai trò không hợp lệ trả 403.

Nếu email hoặc CCCD được tài khoản khác sử dụng trong lúc chờ nhập mã, ràng buộc duy nhất của MySQL chặn việc tạo tài khoản trùng. Khi đó `POST /api/auth/otp/verify` trả 409 và đóng yêu cầu đã xác thực. Frontend đưa người dùng về đăng ký. Có thể gửi thông tin đã sửa ngay nếu còn lượt đăng ký.

### Đổi mật khẩu trong hồ sơ

Frontend kiểm tra hai lần nhập mật khẩu mới trùng nhau rồi gọi `POST /api/auth/change-password` qua `apiClient` với `withCredentials: true`, Bearer Access Token và JSON gồm `currentPassword`, `newPassword`. Mật khẩu hiện tại áp dụng quy tắc đăng nhập. Mật khẩu mới phải khác mật khẩu hiện tại và đáp ứng quy tắc đăng ký. Khi ngoại tuyến, form báo lỗi ngay. Người dùng cần bấm đổi mật khẩu lại sau khi có mạng.

- Thành công trả HTTP 200 với `{"message":"Đổi mật khẩu thành công."}`. Backend giữ phiên xác định bởi Access Token, thu hồi các phiên khác của cùng tài khoản và hủy OTP cùng token khôi phục chưa dùng trong cùng giao dịch. Hệ thống gửi email thông báo sau khi lưu.
- Nếu một tab khác đã đăng nhập lại cùng tài khoản, backend cấp lại cookie HttpOnly cho phiên gửi yêu cầu, giữ hạn phiên và trả thêm `rememberMe` để web đồng bộ `ims_session` theo lựa chọn ghi nhớ gần nhất trên trình duyệt. Cookie thuộc tài khoản khác hoặc phiên thay thế không còn hợp lệ sẽ khiến API trả HTTP 409 và yêu cầu tải lại trang. Mật khẩu vẫn giữ nguyên.
- Khi tạo OTP đăng nhập cho thực tập sinh, backend kiểm tra lại phiên bản mật khẩu ngay trong giao dịch. Mã gắn với mật khẩu cũ không làm người dùng phải đợi 60 giây khi đăng nhập bằng mật khẩu mới.
- Sai mật khẩu hiện tại trả HTTP 400 với mã `CURRENT_PASSWORD_INVALID`. Dùng lại mật khẩu hiện tại trả HTTP 400 với mã `PASSWORD_UNCHANGED`. Cả hai trường hợp đều giữ nguyên phiên đăng nhập.
- Giới hạn riêng 5 yêu cầu mỗi tài khoản và 30 yêu cầu mỗi IP trong một phút. Khi vượt giới hạn, API trả HTTP 429 kèm `Retry-After`.

### Khôi phục mật khẩu

1. Gọi `POST /api/auth/forgot-password` với `{"email":"intern@example.test"}`. Phản hồi, thời gian chờ gửi lại và giới hạn nhập sai giống nhau cho email đã đăng ký, bị khóa hoặc không tồn tại. Chỉ gửi thư cho tài khoản đang hoạt động. Gửi thư bất đồng bộ, nếu thất bại mã bị vô hiệu. Giới hạn 3 yêu cầu ban đầu/email/15 phút và 30 yêu cầu/IP/phút.
2. Xác thực OTP như trên. Token đặt lại mật khẩu có hạn 15 phút và chỉ dùng một lần. Xác thực OTP khôi phục mới thay thế token chưa dùng trước đó. Nếu tải lại form đặt mật khẩu, token trong bộ nhớ sẽ mất. Frontend chuyển về `/forgot-password` và hướng dẫn nhận mã mới.
3. Gọi `POST /api/auth/reset-password` với `{"token":"<token vừa nhận>","newPassword":"mat-khau-moi-minh-hoa"}`. Mật khẩu mới phải khác mật khẩu hiện tại và đáp ứng quy tắc đăng ký. Sai token, hết hạn, token đã dùng hoặc mật khẩu không hợp lệ trả HTTP 400. Giới hạn riêng 30 yêu cầu/IP/phút.
4. Khi thành công, API trả HTTP 200 với `{"message":"Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại."}`. Backend đổi mật khẩu, đánh dấu token đã dùng, hủy các yêu cầu OTP còn chờ và thu hồi mọi phiên của tài khoản trong cùng transaction. Hệ thống gửi email thông báo sau khi lưu thành công.

### Đăng nhập

`POST /api/auth/login` nhận JSON gồm `email` và `password`. Tài khoản cũ có thể đăng nhập với mật khẩu từ 6 ký tự đến 72 byte UTF-8, có ít nhất một ký tự khác khoảng trắng. API phân biệt dấu trong email và bỏ qua khác biệt chữ hoa, chữ thường.

Frontend chỉ giữ Access Token trong bộ nhớ của tab. Cookie `ims_session` lưu mã phiên và tùy chọn ghi nhớ để nhận diện phiên khi tải lại trang. Cookie này dùng `SameSite=Lax`, bật `Secure` trên HTTPS và ở bản build production. Khi nâng cấp, ứng dụng xóa cookie chứa Access Token cũ. Mã phiên riêng lẻ không thể dùng để đăng nhập.

- Backend chỉ gửi Refresh Token qua cookie `refreshToken` với `HttpOnly`, `SameSite=Lax`, `Path=/api/auth` và `Secure` khi chạy production. Với `rememberMe: true`, mỗi lần đặt cookie có hạn tối đa 7 ngày và không vượt quá hạn phiên. Nếu bỏ qua hoặc gửi `false`, cookie chỉ dùng cho phiên trình duyệt.
- Các API đăng nhập, xác thực OTP, refresh và đăng xuất yêu cầu header `Origin` khớp với `FRONTEND_ORIGIN` hoặc một trong hai origin mặc định khi để trống cấu hình. Quy tắc này cũng áp dụng khi đổi mật khẩu có gửi cookie. Trình duyệt tự gửi header này. Khi thử bằng Postman, đặt `Origin: http://localhost:5173` nếu dùng cấu hình mặc định và bật lưu cookie để nhận token mới sau mỗi lần refresh.

Ví dụ dưới đây là phản hồi HTTP 200 khi đăng nhập từ web bằng tài khoản người hướng dẫn.

```json
{
  "accessToken": "<JWT>",
  "user": {
    "accountNo": "7",
    "email": "mentor@example.test",
    "role": ["MENTOR"],
    "exp": 1800000000
  }
}
```

`user.accountNo` là ID tài khoản dạng chuỗi, `user.email` là email đã lưu, `user.role` chứa mã vai trò trong `vai_tro` và `user.exp` là thời điểm Access Token hết hạn (Unix giây). Cả hai token chứa `sub` trùng với `accountNo`, mã phiên `sid`, mã token `jti`, `iat`, `exp` và `type` tương ứng là `access` hoặc `refresh`.

| HTTP | Trường hợp |
|---|---|
| 400 | Dữ liệu sai định dạng, thiếu hoặc thừa trường. |
| 401 | Email hoặc mật khẩu không chính xác. |
| 403 | Origin không hợp lệ, tài khoản bị khóa hoặc chưa được cấp vai trò hợp lệ. |
| 429 | Vượt giới hạn đăng nhập hoặc còn yêu cầu OTP đang chờ. Đọc `retryAfter` trong phản hồi. Lỗi `RATE_LIMITED` còn có header `Retry-After`. |
| 503 | Không thể cấp hoặc gửi OTP đăng nhập cho thực tập sinh. Xem bảng lỗi OTP. |

API đếm các yêu cầu vượt qua kiểm tra DTO trong từng khoảng 60 giây tính từ lần thử đầu tiên. Mỗi email được thử tối đa 5 lần. Đăng nhập thành công đặt lại bộ đếm của email. Mỗi IP được gửi tối đa 30 yêu cầu trong 60 giây, kể cả khi đăng nhập thành công.

Bộ đếm nằm trong bộ nhớ từng tiến trình backend và được xóa khi khởi động lại. Khi chạy nhiều tiến trình, cần dùng kho lưu trữ chung nếu muốn áp dụng cùng một giới hạn trên toàn hệ thống.

### Làm mới Access Token và đăng xuất

Web gọi cả hai API bằng `authClient` với `withCredentials: true`, không gửi body. Chỉ cần cookie Refresh Token, kể cả khi Access Token đã hết hạn. Backend từ chối Origin thiếu, `null` hoặc không khớp với mã HTTP 403 trước khi thay đổi phiên.

| API | HTTP | Kết quả |
|---|---|---|
| `POST /api/auth/refresh-token` | 200 | Trả JSON `{ accessToken, user }` như đăng nhập, với vai trò hiện tại. Header `Set-Cookie` thay Refresh Token. Mã phiên và hạn phiên giữ nguyên. |
| `POST /api/auth/refresh-token` | 401 | Thiếu cookie, token sai chữ ký, sai loại, hết hạn hoặc phiên không còn hiệu lực. |
| `POST /api/auth/refresh-token` | 401 với `code: REFRESH_TOKEN_REUSED` | Token đã được thay thế. Backend thu hồi cả phiên đó, bao gồm các token vừa cấp. Các phiên khác vẫn hoạt động. |
| `POST /api/auth/refresh-token` | 403 | Tài khoản bị khóa hoặc vai trò không hợp lệ. |
| `POST /api/auth/logout` | 200 | Đánh dấu `thu_hoi_luc`, xóa cookie bằng `Max-Age=0` và trả `{"message":"Đăng xuất thành công."}`. Có thể gọi lại khi cookie đã bị xóa. |

Khi đăng xuất, frontend gửi thêm Bearer nếu có để xác định phiên của tab hiện tại. Nếu một tab khác đã đăng nhập, backend giữ lại cookie của phiên mới. Khi Bearer đã hết hạn, API yêu cầu cookie cùng phiên và trả 401 nếu cookie bị thiếu hoặc thuộc phiên khác.

Các module frontend gọi API được bảo vệ qua [apiClient](frontend/src/lib/api-client.ts). Chỉ khi nhận HTTP 410 với `code: ACCESS_TOKEN_EXPIRED`, Axios mới tự refresh và gửi lại từng yêu cầu tối đa một lần. Các yêu cầu trong cùng tab dùng chung một lần refresh. Trên trình duyệt hỗ trợ Web Locks, các tab lần lượt refresh để tránh gửi trùng cookie. Khi tải lại trang và còn cookie `ims_session`, frontend dùng cookie HttpOnly để làm mới phiên. Nếu máy chủ từ chối phiên cũ, các trang công khai vẫn mở được, kể cả trang xác thực OTP. Khi gặp lỗi mạng hoặc máy chủ, chọn **Thử lại** để khôi phục phiên. Khi refresh bị từ chối với mã 401 hoặc 403, người dùng cần đăng nhập lại.

Khi đăng xuất lúc mất mạng, ứng dụng xóa thông tin đăng nhập trên thiết bị và thông báo nếu chưa thể xác nhận việc thu hồi phiên trên máy chủ. Lỗi 401 ở tab cũ không tự gọi API đăng xuất của phiên mới.

### Xác thực và phân quyền API

Gửi `Authorization: Bearer <accessToken>` khi gọi API được bảo vệ. Để kiểm tra tài khoản, thay `<accessToken>` trong lệnh sau bằng token nhận từ API đăng nhập.

```bash
curl -H "Authorization: Bearer <accessToken>" http://localhost:3000/api/auth/me
```

`GET /api/auth/me` chỉ trả về `{ accountNo, email, role, exp }` của tài khoản trong phiên, cùng cấu trúc với trường `user` khi đăng nhập. Frontend có thể gọi API này khi Access Token còn trong bộ nhớ. Sau khi tải lại trang, frontend lấy `user` từ phản hồi của `POST /api/auth/refresh-token`.

Mỗi lần đăng nhập tạo một phiên riêng có thời hạn theo `JWT_REFRESH_EXPIRES_IN`. Với mỗi yêu cầu, `JwtStrategy` kiểm tra chữ ký HS256, thời hạn, loại token và phiên thuộc đúng tài khoản. Guard dùng vai trò hiện tại trong MySQL nên việc khóa tài khoản hoặc đổi quyền có hiệu lực từ yêu cầu tiếp theo.

| HTTP | Cách xử lý trên frontend |
|---|---|
| 401 | Thiếu hoặc sai Bearer token, dùng Refresh Token, phiên hết hạn, bị thu hồi hoặc không còn tồn tại. Yêu cầu đăng nhập lại. |
| 403 | Tài khoản bị khóa, vai trò không hợp lệ hoặc thiếu quyền truy cập. Hiển thị thông báo từ `message`. |
| 410 | Khi `response.data.code === 'ACCESS_TOKEN_EXPIRED'`, Axios tự làm mới Access Token và gửi lại yêu cầu. |

### Dùng Guard trong module khác

Thêm `AuthModule` từ `../auth` vào `imports` của module nghiệp vụ như [DepartmentsModule](backend/src/features/departments/departments.module.ts). Ví dụ dưới đây chỉ cho phép quản trị viên và nhân sự xem thông tin người đang truy cập.

```ts
import { Controller, Get, UseGuards } from '@nestjs/common'
import { CurrentUser, JwtAuthGuard, Roles, RolesGuard, type AuthUser } from '../auth'

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportsController {
  @Get('viewer')
  @Roles('QUAN_TRI', 'HR')
  viewer(@CurrentUser() user: AuthUser) {
    return user
  }
}
```

- API chỉ cần đăng nhập dùng `@UseGuards(JwtAuthGuard)`. `@CurrentUser()` trả về `accountNo`, `email`, `role` và `exp`.
- Khi giới hạn quyền, đặt `JwtAuthGuard` trước `RolesGuard`. Người dùng cần có một trong các vai trò ghi trong `@Roles(...)`. Kể cả `QUAN_TRI` cũng cần được liệt kê nếu được phép truy cập.
- `@Roles` ở phương thức thay thế danh sách trên controller. [DepartmentsController](backend/src/features/departments/departments.controller.ts) đặt quyền mặc định cho `QUAN_TRI` và `HR`, đồng thời mở quyền đọc cho cả bốn vai trò.
- [InternshipProgramsController](backend/src/features/internship-programs/internship-programs.controller.ts) chỉ cho phép tài khoản `HR` xem, tạo, cập nhật và xóa chương trình thực tập. API trả 401 khi thiếu xác thực và 403 khi sai vai trò.

## 4. Kiểm thử và build

```bash
npm test
node --test frontend/test/*.test.mjs
npm run build
npm run start:backend
```

`npm test` chạy bộ kiểm thử backend với dữ liệu mô phỏng. `node --test frontend/test/*.test.mjs` kiểm tra khôi phục phiên, quyền vào trang và xử lý refresh của Axios. `npm run build` tạo bản build của cả hai workspace. `npm run start:backend` chạy bản build NestJS và cần kết nối MySQL.

### Kiểm thử tích hợp Auth với MySQL

Bật MySQL local, cấu hình kết nối trong `.env` theo mục 2 và giữ nguyên `DB_NAME` của môi trường phát triển. Tài khoản MySQL cần quyền tạo database, bảng và trigger.

```bash
npm run test:auth
```

[Bộ kiểm thử tích hợp](backend/integration/auth.mjs) tự khởi động NestJS, chạy migration trên `intern_management_auth_test` và gọi API qua Axios của frontend. Các ca kiểm thử bao gồm xác thực OTP, thu hồi phiên, quản trị tài khoản, hồ sơ, đổi tên phòng ban và hủy chương trình. Mỗi ca chỉ dọn dữ liệu do chính nó tạo. Bộ test chặn thư tại provider và lấy mã từ mẫu đã render. Không cần API key hoặc máy chủ thư thật.

Để thử thủ công, chạy `npm run start:auth-test`. API test dùng `http://127.0.0.1:3100/api`, nhận `Origin: http://127.0.0.1:5174` và gửi thư tới SMTP local ở `127.0.0.1:1025`. Access Token có hạn 15 giây, Refresh Token có hạn 1 giờ. Mỗi lần khởi động lại server test cần đăng nhập lại.

Chạy frontend trong cửa sổ PowerShell riêng rồi mở [trang đăng ký](http://127.0.0.1:5174/sign-up).

```powershell
$env:VITE_API_URL = 'http://127.0.0.1:3100/api'
npm run dev -w frontend -- --host 127.0.0.1 --port 5174 --strictPort
```

## 5. TypeORM và migration

Migration khởi tạo trong `backend/src/database/migrations/` tạo 27 bảng, các ràng buộc, index và 4 trigger theo schema SQL được cung cấp. Sau khi tạo database và điền `.env`, chạy lệnh sau từ thư mục gốc.

```bash
npm run migration:run -w backend
```

Lệnh này ghi nhận các migration đã chạy trong bảng `migrations`. File kiểm tra ràng buộc chứa dữ liệu thử và các câu SQL cố ý gây lỗi, được chạy riêng trong môi trường kiểm tra.

Migration `RequireStudentCode` bổ sung ràng buộc mã sinh viên có ký tự ngoài khoảng trắng, theo ca `CK-27` trong file kiểm tra được cung cấp.

Migration `SeedDefaultRoles` tạo 4 vai trò trong bảng `vai_tro` với ID tự tăng.

| Mã vai trò | Tên hiển thị |
|---|---|
| `QUAN_TRI` | Quản trị viên |
| `HR` | Nhân sự |
| `MENTOR` | Người hướng dẫn |
| `THUC_TAP_SINH` | Thực tập sinh |

Chạy `npm run migration:run -w backend` để áp dụng các migration còn thiếu, bao gồm migration tạo vai trò. Khi hoàn tác migration tạo vai trò, cần xử lý các tài khoản hoặc liên kết quyền đang tham chiếu đến vai trò trước.

Migration [CreateLoginSessions](backend/src/database/migrations/1798527457269-CreateLoginSessions.ts) tạo bảng `phien_dang_nhap` với mã phiên, ID tài khoản, hạn dùng và thời điểm thu hồi. Đặt `thu_hoi_luc` thành thời điểm hiện tại để vô hiệu hóa một phiên. Hoàn tác migration này sẽ xóa bảng và toàn bộ phiên đăng nhập.

Migration [AddRefreshTokenId](backend/src/database/migrations/1798527457270-AddRefreshTokenId.ts) thêm cột `ma_refresh_token` để lưu `jti` hiện hành của phiên. Mỗi lần refresh, transaction chỉ thay mã nếu nó vẫn khớp với token đã gửi. Các phiên cũ thiếu mã này cần đăng nhập lại khi làm mới token. Hoàn tác migration bằng `npm run migration:revert -w backend` khi đây là migration gần nhất sẽ xóa cột này. Khi đó cần dùng lại phiên bản backend tương ứng.

Nếu đã nhập schema bằng SQL và chưa có bảng `migrations`, migration khởi tạo sẽ dừng vì các bảng nghiệp vụ đã tồn tại. Khi đã có `tai_khoan` nhưng thiếu `phien_dang_nhap`, chạy câu `CREATE TABLE phien_dang_nhap` trong hàm `up` của `CreateLoginSessions` trước. Nếu bảng phiên chưa có cột `ma_refresh_token`, chạy một lần câu lệnh sau.

```sql
ALTER TABLE phien_dang_nhap ADD ma_refresh_token CHAR(36) NULL;
```

Migration [CreatePasswordResets](backend/src/database/migrations/1798618000000-CreatePasswordResets.ts) tạo bảng `dat_lai_mat_khau` để lưu ID tài khoản, hash SHA-256 của token, thời điểm tạo, hết hạn và sử dụng. Với schema nhập bằng SQL, chỉ chạy câu `CREATE TABLE` trong hàm `up` nếu chưa có bảng này. Khi đây là migration mới nhất, `npm run migration:revert -w backend` xóa bảng và làm mất hiệu lực các token đang chờ.

Migration [CreateOtp](backend/src/database/migrations/1798704000000-CreateOtp.ts) chỉ thêm bảng `xac_thuc_otp`. Với schema nhập SQL, chạy câu `CREATE TABLE` trong `up` nếu bảng chưa tồn tại. Mỗi email và mục đích có tối đa một yêu cầu. Bảng lưu HMAC-SHA256 của mã và dữ liệu đăng ký tạm với mật khẩu đã băm bcrypt. Xác thực thành công sẽ xóa yêu cầu. Mỗi lần cấp mã dọn các yêu cầu đã hết hạn. Chạy `npm run migration:revert -w backend` khi đây là migration gần nhất để xóa bảng OTP và các yêu cầu còn chờ, sau đó dùng lại backend tương ứng. Tài khoản và phiên hiện có được giữ nguyên.

Sau khi cập nhật từ `develop`, chạy `npm run migration:run -w backend` ngay cả khi đã có bảng OTP. [AddCancelledProgramStatus](backend/src/database/migrations/1798704000000-AddCancelledProgramStatus.ts) và `CreateOtp` có cùng mốc thời gian nhưng là hai migration riêng. Migration chương trình mở rộng ràng buộc trạng thái để chấp nhận `HUY` và giữ nguyên dữ liệu hiện có. Chỉ hoàn tác được migration này khi không có chương trình đã hủy. Kiểm tra tên migration chạy cuối trong bảng `migrations` trước khi hoàn tác.

Đặt entity trong thư mục tính năng, đặt tên theo mẫu `*.entity.ts`. Đăng ký entity trong module của tính năng bằng `TypeOrmModule.forFeature([Entity])` để sử dụng repository qua `@InjectRepository(Entity)`.

Schema được quản lý bằng migration với `synchronize: false`. Sau khi thêm hoặc sửa entity, tạo migration từ thư mục gốc khi MySQL đang chạy.

```bash
npm run migration:generate -w backend -- src/database/migrations/Init
npm run migration:run -w backend
```

Lệnh tạo migration so sánh entity với schema hiện tại. Hiện schema được khởi tạo từ SQL, entity nghiệp vụ sẽ được bổ sung khi triển khai từng module. Cần ánh xạ đầy đủ các bảng hiện có trước khi dùng lệnh generate trên database này để tránh sinh thao tác xóa bảng ngoài ý muốn. Kiểm tra SQL trong tệp được tạo trước khi chạy.

Để hoàn tác migration gần nhất, dùng lệnh sau. Hoàn tác migration khởi tạo sẽ xóa 27 bảng cùng dữ liệu bên trong. MySQL tự commit các lệnh DDL, nên nếu migration thất bại giữa chừng cần kiểm tra schema trước khi chạy lại.

```bash
npm run migration:revert -w backend
```

## 6. Cấu trúc thư mục

```text
backend/
  src/
    main.ts
    app.module.ts
    database/
      database.config.ts   Cấu hình TypeORM
      database.module.ts   Đăng ký kết nối
      database.service.ts  Kiểm tra kết nối
      data-source.ts       Cấu hình cho CLI migration
      migrations/          Các migration
    health/               Module kiểm tra trạng thái API và MySQL
    features/
      accounts/           Entity, AccountsService và API admin xem, tạo tài khoản
      auth/               Đăng ký, đăng nhập, OTP, phiên, JWT, Guard và Decorator dùng chung
      mail/               MailService, MailerSendProvider và các mẫu email
      departments/        Quản lý phòng ban và ví dụ phân quyền theo vai trò
      internship-programs/ Quản lý chương trình thực tập dành cho HR
      profile/            Đọc hồ sơ tài khoản hiện tại và các quan hệ theo vai trò
    shared/               Hàm băm và kiểm tra mật khẩu bằng bcrypt
  test/                   Kiểm thử backend
frontend/
  src/         Giao diện React và API client
.env.example   Mẫu cấu hình backend
package.json   Khai báo workspaces và lệnh dùng chung
```

Xem thêm hướng dẫn phát triển giao diện tại [frontend/SETUP.md](frontend/SETUP.md).
