import { NEW_PASSWORD_MIN } from './validation'

const encoder = new TextEncoder()

// Frontend siết chặt hơn backend: mọi mật khẩu pass được ở đây chắc chắn pass API.
export const PASSWORD_REQUIREMENTS = [
  {
    label: `Ít nhất ${NEW_PASSWORD_MIN} ký tự`,
    test: (p: string) => Array.from(p).length >= NEW_PASSWORD_MIN,
  },
  { label: 'Có ít nhất 1 chữ hoa (A–Z)', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Có ít nhất 1 chữ thường (a–z)', test: (p: string) => /[a-z]/.test(p) },
  { label: 'Có ít nhất 1 chữ số (0–9)', test: (p: string) => /[0-9]/.test(p) },
  {
    label: 'Có ít nhất 1 ký tự đặc biệt (!@#$...)',
    test: (p: string) => /[^A-Za-z0-9]/.test(p),
  },
  {
    label: 'Tối đa 72 byte (UTF-8)',
    test: (p: string) => encoder.encode(p).length <= 72,
  },
]
