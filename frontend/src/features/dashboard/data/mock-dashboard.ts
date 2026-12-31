export type DashboardRole = 'intern' | 'mentor' | 'hr' | 'admin'

const reportDeadline = '31/12/2026 • 23:59'

export const INTERN_DASHBOARD = {
  reportDeadline,
  currentWeek: 4,
  totalWeeks: 12,
  progressPct: 38,
  onboarding: {
    completed: false,
    items: [
      { id: 'ob1', label: 'Tải lên CV & đơn xin thực tập (US4)', done: true },
      { id: 'ob2', label: 'Xác nhận hợp đồng thực tập (US10)', done: false },
    ],
  },
  attendance: {
    defaultDate: '2026-12-30',
    records: {
      '2026-12-21': { checkInTime: '08:20', checkOutTime: '17:30', status: 'ok' as const },
      '2026-12-22': { checkInTime: '08:30', checkOutTime: '17:40', status: 'ok' as const },
      '2026-12-23': { checkInTime: '09:15', checkOutTime: '17:15', status: 'failed' as const },
      '2026-12-24': { checkInTime: '08:28', checkOutTime: '17:32', status: 'ok' as const },
      '2026-12-25': { checkInTime: '08:22', checkOutTime: '17:35', status: 'ok' as const },
      '2026-12-28': { checkInTime: '08:25', checkOutTime: '17:35', status: 'ok' as const },
      '2026-12-29': { checkInTime: '09:42', checkOutTime: '17:10', status: 'failed' as const },
      '2026-12-30': { checkInTime: '07:27', checkOutTime: null, status: 'ok' as const },
    } as Record<
      string,
      {
        checkInTime: string | null
        checkOutTime: string | null
        status: 'ok' | 'failed' | 'pending'
      }
    >,
  },
  benefits: {
    latestAllowance: '3.500.000đ',
    latestPeriod: 'Kỳ tháng 12/2026',
    totalReceived: '10.500.000đ',
    pendingTickets: 1,
  },
  upcomingEvents: [
    { id: 'e1', title: 'Stand-up nhóm Frontend', time: 'Hôm nay • 09:30' },
    { id: 'e2', title: 'Họp đánh giá 1-1 với Mentor', time: '02/01/2027 • 14:00' },
    { id: 'e3', title: 'Workshop CI/CD & Docker', time: '05/01/2027 • 15:00' },
  ],
  kpis: [
    { label: 'Hoàn thành lộ trình', value: '38%', sub: 'Tuần 4 / 12' },
    { label: 'Task đang làm', value: '3', sub: '1 task quá hạn / cần sửa' },
    { label: 'Hạn báo cáo tuần tiếp theo', value: '2 ngày', sub: reportDeadline },
    { label: 'Điểm đánh giá trung bình', value: '8.7 / 10', sub: '+0.4 so với tuần 3' },
  ],
  tasks: [
    {
      id: 't1',
      title: 'Hoàn thiện trang Landing & responsive mobile',
      due: 'Hôm nay, 17:00',
      status: 'Đang làm' as const,
      overdue: false,
    },
    {
      id: 't2',
      title: 'Sửa lỗi validation form đăng ký tài khoản',
      due: 'Quá hạn 1 ngày',
      status: 'Cần sửa' as const,
      overdue: true,
    },
    {
      id: 't3',
      title: 'Viết báo cáo tiến độ tuần 4',
      due: '31/12/2026',
      status: 'Chờ làm' as const,
      overdue: false,
    },
    {
      id: 't4',
      title: 'Đọc tài liệu phân quyền RBAC backend',
      due: '02/01/2027',
      status: 'Chờ làm' as const,
      overdue: false,
    },
  ],
  feedbacks: [
    {
      id: 'f1',
      from: 'Trần Quang Huy (Mentor)',
      time: '2 giờ trước',
      content:
        'Giao diện sạch và bám sát DESIGN.md. Cần bổ sung empty state cho bảng danh sách task.',
    },
    {
      id: 'f2',
      from: 'Lịch họp đánh giá 1-1',
      time: 'Thứ 6, 02/01 • 14:00',
      content: 'Review tiến độ tháng đầu và thống nhất mục tiêu Sprint 3.',
    },
  ],
  weeklyTasks: [
    { week: 'T1', done: 4 },
    { week: 'T2', done: 6 },
    { week: 'T3', done: 5 },
    { week: 'T4', done: 8 },
  ],
  taskStatusPie: [
    { name: 'Hoàn thành', value: 9, color: '#0d9488' },
    { name: 'Đang làm', value: 3, color: '#0099ff' },
    { name: 'Cần sửa', value: 1, color: '#dc2626' },
    { name: 'Chờ làm', value: 4, color: '#94a3b8' },
  ],
}

