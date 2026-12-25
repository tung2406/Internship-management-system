---
name: Intern Management System — Frontend Design System
description: Admin Dashboard UI built with Shadcn (New York), Tailwind CSS v4, Radix UI, and Vite — Operate-mode design system.
colors:
  background: "oklch(1 0 0)"
  foreground: "oklch(0.129 0.042 264.695)"
  card: "oklch(1 0 0)"
  card-foreground: "oklch(0.129 0.042 264.695)"
  popover: "oklch(1 0 0)"
  popover-foreground: "oklch(0.129 0.042 264.695)"
  primary: "oklch(0.208 0.042 265.755)"
  primary-foreground: "oklch(0.984 0.003 247.858)"
  secondary: "oklch(0.968 0.007 247.896)"
  secondary-foreground: "oklch(0.208 0.042 265.755)"
  muted: "oklch(0.968 0.007 247.896)"
  muted-foreground: "oklch(0.554 0.046 257.417)"
  accent: "oklch(0.968 0.007 247.896)"
  accent-foreground: "oklch(0.208 0.042 265.755)"
  destructive: "oklch(0.577 0.245 27.325)"
  border: "oklch(0.929 0.013 255.508)"
  input: "oklch(0.929 0.013 255.508)"
  ring: "oklch(0.704 0.04 256.788)"
  chart-1: "oklch(0.646 0.222 41.116)"
  chart-2: "oklch(0.6 0.118 184.704)"
  chart-3: "oklch(0.398 0.07 227.392)"
  chart-4: "oklch(0.828 0.189 84.429)"
  chart-5: "oklch(0.769 0.188 70.08)"
typography:
  display:
    fontFamily: "Inter, sans-serif"
    fontSize: "7rem"
    fontWeight: 700
    lineHeight: 1.25
  headline:
    fontFamily: "Inter, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.33
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Inter, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1
  body:
    fontFamily: "Inter, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Inter, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1
rounded:
  sm: "6px"
  md: "8px"
  lg: "10px"
  xl: "14px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
---

# DESIGN.md — Intern Management System (Frontend Design System)

> **Phạm vi:** Tài liệu chuẩn duy nhất cho Frontend (`frontend/`) dùng Vite 8 + React 19 + Tailwind CSS v4 + Radix UI + Shadcn `new-york` style. Mọi thành viên và AI Agent phát triển màn hình/component mới bắt buộc tuân thủ các token và quy ước dưới đây.

---

## 1. Tổng quan phong cách thiết kế (Design Principles)

- **Chế độ bề mặt (Surface Mode):** **Operate** — Giao diện quản trị tập trung vào hiệu suất thao tác, khả năng quét thông tin nhanh (scanability) và tính nhất quán.
- **Định hướng thị giác:** Tối giản, phẳng có cấu trúc (flat-by-default với viền `1px` sắc nét), bảng màu Slate trung tính độ tương phản cao, loại bỏ trang trí thừa.
- **Mật độ thông tin (Density):** Trung bình–cao cho bảng dữ liệu (`h-10` header, `p-2` cell) và biểu mẫu; thoáng đãng ở vùng chứa trang (`px-4 py-6`) và thẻ thống kê (`p-6` / `gap-6`).
- **Hỗ trợ đa chế độ:** Đầy đủ Light/Dark mode (`.dark`), chuyển đổi font (`inter`, `manrope`, `system`), và bố cục LTR/RTL bằng CSS logical properties (`ps-`, `pe-`, `ms-`, `me-`, `text-start`).

---

## 2. Hệ thống màu sắc (Color Palette)

Hệ thống dùng không gian màu **`oklch`** định nghĩa trong `frontend/src/styles/theme.css` và ánh xạ vào Tailwind v4 qua `@theme inline`.

### 2.1. Core Tokens (Light & Dark)

