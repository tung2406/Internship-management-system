export type ProgramStatus = 'NHAP' | 'DANG_MO' | 'DA_KET_THUC'

export interface InternshipProgramItem {
  id: number
  code: string
  name: string
  departmentId: number
  departmentName: string
  studentCapacity: number
  enrolledCount: number
  description: string | null
  status: ProgramStatus
  startDate: string | null
  endDate: string | null
}

export const DEPARTMENT_OPTIONS = [
  { id: 1, name: 'Kỹ thuật (Engineering)' },
  { id: 2, name: 'Sản phẩm & UI/UX' },
  { id: 3, name: 'Dữ liệu (Data/AI)' },
  { id: 4, name: 'Nhân sự (HR)' },
  { id: 5, name: 'Kinh doanh & Marketing' },
] as const

export const PROGRAM_STATUS_LABELS: Record<ProgramStatus, string> = {
  NHAP: 'Bản nháp',
  DANG_MO: 'Đang mở',
  DA_KET_THUC: 'Đã kết thúc',
}

export const PROGRAM_STATUS_BADGE_CLASS: Record<ProgramStatus, string> = {
  DANG_MO:
    'border-teal-200 bg-teal-100/30 text-teal-900 dark:border-teal-800 dark:text-teal-200',
  NHAP: 'border-amber-300 bg-amber-100/50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200',
  DA_KET_THUC:
    'border-neutral-300 bg-neutral-300/40 text-foreground dark:border-neutral-700 dark:bg-neutral-800',
}

export const INITIAL_PROGRAMS: InternshipProgramItem[] = [
  {
    id: 1,
    code: 'CT-FE-26Q4',
    name: 'Thực tập Frontend Engineering Q4/2026',
    departmentId: 1,
    departmentName: 'Kỹ thuật (Engineering)',
    studentCapacity: 15,
    enrolledCount: 12,
    description: 'React 19, TypeScript, Tailwind CSS và quy trình Git thực tế.',
    status: 'DANG_MO',
    startDate: '2026-12-01',
    endDate: '2027-02-28',
  },
  {
    id: 2,
    code: 'CT-BE-26Q4',
    name: 'Thực tập Backend NestJS Q4/2026',
    departmentId: 1,
    departmentName: 'Kỹ thuật (Engineering)',
    studentCapacity: 12,
    enrolledCount: 10,
    description: 'Xây dựng REST API với NestJS, TypeORM và MySQL 8.4.',
    status: 'DANG_MO',
    startDate: '2026-12-01',
    endDate: '2027-02-28',
  },
  {
    id: 3,
    code: 'CT-UX-26Q4',
    name: 'Thực tập Product Design & UI/UX',
    departmentId: 2,
    departmentName: 'Sản phẩm & UI/UX',
    studentCapacity: 8,
    enrolledCount: 6,
    description: 'Design system, wireframe, prototype và usability testing.',
    status: 'DANG_MO',
    startDate: '2026-12-10',
    endDate: '2027-03-10',
  },
  {
    id: 4,
    code: 'CT-DA-27Q1',
    name: 'Thực tập Data Analytics Q1/2027',
    departmentId: 3,
    departmentName: 'Dữ liệu (Data/AI)',
    studentCapacity: 10,
    enrolledCount: 0,
    description: 'SQL, Python phân tích dữ liệu và trực quan hóa dashboard.',
    status: 'NHAP',
    startDate: '2027-01-15',
    endDate: '2027-04-15',
  },
  {
    id: 5,
    code: 'CT-HR-27Q1',
    name: 'Thực tập Talent Acquisition & HR Ops',
    departmentId: 4,
    departmentName: 'Nhân sự (HR)',
    studentCapacity: 6,
    enrolledCount: 0,
    description: 'Sàng lọc CV, hỗ trợ onboarding và tổ chức sự kiện nội bộ.',
    status: 'NHAP',
    startDate: '2027-02-01',
    endDate: '2027-04-30',
  },
  {
    id: 6,
    code: 'CT-MKT-26Q3',
    name: 'Thực tập Digital Marketing Q3/2026',
    departmentId: 5,
    departmentName: 'Kinh doanh & Marketing',
    studentCapacity: 8,
    enrolledCount: 8,
    description: 'Content social, chạy chiến dịch và đo lường chuyển đổi.',
    status: 'DA_KET_THUC',
    startDate: '2026-09-01',
    endDate: '2026-11-30',
  },
  {
    id: 7,
    code: 'CT-FE-26Q3',
    name: 'Thực tập Frontend Engineering Q3/2026',
    departmentId: 1,
    departmentName: 'Kỹ thuật (Engineering)',
    studentCapacity: 10,
    enrolledCount: 9,
    description: 'Khóa thực tập hè 2026 cho sinh viên năm cuối.',
    status: 'DA_KET_THUC',
    startDate: '2026-08-15',
    endDate: '2026-11-15',
  },
  {
    id: 8,
    code: 'CT-AI-27Q1',
    name: 'Thực tập AI / LLM Application',
    departmentId: 3,
    departmentName: 'Dữ liệu (Data/AI)',
    studentCapacity: 6,
    enrolledCount: 0,
    description: 'Tích hợp RAG, prompt engineering và đánh giá mô hình.',
    status: 'NHAP',
    startDate: '2027-01-20',
    endDate: '2027-04-20',
  },
]