export const MENTOR_DASHBOARD = {
  kpis: [
    { label: 'Thực tập sinh hướng dẫn', value: '8', sub: '2 nhóm (FE & Fullstack)' },
    { label: 'Báo cáo tuần chờ duyệt', value: '5', sub: 'Nộp sớm nhất: 2 ngày trước' },
    { label: 'Số task quá hạn', value: '3', sub: 'Thuộc 2 thực tập sinh' },
    { label: 'Lịch review 1-1 sắp tới', value: '2', sub: 'Trong tuần này (14:00 hôm nay)' },
  ],
  finalEvalReminder: {
    pendingCount: 3,
    deadline: '10/01/2027',
    interns: ['Nguyễn Minh Anh', 'Vũ Đức Trọng', 'Đỗ Hải Yến'],
  },
  pendingReviews: [
    { id: 'r1', intern: 'Lê Hoàng Nam', item: 'Báo cáo tuần 4', time: '27/12 • 09:15' },
    { id: 'r2', intern: 'Phạm Thu Hà', item: 'Task: Thiết kế API Auth', time: '27/12 • 16:40' },
    { id: 'r3', intern: 'Nguyễn Minh Anh', item: 'Báo cáo tuần 4', time: '28/12 • 11:05' },
    { id: 'r4', intern: 'Vũ Đức Trọng', item: 'Task: Unit test Health API', time: '28/12 • 15:20' },
    { id: 'r5', intern: 'Đỗ Hải Yến', item: 'Báo cáo tuần 4', time: '29/12 • 08:30' },
  ],
  warnings: [
    {
      name: 'Lê Hoàng Nam',
      issue: 'Trễ báo cáo tuần 4 (2 ngày)',
      level: 'warning' as const,
    },
    {
      name: 'Phạm Thu Hà',
      issue: 'Kẹt 2 task quá hạn ở module Auth',
      level: 'danger' as const,
    },
    {
      name: 'Bùi Gia Bảo',
      issue: 'Tiến độ chậm 18% so với kế hoạch',
      level: 'warning' as const,
    },
  ],
  onTimeRate: [
    { week: 'T1', rate: 88 },
    { week: 'T2', rate: 92 },
    { week: 'T3', rate: 79 },
    { week: 'T4', rate: 94 },
    { week: 'T5', rate: 90 },
  ],
  internProgress: [
    { name: 'Vũ Đức Trọng', progress: 85 },
    { name: 'Minh Anh', progress: 78 },
    { name: 'Đỗ Hải Yến', progress: 64 },
    { name: 'Lê Hoàng Nam', progress: 52 },
    { name: 'Phạm Thu Hà', progress: 40 },
  ],
}

