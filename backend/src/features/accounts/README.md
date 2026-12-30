# Tính năng quản lý tài khoản

## Chức năng

Feature này tạo tài khoản và gán một vai trò đã có trong database.

```http
POST /api/admin/accounts
Content-Type: application/json
```

### Trường bắt buộc

| Trường | Điều kiện |
|---|---|
| `email` | Email hợp lệ, tối đa 150 ký tự |
| `mat_khau` | Từ 6 đến 100 ký tự |
| `ho_ten` | Chuỗi không rỗng, tối đa 150 ký tự |
| `id_vai_tro` | Số nguyên, phải là ID vai trò đã tồn tại |

### Trường tùy chọn

| Trường | Điều kiện |
|---|---|
| `so_dien_thoai` | Chuỗi, tối đa 15 ký tự |
| `ngay_sinh` | Chuỗi ngày hợp lệ, không được ở tương lai |
| `gioi_tinh` | Một trong `NAM`, `NU`, `KHAC` |
| `so_can_cuoc` | Chuỗi, tối đa 20 ký tự |

Request có trường không được khai báo cũng bị từ chối. Thành công trả HTTP `201`. Mật khẩu được
hash trước khi lưu và không được đưa vào response.

Ví dụ:

```json
{
  "email": "demo.hr@example.com",
  "mat_khau": "Demo1234!",
  "ho_ten": "Demo HR",
  "id_vai_tro": 2
}
```

ID vai trò phụ thuộc dữ liệu database hiện tại. Có thể xem bằng câu SQL:

```sql
SELECT id, ten_vai_tro FROM vai_tro ORDER BY id;
```

## Luồng xử lý và trách nhiệm từng file

1. `accounts.controller.ts` nhận request `POST /admin/accounts` và chuyển dữ liệu sang service.
   `main.ts` thêm tiền tố `/api` và chạy kiểm tra DTO trước controller.
2. `dto/create-account.dto.ts` khai báo các trường hợp lệ và điều kiện định dạng.
3. `accounts.service.ts` xử lý nghiệp vụ: ngày sinh tương lai, role không tồn tại, email/CCCD
   trùng, hash mật khẩu và định dạng response.
4. `accounts.repository.ts` thực hiện các thao tác TypeORM để tìm role/tài khoản và lưu tài khoản.
   Service không truy vấn database trực tiếp.
5. `entities/` ánh xạ entity TypeORM với hai bảng `tai_khoan` và `vai_tro`.
6. `accounts.module.ts` đăng ký controller, service, repository và entity. `app.module.ts` import
   module này vào ứng dụng.


## Lưu ý xác thực

Endpoint hiện đã được đăng ký nhưng chưa có JWT guard hoặc role guard thật. Vì vậy chỉ dùng trong
demo local có kiểm soát; bất kỳ ai gọi được tới API đều có thể thử tạo tài khoản và tự gửi
`id_vai_tro`. Không mở endpoint ra môi trường công khai trước khi tích hợp xác thực/phân quyền.

`id_vai_tro` trong request là vai trò muốn gán cho **tài khoản mới**. JWT guard sau này sẽ kiểm tra
riêng xem **người đang gọi API** có quyền tạo tài khoản hay không.

## Chạy test 

Chạy từ thư mục gốc repository:

```bash
npm test
```

Hoặc chỉ chạy test backend:

```bash
npm test -w backend
```

Các trường hợp được test:

- Đủ/thiếu trường bắt buộc; trường tùy chọn; email, mật khẩu, họ tên, điện thoại, ngày sinh, giới
  tính, CCCD và ID role sai định dạng/độ dài; field ngoài DTO.
- Ngày sinh tương lai; role không tồn tại; email trùng; CCCD trùng.
- Tạo tài khoản thành công; mặc định các trường tùy chọn; trạng thái hoạt động; role được gán; mật
  khẩu được hash và không xuất hiện trong response.
