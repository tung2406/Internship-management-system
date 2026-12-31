// This module is also bundled by the web app. Keep it independent of Nest and Node.
import isEmail from 'validator/lib/isEmail.js'
import { z } from 'zod'

export const NEW_PASSWORD_MIN = 15
const encoder = new TextEncoder()

function text(required: string) {
  return z.string(required)
    .min(1, required)
    .refine(value => !/\p{Surrogate}/u.test(value), 'Dữ liệu chứa ký tự không hợp lệ.')
}

function trimmed(required: string) {
  return z.string(required).trim().pipe(text(required))
}

function password(minimum: number) {
  return text('Vui lòng nhập mật khẩu.')
    .regex(/\S/, 'Mật khẩu không được chỉ chứa khoảng trắng.')
    .refine(value => Array.from(value).length >= minimum, `Mật khẩu phải có ít nhất ${minimum} ký tự.`)
    .refine(value => encoder.encode(value).length <= 72, 'Mật khẩu không được vượt quá 72 byte.')
}

const calendar = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
})

export function todayInVietnam() {
  return calendar.format(Date.now())
}

export const authFields = {
  email: trimmed('Vui lòng nhập email.')
    .pipe(z.string().regex(/^.{1,150}$/u, 'Email không được vượt quá 150 ký tự.'))
    .pipe(z.string().refine(value => isEmail(value), 'Email không đúng định dạng.')),
  // Accounts created before the new policy can still sign in.
  loginPassword: password(6),
  newPassword: password(NEW_PASSWORD_MIN),
  fullName: trimmed('Vui lòng nhập họ tên.')
    .pipe(z.string().regex(/^.{1,150}$/u, 'Họ tên phải có từ 1 đến 150 ký tự.')),
  phoneNumber: trimmed('Vui lòng nhập số điện thoại.')
    .pipe(z.string().regex(/^[0-9]{10,11}$/, 'Số điện thoại phải có 10-11 chữ số.')),
  dateOfBirth: z.string('Vui lòng nhập ngày sinh.')
    .min(1, 'Vui lòng nhập ngày sinh.')
    .pipe(z.iso.date('Ngày sinh không hợp lệ.'))
    .refine(value => value >= '1000-01-01', 'Năm sinh phải từ 1000 trở đi.')
    .refine(value => value <= todayInVietnam(), 'Ngày sinh không được sau hôm nay.'),
  gender: z.enum(['NAM', 'NU', 'KHAC'], 'Vui lòng chọn giới tính.'),
  identityNumber: trimmed('Vui lòng nhập số CCCD.')
    .pipe(z.string().regex(/^[0-9]{12}$/, 'Số căn cước phải có 12 chữ số.')),
  rememberMe: z.boolean('Lựa chọn ghi nhớ đăng nhập không hợp lệ.'),
  otpPurpose: z.enum(['register', 'login', 'forgot-password'], 'Mục đích OTP không hợp lệ.'),
  otpRequestId: z.uuidv4('Yêu cầu xác thực không hợp lệ.'),
  otpCode: z.string('Mã OTP phải gồm 6 chữ số.')
    .regex(/^[0-9]{6}$/, 'Mã OTP phải gồm 6 chữ số.'),
  resetToken: z.string('Liên kết đặt lại mật khẩu không hợp lệ.')
    .regex(/^[a-f0-9]{64}$/, 'Liên kết đặt lại mật khẩu không hợp lệ.'),
}