| Vai trò | CSS Variable | Tailwind Class | Light (`:root`) | Dark (`.dark`) | Mục đích sử dụng |
|---|---|---|---|---|---|
| **Background** | `--background` | `bg-background` | `oklch(1 0 0)` | `oklch(0.129 0.042 264.695)` | Nền chính trang, nền header |
| **Foreground** | `--foreground` | `text-foreground` | `oklch(0.129 0.042 264.695)` | `oklch(0.984 0.003 247.858)` | Chữ chính, tiêu đề, table head |
| **Card / Surface** | `--card` | `bg-card` | `oklch(1 0 0)` | `oklch(0.14 0.04 259.21)` | Nền Card, Alert |
| **Popover** | `--popover` | `bg-popover` | `oklch(1 0 0)` | `oklch(0.208 0.042 265.755)` | Dropdown, Select, Tooltip, Command |
| **Primary** | `--primary` | `bg-primary` / `text-primary` | `oklch(0.208 0.042 265.755)` | `oklch(0.929 0.013 255.508)` | CTA chính, trạng thái active/selected |
| **Primary FG** | `--primary-foreground` | `text-primary-foreground` | `oklch(0.984 0.003 247.858)` | `oklch(0.208 0.042 265.755)` | Chữ trên nền `--primary` |
| **Secondary** | `--secondary` | `bg-secondary` | `oklch(0.968 0.007 247.896)` | `oklch(0.279 0.041 260.031)` | Nút phụ, Badge phụ |
| **Muted** | `--muted` | `bg-muted` | `oklch(0.968 0.007 247.896)` | `oklch(0.279 0.041 260.031)` | Nền row selected, footer bảng, tabs list |
| **Muted FG** | `--muted-foreground` | `text-muted-foreground` | `oklch(0.554 0.046 257.417)` | `oklch(0.704 0.04 256.788)` | Mô tả phụ, placeholder, icon phụ |
| **Accent** | `--accent` | `bg-accent` | `oklch(0.968 0.007 247.896)` | `oklch(0.279 0.041 260.031)` | Nền hover của Ghost/Outline/Menu item, Skeleton |
| **Destructive** | `--destructive` | `bg-destructive` / `text-destructive` | `oklch(0.577 0.245 27.325)` | `oklch(0.704 0.191 22.216)` | Lỗi, xóa dữ liệu, trạng thái nguy hiểm |
| **Border** | `--border` | `border-border` | `oklch(0.929 0.013 255.508)` | `oklch(1 0 0 / 10%)` | Viền mặc định (`* { @apply border-border; }`) |
| **Input** | `--input` | `border-input` | `oklch(0.929 0.013 255.508)` | `oklch(1 0 0 / 15%)` | Viền Input, Select, Textarea |
| **Ring** | `--ring` | `ring-ring` | `oklch(0.704 0.04 256.788)` | `oklch(0.551 0.027 264.364)` | Focus ring (`focus-visible:ring-ring/50`) |
| **Sidebar** | `--sidebar` | `bg-sidebar` | `var(--background)` | `var(--background)` | Nền Sidebar & nền body khi dùng `inset` |

### 2.2. Màu trạng thái (Status Colors)

Mọi component mới dùng bảng chuẩn hóa dưới đây cho `Badge` và `Alert`:

| Trạng thái | Áp dụng cho Badge (Soft Tint + Border) | Áp dụng cho Alert |
|---|---|---|
| **Success / Active / Đã duyệt** | `bg-teal-100/30 text-teal-900 border-teal-200 dark:text-teal-200 dark:border-teal-800` | `border-teal-200 bg-teal-50/50 text-teal-900 dark:border-teal-800 dark:bg-teal-950/30 dark:text-teal-200` |
| **Info / Invited / Đang thực tập** | `bg-sky-200/40 text-sky-900 border-sky-300 dark:text-sky-100 dark:border-sky-800` | `border-sky-200 bg-sky-50/50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/30 dark:text-sky-100` |
| **Warning / Pending / Chờ duyệt** | `bg-amber-100/50 text-amber-900 border-amber-300 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-800` | `border-amber-200 bg-amber-50/50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200` |
| **Danger / Rejected / Từ chối** | `bg-destructive/10 text-destructive border-destructive/20 dark:bg-destructive/50 dark:text-primary` | `<Alert variant="destructive">` |
| **Neutral / Inactive** | `bg-neutral-300/40 text-foreground border-neutral-300 dark:bg-neutral-800 dark:border-neutral-700` | `<Alert variant="default">` |

