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
| `DB_HOST` | `127.0.0.1` |
| `DB_PORT` | `3306` |
| `DB_NAME` | `intern_management` |
| `DB_USER` | Mặc định là `root`. Có thể dùng tài khoản MySQL có quyền truy cập cơ sở dữ liệu. |
| `DB_PASSWORD` | Mật khẩu của tài khoản MySQL |
| `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` | Mặc định `false`. Với MySQL local tại `127.0.0.1`, có thể đặt `true` khi driver báo `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED`. |
| `JWT_SECRET` | Bắt buộc. Khóa bí mật ngẫu nhiên dài ít nhất 32 ký tự. |
| `JWT_EXPIRES_IN` | Thời hạn của access token tính bằng giây, mặc định `3600`. |
| `ADMIN_EMAIL` | Email dùng để tạo quản trị viên đầu tiên. Để trống cả hai biến `ADMIN_*` để bỏ qua bước này. |
| `ADMIN_PASSWORD` | Mật khẩu ban đầu của quản trị viên, tối thiểu 6 ký tự và tối đa 72 byte. |

Tạo khóa một lần bằng lệnh sau và điền kết quả vào `JWT_SECRET` trong `.env`. Giữ khóa và mật khẩu ngoài Git.

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Khởi động MySQL và tạo cơ sở dữ liệu trước khi chạy backend. TypeORM kết nối khi NestJS khởi động. Tạo cơ sở dữ liệu bằng tài khoản có quyền tạo database.

```sql
CREATE DATABASE IF NOT EXISTS intern_management CHARACTER SET utf8mb4;
```

Với database mới, chạy `npm run migration:run -w backend` theo mục 5 trước khi khởi động backend. Nếu đã nhập schema bằng SQL, kiểm tra hai bảng `tai_khoan`, `vai_tro` và vai trò `QUAN_TRI` trước khi cấu hình admin.

Khi có đủ `ADMIN_EMAIL` và `ADMIN_PASSWORD`, backend chỉ tạo tài khoản nếu chưa có quản trị viên. Backend giữ nguyên mật khẩu của admin hiện có. Nếu email đã thuộc về tài khoản khác và chưa có admin, backend báo lỗi khi khởi động để tránh cấp nhầm quyền. Có thể xóa hai giá trị này khỏi `.env` sau lần tạo thành công.

Nếu thay đổi cổng hoặc địa chỉ backend, tạo `frontend/.env.local` và đặt `VITE_API_URL` thành URL API tương ứng, bao gồm tiền tố `/api`.

```dotenv
VITE_API_URL=http://localhost:3000/api
```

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
| `POST /api/auth/login` | Nhận JSON gồm `email` và `password`. HTTP 200 trả về `accessToken` và `user`. |
| [`GET /api/health`](http://localhost:3000/api/health) | HTTP 200 nếu API đang chạy |
| [`GET /api/health/db`](http://localhost:3000/api/health/db) | HTTP 200 nếu kết nối MySQL thành công, HTTP 503 nếu không kết nối được |

### Đăng nhập

`POST /api/auth/login` nhận JSON gồm `email` (tối đa 150 ký tự sau khi bỏ khoảng trắng ở hai đầu) và `password` (ít nhất 6 ký tự, tối đa 72 byte UTF-8). API phân biệt dấu trong email và bỏ qua khác biệt chữ hoa, chữ thường. Frontend tự xử lý tùy chọn ghi nhớ đăng nhập.

Ví dụ phản hồi HTTP 200 với tài khoản người hướng dẫn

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

`user.accountNo` là ID tài khoản dạng chuỗi, `user.email` là email đã lưu, `user.role` chứa mã vai trò trong `vai_tro` và `user.exp` là thời điểm JWT hết hạn (Unix giây). JWT chứa `sub` trùng với `accountNo`, `role`, `iat` và `exp`.

| HTTP | Trường hợp |
|---|---|
| 400 | Dữ liệu sai định dạng, thiếu hoặc thừa trường. |
| 401 | Email hoặc mật khẩu không chính xác. |
| 403 | Mật khẩu đúng nhưng tài khoản bị khóa hoặc chưa được cấp vai trò. |
| 429 | Vượt giới hạn đăng nhập. Header `Retry-After` và trường `message` cho biết số giây cần chờ. |

API đếm các yêu cầu vượt qua kiểm tra DTO trong từng khoảng 60 giây tính từ lần thử đầu tiên. Mỗi email được thử tối đa 5 lần. Đăng nhập thành công đặt lại bộ đếm của email. Mỗi IP được gửi tối đa 30 yêu cầu trong 60 giây, kể cả khi đăng nhập thành công.

Bộ đếm nằm trong bộ nhớ từng tiến trình backend và được xóa khi khởi động lại. Khi chạy nhiều tiến trình, cần dùng kho lưu trữ chung nếu muốn áp dụng cùng một giới hạn trên toàn hệ thống.

## 4. Kiểm thử và build

```bash
npm test
npm run build
npm run start:backend
```

`npm test` kiểm thử trạng thái hệ thống, đăng nhập và khởi tạo admin với dữ liệu mô phỏng. `npm run build` tạo bản build của cả hai workspace. `npm run start:backend` chạy bản build NestJS và cần kết nối MySQL.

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
      accounts/           Entity tài khoản, vai trò và AccountsService dùng chung
      auth/               Đăng nhập và cấu hình JWT
    shared/               Hàm băm và kiểm tra mật khẩu bằng bcrypt
  test/                   Kiểm thử backend
frontend/
  src/         Giao diện React và API client
.env.example   Mẫu cấu hình backend
package.json   Khai báo workspaces và lệnh dùng chung
```

Xem thêm hướng dẫn phát triển giao diện tại [frontend/SETUP.md](frontend/SETUP.md).
