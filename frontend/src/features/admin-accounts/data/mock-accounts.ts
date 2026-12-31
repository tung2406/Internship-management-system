export type AccountRole = 'admin' | 'hr' | 'mentor' | 'intern'
export type AccountStatus = 'active' | 'pending' | 'locked'

export interface AdminAccount {
  id: string
  fullName: string
  email: string
  cccd: string
  role: AccountRole
  status: AccountStatus
  createdAt: string
}

export function maskCccd(cccd: string): string {
  const digits = cccd.trim()
  if (digits.length < 7) return '***'
  return `${digits.slice(0, 4)}****${digits.slice(-4)}`
}

export const ROLE_LABELS: Record<AccountRole, string> = {
  admin: 'Admin',
  hr: 'HR',
  mentor: 'Mentor',
  intern: 'Intern',
}

export const ROLE_TEXT_CLASS: Record<AccountRole, string> = {
  admin: 'font-semibold text-destructive dark:text-red-400',
  hr: 'font-medium text-brand-strong',
  mentor: 'font-medium text-teal-700 dark:text-teal-400',
  intern: 'font-medium text-foreground',
}

export const STATUS_LABELS: Record<AccountStatus, string> = {
  active: 'Hoạt động',
  pending: 'Chờ kích hoạt',
  locked: 'Đã khóa',
}

export const STATUS_TEXT_CLASS: Record<AccountStatus, string> = {
  active: 'font-medium text-teal-700 dark:text-teal-400',
  pending: 'font-medium text-amber-700 dark:text-amber-400',
  locked: 'font-medium text-destructive dark:text-red-400',
}

export const INITIAL_ACCOUNTS: AdminAccount[] = [
  {
    id: 'acc-01',
    fullName: 'Nguyễn Minh Quân',
    email: 'quan.nguyen@edunera.vn',
    cccd: '001095012345',
    role: 'admin',
    status: 'active',
    createdAt: '01/09/2026',
  },
  {
    id: 'acc-02',
    fullName: 'Lê Thảo Vy',
    email: 'vy.le@edunera.vn',
    cccd: '079198023456',
    role: 'hr',
    status: 'active',
    createdAt: '12/09/2026',
  },
  {
    id: 'acc-03',
    fullName: 'Trần Quang Huy',
    email: 'huy.tran@edunera.vn',
    cccd: '001093034567',
    role: 'mentor',
    status: 'active',
    createdAt: '15/09/2026',
  },
  {
    id: 'acc-04',
    fullName: 'Phạm Hoàng Nam',
    email: 'nam.pham@edunera.vn',
    cccd: '048096045678',
    role: 'mentor',
    status: 'active',
    createdAt: '20/09/2026',
  },
  {
    id: 'acc-05',
    fullName: 'Đỗ Hải Yến',
    email: 'yen.do@edunera.vn',
    cccd: '001304056789',
    role: 'intern',
    status: 'active',
    createdAt: '01/12/2026',
  },
  {
    id: 'acc-06',
    fullName: 'Vũ Đức Trọng',
    email: 'trong.vu@edunera.vn',
    cccd: '034204067890',
    role: 'intern',
    status: 'pending',
    createdAt: '28/12/2026',
  },
  {
    id: 'acc-07',
    fullName: 'Bùi Lan Anh',
    email: 'anh.bui@edunera.vn',
    cccd: '079199078901',
    role: 'hr',
    status: 'active',
    createdAt: '05/10/2026',
  },
  {
    id: 'acc-08',
    fullName: 'Hoàng Gia Bảo',
    email: 'bao.hoang@edunera.vn',
    cccd: '040203089012',
    role: 'intern',
    status: 'locked',
    createdAt: '10/11/2026',
  },
  {
    id: 'acc-09',
    fullName: 'Ngô Khánh Linh',
    email: 'linh.ngo@edunera.vn',
    cccd: '001305090123',
    role: 'intern',
    status: 'active',
    createdAt: '01/12/2026',
  },
  {
    id: 'acc-10',
    fullName: 'Đặng Tuấn Kiệt',
    email: 'kiet.dang@edunera.vn',
    cccd: '092094011223',
    role: 'mentor',
    status: 'active',
    createdAt: '22/09/2026',
  },
  {
    id: 'acc-11',
    fullName: 'Trịnh Thu Hà',
    email: 'ha.trinh@edunera.vn',
    cccd: '036304022334',
    role: 'intern',
    status: 'pending',
    createdAt: '29/12/2026',
  },
  {
    id: 'acc-12',
    fullName: 'Lý Thành Đạt',
    email: 'dat.ly@edunera.vn',
    cccd: '079204033445',
    role: 'intern',
    status: 'active',
    createdAt: '03/12/2026',
  },
]