---

## 3. Typography

- **Font Stacks:** `'Inter', sans-serif` (mặc định), `'Manrope', sans-serif`, hoặc `system-ui`.
- **Quy tắc Mobile:** Màn hình `<= 767px`, `input`, `select`, `textarea` tự động giữ `font-size: 16px !important` để tránh iOS zoom.

| Cấp độ | Tailwind Classes chuẩn | Size | Weight | Line-height | Nơi sử dụng |
|---|---|---|---|---|---|
| **Display** | `text-[7rem] font-bold leading-tight` | `112px` | `700` | `1.25` | Mã lỗi trang 404/500 |
| **H1 (Page Title)** | `text-2xl font-bold tracking-tight` | `24px` | `700` | `1.33` | Tiêu đề trang chính (mọi trang dùng `<h1>`) |
| **H3 (Dialog/Sub-section)** | `text-lg font-semibold leading-none` | `18px` | `600` | `1` | `DialogTitle`, tiêu đề block phụ |
| **H4 (Card Title)** | `text-sm font-medium` / `leading-none font-semibold` | `14px`–`16px` | `500`–`600` | `1`–`1.4` | `CardTitle`, `AlertTitle` |
| **Body** | `text-sm` / `text-base md:text-sm` (Input) | `14px` | `400` | `1.5` | Nội dung chính, Table cell |
| **Small / Muted** | `text-xs text-muted-foreground` | `12px` | `400` | `1.33` | Sub-metric KPI, Badge, hint |
| **Label** | `text-sm font-medium leading-none` | `14px` | `500` | `1` | `Label` form, `Button` |
| **Table Header** | `h-10 px-2 text-start align-middle font-medium whitespace-nowrap` | `14px` | `500` | `1.4` | `TableHead` (`<th>`) |

---

## 4. Khoảng cách, Kích thước & Hình khối

- **Thang cơ sở:** `4px` (`--spacing = 0.25rem`).
- **Border Radius (`--radius: 0.625rem` = `10px`):** `rounded-sm` (`6px` — Button/Input/Badge/Skeleton), `rounded-md` (`8px` — Dialog/Alert), `rounded-lg` (`10px`), `rounded-xl` (`14px` — Card).
- **Control Height:** `h-9` (`36px`) cho form `Button`/`Input`; `h-8` (`32px`) cho table toolbar search & `Button size="sm"`.
- **Header & Main:** `Header` cao `h-16` (`64px`), `Main` dùng `px-4 py-6` với `max-w-7xl` (trừ khi `fluid`).
- **States bắt buộc:** `focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]`, `aria-invalid:border-destructive`, `disabled:opacity-50`.

---

## 5. Bố cục & Quy tắc Triển khai (Do & Don't)

- **App Shell chuẩn:** Mọi trang sau đăng nhập bọc trong `<AuthenticatedLayout>` → `<Header fixed>` + `<Main>`.
- **Tách lớp:** Route đặt trong `frontend/src/routes/` (chỉ khai báo route & search params); logic nghiệp vụ đặt trong `frontend/src/features/<domain>/`.
- **Trạng thái UX:** Đủ **Loading (`<Skeleton />`)**, **Empty** (thông báo + nút Reset/Tạo mới), **Error** (`aria-invalid` / `<Alert variant="destructive">` / `sonner`).
- **Không hardcode màu hex/rgb** cho nền/chữ/viền (trừ bảng Badge trạng thái mục 2.2) và **luôn dùng CSS logical properties** (`ms-`, `me-`, `ps-`, `pe-`, `text-start`).
