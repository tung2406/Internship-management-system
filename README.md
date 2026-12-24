# Intern Management System

Khung dự án quản lý thực tập sinh — Node.js, React và MySQL.

## 1. Yêu cầu môi trường

| Công cụ | Phiên bản đề xuất |
|---|---|
| Node.js | 20.19+ (hoặc 22 LTS) |
| npm | 10+ |
| MySQL Community Server | 8.4 LTS |
| Git | 2.x |
| Backend | Express 5, mysql2 3 |
| Frontend | React 19, Vite 6 |

Tải công cụ từ https://nodejs.org/, https://dev.mysql.com/downloads/mysql/ và https://git-scm.com/.

## 2. Cài đặt

Mở terminal ở thư mục gốc và chạy:

```bash
npm install
```


Điền thông tin vào `.env` trên máy của bạn:

- PORT: 3000
- DB_HOST: 127.0.0.1
- DB_PORT: 3306
- DB_NAME: intern_management
- DB_USER: tài khoản MySQL của bạn
- DB_PASSWORD: mật khẩu MySQL của bạn

Không commit file .env hoặc chia sẻ mật khẩu. Frontend không cần thông tin đăng nhập MySQL.

## 3. Chạy dự án

Terminal 1 (thư mục gốc):

```bash
npm run dev:backend
```

Terminal 2 (thư mục gốc):

```bash
npm run dev:frontend
```

- Frontend: http://127.0.0.1:5173
- Backend: http://127.0.0.1:3000/api/health
- Kiểm tra MySQL: http://127.0.0.1:3000/api/health/db

## 4. Kiểm thử và build

```bash
npm test
npm run build
```


## 5. Cấu trúc thư mục

