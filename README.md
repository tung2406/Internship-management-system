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
| `SMTP_HOST` | Máy chủ gửi email đặt lại mật khẩu. |
| `SMTP_PORT` | Mặc định `587` (STARTTLS). Cổng `465` dùng TLS ngay khi kết nối. |
| `SMTP_USER`, `SMTP_PASSWORD` | Tài khoản và mật khẩu SMTP. Để trống cả hai khi dùng máy chủ thử nghiệm local không yêu cầu đăng nhập. |
| `SMTP_FROM` | Địa chỉ người gửi đã được máy chủ SMTP cho phép. |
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

Khi cài mới, chạy lệnh sau hai lần để tạo hai khóa độc lập và điền vào `.env`. Nếu đã có cấu hình cũ, đổi tên `JWT_SECRET` thành `JWT_ACCESS_SECRET` và `JWT_EXPIRES_IN` thành `JWT_ACCESS_EXPIRES_IN`, sau đó tạo khóa riêng cho `JWT_REFRESH_SECRET`. Khởi động lại backend sau khi đổi cấu hình. Giữ khóa và mật khẩu ngoài Git.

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
| `POST /api/auth/register` | Đăng ký tài khoản thực tập sinh. |
| `POST /api/auth/forgot-password` | Yêu cầu gửi liên kết đặt lại mật khẩu qua email. |
| `POST /api/auth/reset-password` | Đổi mật khẩu bằng token trong email và thu hồi các phiên cũ. |
| `POST /api/auth/login` | Đăng nhập bằng `email`, `password` và tùy chọn `rememberMe`. |
| `POST /api/auth/refresh-token` | Cấp Access Token mới, trả về tài khoản hiện tại và thay cookie Refresh Token. |
| `POST /api/auth/logout` | Thu hồi phiên hiện tại và xóa cookie Refresh Token. |
| `GET /api/auth/me` | Trả về thông tin `user` hiện tại của tài khoản đã đăng nhập. |
| `GET /api/profile/me` | Trả thông tin hồ sơ hiện tại, CCCD đã che; yêu cầu đăng nhập. |
| `GET /api/departments` | Cả bốn vai trò đã đăng nhập được xem danh sách phòng ban. |
| `POST /api/departments`, `PATCH /api/departments/:id`, `DELETE /api/departments/:id` | `QUAN_TRI` và `HR` được thêm, sửa, xóa phòng ban. |
| `POST /api/accounts` | Chỉ `QUAN_TRI` được tạo tài khoản `HR`, `MENTOR` hoặc `THUC_TAP_SINH`. |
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
| 201 | `{"message":"Đăng ký thành công."}` Người dùng có thể đăng nhập ngay. |
| 400 | Dữ liệu không hợp lệ hoặc gửi thêm trường ngoài danh sách, kể cả `role` và `roleId`. |
| 409 | Email hoặc số căn cước đã được sử dụng. |
| 429 | Trong 60 giây, mỗi tiến trình cho phép tối đa 5 yêu cầu hợp lệ về định dạng cho mỗi email và 30 cho mỗi IP. Bộ đếm đăng ký tách riêng với đăng nhập. `Retry-After` cho biết số giây cần chờ. |
| 503 | Thiếu vai trò `THUC_TAP_SINH` trong bảng `vai_tro`. Kiểm tra migration `SeedDefaultRoles`. |

Backend tự gán vai trò `THUC_TAP_SINH` và chỉ ghi vào `tai_khoan`. Bảng `thuc_tap_sinh` cần mã sinh viên, trường và ngành nên chưa tạo bản ghi ở bước đăng ký.

### Admin tạo tài khoản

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

`address`, `bio` và ảnh đại diện đang có trong dữ liệu mock của giao diện nhưng chưa có cột trong schema nên API không trả các trường đó; frontend cũng cần được nối riêng với API này.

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
        "status": "DANG_MO",
        "startDate": "2026-01-01",
        "endDate": "2026-03-31"
      },
      "mentor": { "id": 5, "employeeCode": "NV005", "fullName": "Trần Thị Mentor" }
    }
  ]
}
```

### Khôi phục mật khẩu

Điền các biến `SMTP_*` trong `.env` ở thư mục gốc và khởi động lại backend. Liên kết trong thư dùng `FRONTEND_ORIGIN`, mặc định là `http://localhost:5173`. Khi triển khai, đặt biến này thành địa chỉ HTTPS của frontend.

