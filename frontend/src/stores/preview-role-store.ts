import { create } from 'zustand'

export type DashboardRole = 'intern' | 'mentor' | 'hr' | 'admin'

interface PreviewRoleState {
  role: DashboardRole
  setRole: (role: DashboardRole) => void
}

// shortcut: store tạm để đồng bộ role giữa Dashboard tabs và Sidebar khi preview; thay bằng useAuthStore role khi nối API auth
export const usePreviewRoleStore = create<PreviewRoleState>()(set => ({
  role: 'intern',
  setRole: role => set({ role }),
}))