export type ApplicantStatus = 'CHO_DUYET' | 'DA_DUYET' | 'TU_CHOI'

export interface ProgramApplicant {
  id: number
  programId: number
  fullName: string
  email: string
  studentId: string
  university: string
  major: string
  appliedAt: string
  status: ApplicantStatus
}

export const APPLICANT_STATUS_LABELS: Record<ApplicantStatus, string> = {
  CHO_DUYET: 'Chờ duyệt',
  DA_DUYET: 'Đã duyệt',
  TU_CHOI: 'Từ chối',
}

export const APPLICANT_STATUS_BADGE_CLASS: Record<ApplicantStatus, string> = {
  CHO_DUYET:
    'border-amber-300 bg-amber-100/50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200',
  DA_DUYET:
    'border-teal-200 bg-teal-100/30 text-teal-900 dark:border-teal-800 dark:text-teal-200',
  TU_CHOI:
    'border-destructive/20 bg-destructive/10 text-destructive dark:border-destructive/40 dark:bg-destructive/25 dark:text-red-300',
}

// shortcut: dữ liệu mẫu dùng chung cho duyệt nhanh trong Chương trình và trang Xét duyệt hồ sơ riêng sau này
export const INITIAL_APPLICANTS: ProgramApplicant[] = [
  {
    id: 101,
    programId: 1,
    fullName: 'Nguyễn Minh Anh',
    email: 'anh.nguyen@phenikaa-uni.edu.vn',
    studentId: '22010123',
    university: 'Đại học Phenikaa',
    major: 'Công nghệ thông tin',
    appliedAt: '27/12/2026',
    status: 'CHO_DUYET',
  },
  {
    id: 102,
    programId: 1,
    fullName: 'Phạm Gia Huy',
    email: 'huy.pham@hust.edu.vn',
    studentId: '20225144',
    university: 'Đại học Bách khoa HN',
    major: 'Khoa học máy tính',
    appliedAt: '28/12/2026',
    status: 'CHO_DUYET',
  },
  {
    id: 103,
    programId: 1,
    fullName: 'Đỗ Hải Yến',
    email: 'yen.do@edunera.vn',
    studentId: '22010456',
    university: 'Đại học Phenikaa',
    major: 'Công nghệ thông tin',
    appliedAt: '20/11/2026',
    status: 'DA_DUYET',
  },
  {
    id: 104,
    programId: 1,
    fullName: 'Lê Quốc Bảo',
    email: 'bao.le@fpt.edu.vn',
    studentId: 'HE170921',
    university: 'Đại học FPT',
    major: 'Kỹ thuật phần mềm',
    appliedAt: '25/12/2026',
    status: 'TU_CHOI',
  },
  {
    id: 201,
    programId: 2,
    fullName: 'Vũ Đức Trọng',
    email: 'trong.vu@uet.vnu.edu.vn',
    studentId: '22021345',
    university: 'Đại học Công nghệ - ĐHQGHN',
    major: 'Hệ thống thông tin',
    appliedAt: '28/12/2026',
    status: 'CHO_DUYET',
  },
  {
    id: 202,
    programId: 2,
    fullName: 'Trần Thu Trang',
    email: 'trang.tran@ptit.edu.vn',
    studentId: 'B22DCCN678',
    university: 'Học viện CNBCVT',
    major: 'An toàn thông tin',
    appliedAt: '29/12/2026',
    status: 'CHO_DUYET',
  },
  {
    id: 203,
    programId: 2,
    fullName: 'Hoàng Việt Dũng',
    email: 'dung.hoang@hust.edu.vn',
    studentId: '20224981',
    university: 'Đại học Bách khoa HN',
    major: 'Kỹ thuật máy tính',
    appliedAt: '22/11/2026',
    status: 'DA_DUYET',
  },
  {
    id: 301,
    programId: 3,
    fullName: 'Ngô Khánh Linh',
    email: 'linh.ngo@edunera.vn',
    studentId: '22010899',
    university: 'Đại học Phenikaa',
    major: 'Thiết kế đồ họa',
    appliedAt: '29/12/2026',
    status: 'CHO_DUYET',
  },
]
