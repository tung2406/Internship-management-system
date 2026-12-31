import { NEW_PASSWORD_MIN } from './validation'

const encoder = new TextEncoder()

export const PASSWORD_REQUIREMENTS = [
  {
    label: `Ít nhất ${NEW_PASSWORD_MIN} ký tự`,
    test: (p: string) => Array.from(p).length >= NEW_PASSWORD_MIN,
  },
  {
    label: 'Có ít nhất một ký tự khác khoảng trắng',
    test: (p: string) => /\S/.test(p),
  },
  {
    label: 'Tối đa 72 byte (UTF-8)',
    test: (p: string) => encoder.encode(p).length <= 72,
  },
]
