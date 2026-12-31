import {
  Activity,
  Award,
  BarChart3,
  Building2,
  CalendarDays,
  CalendarRange,
  CheckSquare,
  Clock,
  DatabaseBackup,
  FileCheck2,
  FileSignature,
  FileText,
  LayoutDashboard,
  PlugZap,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import type { DashboardRole } from '@/lib/auth-session'
import type { FileRoutesByTo } from '@/routeTree.gen'

type SidebarNavItem = {
  id: string
  title: string
  icon: LucideIcon
  to: keyof FileRoutesByTo | null
  badge?: number
  group?: string
}

export const ROLE_NAV_ITEMS: Record<DashboardRole, SidebarNavItem[]> = {
  intern: [
    {
      id: 'dashboard',
      title: 'Dashboard',
      to: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      id: 'schedule',
      title: 'Lịch thực tập',
      to: '/intern/schedule',
      icon: CalendarDays,
    },
    { id: 'tasks', title: 'Nhiệm vụ', to: '/intern/tasks', icon: CheckSquare },
    {
      id: 'reports',
      title: 'Báo cáo tuần',
      to: '/intern/reports',
      icon: FileText,
    },
    {
      id: 'attendance',
      title: 'Chấm công & Nghỉ phép',
      to: '/intern/attendance',
      icon: Clock,
    },
    {
      id: 'benefits',
      title: 'Quyền lợi & Hỗ trợ',
      to: '/intern/benefits',
      icon: Wallet,
    },
    {
      id: 'contracts',
      title: 'Hồ sơ & Hợp đồng',
      to: '/intern/contracts',
      icon: FileSignature,
    },
  ],
  mentor: [
    {
      id: 'dashboard',
      title: 'Dashboard',
      to: '/dashboard',
      icon: LayoutDashboard,
    },
    { id: 'interns', title: 'Thực tập sinh', to: null, icon: Users },
    { id: 'tasks', title: 'Nhiệm vụ', to: null, icon: CheckSquare },
    { id: 'reports', title: 'Báo cáo tuần', to: null, icon: FileText },
    { id: 'evaluations', title: 'Đánh giá', to: null, icon: Award },
  ],
  hr: [
    {
      id: 'dashboard',
      title: 'Dashboard',
      to: '/dashboard',
      icon: LayoutDashboard,
      group: 'Tổng quan',
    },
    {
      id: 'review-profiles',
      title: 'Xét duyệt hồ sơ',
      to: null,
      icon: FileCheck2,
      group: 'Tuyển dụng & Hồ sơ',
    },
    {
      id: 'intern-profiles',
      title: 'Hồ sơ thực tập sinh',
      to: null,
      icon: Users,
      group: 'Tuyển dụng & Hồ sơ',
    },
    {
      id: 'contracts',
      title: 'Hợp đồng',
      to: null,
      icon: FileSignature,
      group: 'Tuyển dụng & Hồ sơ',
    },
    {
      id: 'programs',
      title: 'Chương trình thực tập',
      to: '/hr/programs',
      icon: CalendarRange,
      group: 'Tổ chức thực tập',
    },
    {
      id: 'schedule',
      title: 'Lịch thực tập',
      to: null,
      icon: CalendarDays,
      group: 'Tổ chức thực tập',
    },
    {
      id: 'departments',
      title: 'Phòng ban',
      to: '/departments',
      icon: Building2,
      group: 'Tổ chức thực tập',
    },
    {
      id: 'mentors',
      title: 'Mentor & Phân công',
      to: null,
      icon: UserCheck,
      group: 'Tổ chức thực tập',
    },
    {
      id: 'attendance',
      title: 'Chấm công & Nghỉ phép',
      to: null,
      icon: Clock,
      group: 'Vận hành & Báo cáo',
    },
    {
      id: 'allowances',
      title: 'Phụ cấp & Hỗ trợ',
      to: null,
      icon: Wallet,
      group: 'Vận hành & Báo cáo',
    },
    {
      id: 'analytics',
      title: 'Đánh giá & Thống kê',
      to: null,
      icon: BarChart3,
      group: 'Vận hành & Báo cáo',
    },
  ],
  admin: [
    {
      id: 'dashboard',
      title: 'Dashboard',
      to: '/dashboard',
      icon: LayoutDashboard,
      group: 'Tổng quan',
    },
    {
      id: 'accounts',
      title: 'Tài khoản người dùng',
      to: '/admin/accounts',
      icon: Users,
      group: 'Quản trị hệ thống',
    },
    {
      id: 'roles',
      title: 'Phân quyền',
      to: null,
      icon: ShieldCheck,
      group: 'Quản trị hệ thống',
    },
    {
      id: 'departments',
      title: 'Phòng ban',
      to: '/departments',
      icon: Building2,
      group: 'Tổ chức thực tập',
    },
    {
      id: 'integrations',
      title: 'Tích hợp hệ thống',
      to: null,
      icon: PlugZap,
      group: 'Tích hợp & Bảo mật',
    },
    {
      id: 'backup',
      title: 'Sao lưu dữ liệu',
      to: null,
      icon: DatabaseBackup,
      group: 'Tích hợp & Bảo mật',
    },
    {
      id: 'audit-logs',
      title: 'Nhật ký hoạt động',
      to: null,
      icon: Activity,
      group: 'Tích hợp & Bảo mật',
    },
  ],
}
