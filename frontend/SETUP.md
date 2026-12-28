# SETUP.md — Hướng dẫn Cài đặt & Phát triển cho Dev

Tài liệu hướng dẫn thành viên mới cài đặt môi trường và làm việc với template Frontend (`frontend/`) của **Intern Management System**.

---

## 1. Yêu cầu môi trường

| Công cụ | Phiên bản tối thiểu / khuyến nghị |
|---|---|
| **Node.js** | Khuyến nghị 22.18+ trong nhánh 22 hoặc 24 LTS |
| **npm** | `>= 10.x` (đi kèm Node.js) |
| **Git** | `>= 2.x` |

---

## 2. Cài đặt lần đầu

1. **Clone repo và chuyển nhánh làm việc:**
   ```bash
   git clone <repo-url>
   cd Internship-management-system
   git checkout develop
   ```

2. **Cài đặt dependencies từ thư mục gốc (npm workspaces):**
   ```bash
   npm install
   ```
   > Repo dùng npm workspaces (`"workspaces": ["backend", "frontend"]`), nên chạy `npm install` ở thư mục gốc sẽ tự cài đặt gói cho `frontend/` vào `node_modules/` gốc.

3. **Biến môi trường (khi kết nối Backend):**
   - API client mặc định gọi NestJS tại `http://localhost:3000/api`. Nếu API chạy ở địa chỉ khác, đặt `VITE_API_URL` trong `frontend/.env.local`. Xem hướng dẫn chạy backend trong [README](../README.md).

---

## 3. Các lệnh thường dùng

Chạy từ **thư mục gốc**:

| Mục đích | Lệnh |
|---|---|
| Chạy dev server Frontend | `npm run dev:frontend` |
| Build production Frontend (`tsc -b && vite build`) | `npm run build -w frontend` |

Hoặc chạy cho riêng workspace `frontend`:

```bash
npm --workspace frontend run lint          # Kiểm tra ESLint
npm --workspace frontend run format:check  # Kiểm tra Prettier
npm --workspace frontend run format        # Format code tự động
```

---

## 4. Quy tắc trước khi code User Story

1. Đọc [DESIGN.md](./DESIGN.md) để nắm quy chuẩn màu sắc (`oklch`), typography, spacing và trạng thái UI.
2. Đọc [PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md) để đặt file đúng vị trí (`features/`, `routes/`, `components/ui/`, `lib/`).
3. Kiểm tra sạch lỗi trước khi commit:
   ```bash
   npm --workspace frontend run lint
   npm run build -w frontend
   ```
