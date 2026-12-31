import { z } from 'zod'

export {
  authFields,
  NEW_PASSWORD_MIN,
  todayInVietnam,
} from '../../../../backend/src/shared/auth-validation'

export const confirmPassword = z.string().min(1, 'Vui lòng xác nhận mật khẩu.')
