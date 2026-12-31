# PROJECT_STRUCTURE.md — Quy tắc Tổ chức Thư mục & File Frontend

Tài liệu quy định cấu trúc thư mục, phân tách trách nhiệm và quy ước đặt tên cho workspace `frontend/` của **Intern Management System**. Mọi thành viên tuân thủ cấu trúc này khi triển khai các User Story.

---

## 1. Tech Stack Chuẩn

- **Build & Core:** Vite 8 + React 19 + TypeScript (`strict`)
- **Routing:** `@tanstack/react-router` (File-based routing trong `src/routes/`)
- **Data Fetching & State:** `@tanstack/react-query` (server state), `zustand` (global client/auth state), React Context (UI state)
- **Styling & UI:** Tailwind CSS v4 (`@tailwindcss/vite`) + Shadcn UI (`new-york`) + Radix UI + Lucide Icons
- **Table & Form:** `@tanstack/react-table` + `react-hook-form` + `zod` + `@hookform/resolvers`
- **Quality:** ESLint + Prettier (`@trivago/prettier-plugin-sort-imports`, `prettier-plugin-tailwindcss`)

---

## 2. Cây Thư mục Quy ước (`frontend/`)

```text
frontend/
├── index.html                  # HTML entry point của Vite
├── package.json                # Dependencies & scripts (dev, build, lint, format)
├── components.json             # Cấu hình Shadcn UI CLI
├── eslint.config.js            # Quy tắc ESLint
├── .prettierrc                 # Quy tắc Prettier & sắp xếp import
├── .prettierignore             # Danh sách bỏ qua khi format
├── tsconfig.json               # TypeScript root config
├── tsconfig.app.json           # TypeScript config cho source app (src/)
├── tsconfig.node.json          # TypeScript config cho Vite/Node tooling
├── vite.config.ts              # Vite + Tailwind v4 + TanStack Router plugin + alias @/
└── src/
    ├── assets/
    │   └── custom/             # Custom SVG icon/logo dạng React component (.tsx)
    ├── components/
    │   ├── ui/                 # Shadcn UI primitives (button, card, input, table, dialog...)
    │   ├── layout/             # App Shell dùng chung (Sidebar, Header, Main, AuthenticatedLayout, data/sidebar-data.ts)
    │   ├── data-table/         # Hệ thống bảng tái sử dụng (Toolbar, Pagination, FacetedFilter...)
    │   └── *.tsx               # Widget dùng chung toàn app (Search, CommandMenu, ThemeSwitch, PasswordInput...)
    ├── config/                 # Hằng số cấu hình tĩnh (fonts.ts...)
    ├── context/                # React Context Providers (theme, font, layout, search, direction)
    ├── features/               # Các module nghiệp vụ theo domain (tạo dần khi code từng chức năng)
    │   └── <feature-name>/     # Ví dụ: auth/, interns/, recruitment/, tasks/, attendance/
    ├── hooks/                  # Custom hooks dùng chung (use-mobile, use-dialog-state, use-table-url-state)
    ├── lib/                    # Tiện ích & hạ tầng dùng chung (api-client.ts, utils.ts, cookies.ts, handle-server-error.ts)
    ├── routes/                 # TanStack Router file-based routes
    │   ├── __root.tsx          # Root route bọc toàn bộ ứng dụng (<Outlet />)
    │   ├── index.tsx           # Trang chủ (/)
    │   ├── (auth)/             # Route group công khai (sign-in.tsx, và sau này thêm sign-up.tsx...)
    │   └── _authenticated/     # Route group cần đăng nhập, bọc App Shell (tạo khi có trang sau login)
    ├── stores/                 # Zustand stores (auth-store.ts...)
    ├── styles/                 # Design Tokens (theme.css) & base CSS (index.css)
    ├── App.tsx                 # Trang mẫu/khởi tạo ban đầu
    ├── main.tsx                # Entry point gắn RouterProvider
    ├── routeTree.gen.ts        # File route tree do TanStack Router tự sinh (không sửa tay)
    └── vite-env.d.ts           # Type definitions cho Vite client & import.meta.env
```

---

## 3. Nhiệm vụ Chi tiết Từng Thư mục (`frontend/src/`)