1. Trang [Quên mật khẩu](http://localhost:5173/forgot-password) gửi `{"email":"intern@example.test"}` đến `POST /api/auth/forgot-password`. Với email đúng định dạng, API trả cùng thông báo HTTP 200 cho tài khoản đang hoạt động, bị khóa hoặc không tồn tại. Backend xử lý gửi thư sau khi tiếp nhận yêu cầu.
2. Mở liên kết `/reset-password#token=...` trong email mới nhất. Liên kết có hiệu lực 15 phút và chỉ dùng được một lần. Yêu cầu mới thay thế liên kết chưa dùng trước đó.
3. Nhập và xác nhận mật khẩu mới. Frontend gửi `{"token":"<token trong email>","newPassword":"mat-khau-moi-minh-hoa"}` đến `POST /api/auth/reset-password`. Mật khẩu mới phải khác mật khẩu hiện tại và đáp ứng các quy tắc mật khẩu khi đăng ký.
4. Khi thành công, API trả HTTP 200. Backend cập nhật mật khẩu, đánh dấu token đã dùng và thu hồi mọi phiên của tài khoản trong cùng transaction. Người dùng đăng nhập lại bằng mật khẩu mới.

| HTTP | Trường hợp |
|---|---|
| 400 | Dữ liệu sai, mật khẩu trùng mật khẩu hiện tại hoặc liên kết không còn hiệu lực. |
| 429 | Tối đa 3 yêu cầu gửi thư cho mỗi email trong 15 phút. Mỗi API giới hạn riêng 30 yêu cầu mỗi IP trong 60 giây. Bộ đếm nằm trong từng tiến trình như đăng nhập. Header `Retry-After` cho biết số giây cần chờ. |
| 503 | Cấu hình SMTP hoặc `FRONTEND_ORIGIN` chưa hợp lệ. Khi `NODE_ENV=production`, frontend phải dùng HTTPS. |

Nếu máy chủ SMTP từ chối gửi sau khi API đã phản hồi, backend xóa token tương ứng và ghi lỗi chung vào log.

### Đăng nhập

`POST /api/auth/login` nhận JSON gồm `email` và `password`. Tài khoản cũ có thể đăng nhập với mật khẩu từ 6 ký tự đến 72 byte UTF-8, có ít nhất một ký tự khác khoảng trắng. API phân biệt dấu trong email và bỏ qua khác biệt chữ hoa, chữ thường.

Frontend chỉ giữ Access Token trong bộ nhớ của tab. Cookie `ims_session` lưu mã phiên và tùy chọn ghi nhớ để nhận diện phiên khi tải lại trang. Cookie này dùng `SameSite=Lax`, bật `Secure` trên HTTPS và ở bản build production. Khi nâng cấp, ứng dụng xóa cookie chứa Access Token cũ. Mã phiên riêng lẻ không thể dùng để đăng nhập.

- Backend chỉ gửi Refresh Token qua cookie `refreshToken` với `HttpOnly`, `SameSite=Lax`, `Path=/api/auth` và `Secure` khi chạy production. Với `rememberMe: true`, mỗi lần đặt cookie có hạn tối đa 7 ngày và không vượt quá hạn phiên. Nếu bỏ qua hoặc gửi `false`, cookie chỉ dùng cho phiên trình duyệt.
- Cả ba API đăng nhập, refresh và đăng xuất yêu cầu header `Origin` khớp với `FRONTEND_ORIGIN` hoặc một trong hai origin mặc định khi để trống cấu hình. Trình duyệt tự gửi header này. Khi thử bằng Postman, đặt `Origin: http://localhost:5173` nếu dùng cấu hình mặc định và bật lưu cookie để nhận token mới sau mỗi lần refresh.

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
| 429 | Vượt giới hạn đăng nhập. Header `Retry-After` và trường `message` cho biết số giây cần chờ. |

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

Các module frontend gọi API được bảo vệ qua [apiClient](frontend/src/lib/api-client.ts). Chỉ khi nhận HTTP 410 với `code: ACCESS_TOKEN_EXPIRED`, Axios mới tự refresh và gửi lại từng yêu cầu tối đa một lần. Các yêu cầu trong cùng tab dùng chung một lần refresh. Trên trình duyệt hỗ trợ Web Locks, các tab lần lượt refresh để tránh gửi trùng cookie. Khi tải lại trang và còn cookie `ims_session`, frontend dùng cookie HttpOnly để làm mới phiên. Nếu máy chủ từ chối phiên cũ, các trang công khai vẫn mở được, kể cả liên kết đặt lại mật khẩu. Khi gặp lỗi mạng hoặc máy chủ, chọn **Thử lại** để khôi phục phiên. Khi refresh bị từ chối với mã 401 hoặc 403, người dùng cần đăng nhập lại.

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
- [InternshipProgramsController](backend/src/features/internship-programs/internship-programs.controller.ts) chỉ cho phép tài khoản `HR` tạo chương trình thực tập. API trả 401 khi thiếu xác thực và 403 khi sai vai trò.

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

[Bộ kiểm thử Auth](backend/integration/auth.mjs) tự khởi động NestJS, chạy migration trên `intern_management_auth_test` và gọi API qua Axios của frontend. Mỗi ca chỉ dọn dữ liệu của tài khoản vừa tạo. Test nhận liên kết đặt lại mật khẩu trước bước gửi SMTP nên không cần máy chủ thư.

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

Migration [CreatePasswordResets](backend/src/database/migrations/1798618000000-CreatePasswordResets.ts) tạo bảng `dat_lai_mat_khau` để lưu ID tài khoản, hash SHA-256 của token, thời điểm tạo, hết hạn và sử dụng. Với schema nhập bằng SQL, chỉ chạy câu `CREATE TABLE` trong hàm `up` nếu chưa có bảng này. Khi đây là migration mới nhất, `npm run migration:revert -w backend` xóa bảng và làm mất hiệu lực các liên kết đang chờ.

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
      accounts/           Entity, AccountsService và API admin tạo tài khoản
      auth/               Đăng ký, đăng nhập, phiên, JWT, Guard và Decorator dùng chung
      departments/        Quản lý phòng ban và ví dụ phân quyền theo vai trò
      profile/            Đọc hồ sơ tài khoản hiện tại và các quan hệ theo vai trò
    shared/               Hàm băm và kiểm tra mật khẩu bằng bcrypt
  test/                   Kiểm thử backend
frontend/
  src/         Giao diện React và API client
.env.example   Mẫu cấu hình backend
package.json   Khai báo workspaces và lệnh dùng chung
```

Xem thêm hướng dẫn phát triển giao diện tại [frontend/SETUP.md](frontend/SETUP.md).