export const HR_DASHBOARD = {
  kpis: [
    { label: 'Hồ sơ & tài liệu chờ duyệt', value: '18', sub: '12 CV • 6 tài liệu (US5, US7)' },
    { label: 'TTS đang thực tập / Sắp kết thúc', value: '64 / 9', sub: '9 TTS kết thúc trong 2 tuần' },
    { label: 'Nghỉ phép & Hỗ trợ chờ xử lý', value: '11', sub: '7 đơn nghỉ • 4 yêu cầu hỗ trợ' },
    { label: 'Tỷ lệ hoàn thành chương trình', value: '89%', sub: '+4.1% so với khóa Q3' },
  ],
  attendanceToday: {
    checkedIn: 56,
    late: 4,
    onLeave: 4,
    total: 64,
  },
  contracts: {
    notUploaded: 3,
    awaitingConfirm: 6,
  },
  finalEvalProgress: {
    scored: 42,
    total: 64,
    pct: 66,
  },
  mentorLoad: [
    { name: 'Trần Quang Huy', interns: 8, max: 8, status: 'Quá tải' as const },
    { name: 'Nguyễn Đức Minh', interns: 6, max: 8, status: 'Ổn định' as const },
    { name: 'Phạm Lan Hương', interns: 5, max: 8, status: 'Ổn định' as const },
    { name: 'Lê Thanh Tùng', interns: 7, max: 8, status: 'Gần đầy' as const },
  ],
  bySchool: [
    { school: 'Phenikaa', count: 24 },
    { school: 'Bách Khoa', count: 15 },
    { school: 'CNTT (UET)', count: 11 },
    { school: 'FPT', count: 8 },
    { school: 'Khác', count: 6 },
  ],
  byDepartment: [
    { name: 'Frontend', value: 22, color: '#0099ff' },
    { name: 'Backend', value: 18, color: '#0d9488' },
    { name: 'UI/UX', value: 9, color: '#d97706' },
    { name: 'QA', value: 8, color: '#6366f1' },
    { name: 'Mobile', value: 7, color: '#64748b' },
  ],
}

export const ADMIN_DASHBOARD = {
  kpis: [
    { label: 'Tổng tài khoản hoạt động', value: '86', sub: '8 HR • 14 Mentor • 64 Intern' },
    { label: 'Nhóm quyền / Role', value: '4', sub: 'Admin, HR, Mentor, Intern (US40)' },
    { label: 'Trạng thái tích hợp', value: 'Ổn định', sub: 'HRM & chấm công QR/thẻ hoạt động' },
    { label: 'Sao lưu dữ liệu gần nhất', value: 'Thành công', sub: '30/12/2026 • 02:00 (184 MB)' },
  ],
  integrations: [
    {
      name: 'Hệ thống HRM nội bộ (US37)',
      lastSync: '30/12/2026 • 02:30',
      detail: 'Đồng bộ tự động 86 hồ sơ nhân sự',
      status: 'Ổn định' as const,
    },
    {
      name: 'Thiết bị / API chấm công QR & thẻ (US38)',
      lastSync: '30/12/2026 • 02:41',
      detail: '3/3 máy quét trực tuyến • độ trễ 42ms',
      status: 'Ổn định' as const,
    },
  ],
  auditLogs: [
    { id: 'l1', actor: 'admin@edunera.vn', action: 'Cập nhật quyền vai trò Mentor (RBAC)', time: '02:38', status: 'Thành công' as const },
    { id: 'l2', actor: 'system-sync', action: 'Đồng bộ dữ liệu chấm công QR/thẻ', time: '02:30', status: 'Thành công' as const },
    { id: 'l3', actor: 'system-backup', action: 'Sao lưu cơ sở dữ liệu định kỳ', time: '02:00', status: 'Thành công' as const },
    { id: 'l4', actor: 'hr.lananh@edunera.vn', action: 'Tạo đợt thực tập Q1/2027', time: 'Hôm qua, 17:12', status: 'Thành công' as const },
    { id: 'l5', actor: 'unknown-ip', action: 'Đăng nhập sai mật khẩu (5 lần)', time: 'Hôm qua, 16:45', status: 'Cảnh báo' as const },
    { id: 'l6', actor: 'admin@edunera.vn', action: 'Phê duyệt 4 tài khoản Intern mới', time: 'Hôm qua, 14:20', status: 'Thành công' as const },
    { id: 'l7', actor: 'system-sync', action: 'Đồng bộ HRM thử lại (timeout tạm)', time: 'Hôm qua, 11:05', status: 'Lỗi' as const },
    { id: 'l8', actor: 'mentor.huy@edunera.vn', action: 'Cập nhật đánh giá cuối kỳ K11', time: '28/12, 18:10', status: 'Thành công' as const },
  ],
  activityTrend: [
    { day: 'T2', logins: 142, actions: 380 },
    { day: 'T3', logins: 168, actions: 420 },
    { day: 'T4', logins: 155, actions: 395 },
    { day: 'T5', logins: 184, actions: 472 },
    { day: 'T6', logins: 196, actions: 510 },
    { day: 'T7', logins: 64, actions: 145 },
    { day: 'CN', logins: 48, actions: 112 },
  ],
}