| Thư mục | Nhiệm vụ chính | Khi nào dùng / Ví dụ |
|---|---|---|
| `components/ui/` | Chứa các component nguyên thủy của Shadcn UI (`Button`, `Input`, `Card`, `Dialog`, `Table`, `Form`, `Badge`, `Skeleton`...). | Import trực tiếp để dựng giao diện; **không** viết logic nghiệp vụ hay gọi API trong đây. |
| `components/layout/` | Chứa khung App Shell (`AuthenticatedLayout`, `AppSidebar`, `Header`, `Main`, `NavGroup`, `NavUser`) và cấu hình menu (`data/sidebar-data.ts`). | Bọc toàn bộ các trang sau đăng nhập; sửa `sidebar-data.ts` khi thêm trang mới lên menu. |
| `components/data-table/` | Chứa bộ khung bảng dữ liệu tái sử dụng (`DataTableToolbar`, `DataTablePagination`, `DataTableFacetedFilter`, `DataTableColumnHeader`, `DataTableViewOptions`). | Mọi màn hình danh sách (Thực tập sinh, Hồ sơ, Nhiệm vụ, Chấm công...) đều tái sử dụng bộ này. |
| `components/` *(root)* | Chứa các widget dùng chung toàn ứng dụng (`Search`, `CommandMenu`, `ThemeSwitch`, `ProfileDropdown`, `ConfirmDialog`, `PasswordInput`, `DatePicker`). | Dùng lại ở nhiều feature khác nhau nhưng không phải Shadcn primitive. |
| `features/<domain>/` | Đóng gói toàn bộ giao diện, schema validation, hook/API riêng của từng nghiệp vụ (ví dụ `auth/`, `interns/`, `tasks/`). | Mỗi User Story / module lớn tạo một thư mục riêng trong `features/`. |
| `routes/` | Khai báo đường dẫn (TanStack Router file-based routing), kiểm tra auth (`beforeLoad`), validate search params và gắn component từ `features/`. | Tạo file route mới khi mở thêm URL (ví dụ `(auth)/sign-in.tsx`, `_authenticated/interns.tsx`). |
| `stores/` | Lưu trạng thái toàn cục bằng Zustand (ví dụ `auth-store.ts` lưu `user`, `accessToken` vào cookie/memory). | Dùng cho state cần truy cập cả ngoài React component (như interceptor Axios, `queryCache`). |
| `context/` | Chứa các React Context Provider cấp ứng dụng (`ThemeProvider`, `FontProvider`, `LayoutProvider`, `SearchProvider`, `DirectionProvider`). | Bọc ở root hoặc layout để quản lý giao diện (Dark/Light, font, đóng/mở sidebar). |
| `hooks/` | Chứa custom React hooks dùng chung nhiều nơi (`useIsMobile`, `useDialogState`, `useTableUrlState`). | Tách logic UI tái sử dụng (mở/đóng modal, đồng bộ filter bảng lên URL). |
| `lib/` | Chứa các hàm tiện ích thuần không phụ thuộc UI (`utils.ts` với `cn()`, `cookies.ts`, `handle-server-error.ts`, cấu hình `axios` client). | Gọi helper xử lý chuỗi, cookie, format lỗi API hoặc khởi tạo HTTP client. |
| `config/` | Lưu hằng số cấu hình tĩnh dùng chung (`fonts.ts`, hằng số phân trang/môi trường). | Tránh hardcode lặp lại ở nhiều file. |
| `assets/` | Lưu SVG icon/logo dạng React component (`.tsx`) hoặc tài nguyên nội bộ (`custom/`). | Dùng cho icon thương hiệu hoặc hình minh họa có thể đổi màu theo CSS. |
| `styles/` | Định nghĩa Design Tokens `oklch` (`theme.css`) và base Tailwind CSS v4 (`index.css`). | Chỉ sửa khi cập nhật hệ thống token trong `DESIGN.md`. |

---

## 4. Nguyên tắc Phân tách Trách nhiệm

1. **Tách biệt Routing (`src/routes/`) và Nghiệp vụ (`src/features/`):**
   - `src/routes/` chỉ khai báo route, validate search params (`zod`), kiểm tra auth và render component từ `src/features/`.
   - Không viết logic gọi API, form, hay bảng dữ liệu phức tạp trực tiếp trong `src/routes/`.

2. **Đóng gói theo Feature (`src/features/<domain>/`):**
   Khi làm một User Story/module mới, tổ chức theo cấu trúc chuẩn:
   ```text
   src/features/<domain>/
   ├── index.tsx                      # Entry component của trang
   ├── components/
   │   ├── <domain>-table.tsx         # Bảng dữ liệu dùng @tanstack/react-table
   │   ├── <domain>-columns.tsx       # Định nghĩa cột ColumnDef<T>[]
   │   ├── <domain>-dialogs.tsx       # Create / Edit / Delete dialogs
   │   └── <domain>-provider.tsx      # Context nội bộ (nếu cần chia sẻ state giữa table & dialogs)
   └── data/
       ├── schema.ts                  # Zod schema & TypeScript types
       └── data.ts                    # Constants, status badges, filter options
   ```

3. **Giữ sạch `src/components/ui/`:**
   - Chỉ chứa Shadcn UI primitives cài qua CLI (`npx shadcn@latest add ...`).
   - Không sửa hoặc nhét logic nghiệp vụ vào `src/components/ui/`.

4. **Quy ước đặt tên:**
   - Tên file & thư mục: `kebab-case` (ví dụ: `intern-table.tsx`, `use-dialog-state.tsx`).
   - Tên component: `PascalCase`.
   - Import nội bộ luôn dùng alias `@/` (ví dụ: `@/components/ui/button`, `@/lib/utils`).

---

## 5. Mẫu Luồng Chức năng Đăng nhập (End-to-End Flow)

Khi triển khai tính năng **Đăng nhập**, dev mới tổ chức code đi qua các thư mục theo đúng 5 bước sau:

```text
[1] src/routes/(auth)/sign-in.tsx          (Khai báo URL /sign-in, validate ?redirect=)
        │
        ▼ render
[2] src/features/auth/sign-in/index.tsx    (Giao diện Card + Form đăng nhập)
        │  sử dụng:
        │  • components/ui/form.tsx, input.tsx, button.tsx, card.tsx
        │  • components/password-input.tsx
        │  • features/auth/sign-in/data/schema.ts (Zod schema email/password)
        │
        ▼ submit form (react-hook-form + useMutation)
[3] src/lib/api-client.ts                  (Gọi POST /api/auth/login qua Axios)
        │  nếu lỗi → src/lib/handle-server-error.ts (hiển thị toast.error)
        │  nếu otpRequired → /verify-otp cho THUC_TAP_SINH
        │  POST /api/auth/otp/verify xác thực mã trước khi tạo phiên
        │
        ▼ thành công (nhận accessToken + user)
[4] src/stores/auth-store.ts               (Gọi auth.setAccessToken() & auth.setUser(), lưu cookie)
        │
        ▼ navigate({ to: redirect || '/' })
[5] src/routes/_authenticated/route.tsx    (Kiểm tra token trong beforeLoad → bọc <AuthenticatedLayout />)
```

### Tóm tắt trách nhiệm từng file trong luồng trên:

1. **`src/features/auth/sign-in/data/schema.ts`:** Định nghĩa `signInSchema` bằng `zod` (email hợp lệ, mật khẩu tối thiểu N ký tự) và `type SignInFormValues`.
2. **`src/features/auth/sign-in/components/user-auth-form.tsx`:** Dùng `useForm` + `zodResolver(signInSchema)`, tái sử dụng `Form`, `Input`, `PasswordInput`, `Button` từ `@/components/*`. Khi submit gọi `useMutation`:
   - Nếu API trả `otpRequired`, dùng `otpPage` chuyển sang trang xác thực. Chỉ cập nhật `useAuthStore` và chuyển hướng sau khi nhận đủ `accessToken` và `user`. Xem [API Contract OTP](../README.md#api-contract-otp).
   - Thất bại: `onError` gọi `handleServerError(error)` từ `@/lib/handle-server-error`.
3. **`src/routes/(auth)/sign-in.tsx`:** Khai báo `createFileRoute('/(auth)/sign-in')`, kiểm tra nếu đã có token thì redirect về `/`, còn chưa thì render `<SignIn />` từ `@/features/auth/sign-in`.
4. **`src/routes/_authenticated/route.tsx`:** Trong `beforeLoad`, đọc `useAuthStore.getState().auth.accessToken`; nếu rỗng thì `throw redirect({ to: '/sign-in', search: { redirect: location.href } })`, nếu hợp lệ thì render `<AuthenticatedLayout />`.
5. **Đăng xuất:** `ProfileDropdown` / `NavUser` mở `SignOutDialog` (`@/components/sign-out-dialog.tsx`), xác nhận xong gọi `auth.reset()` (xóa token + cookie) và điều hướng về `/sign-in`.
