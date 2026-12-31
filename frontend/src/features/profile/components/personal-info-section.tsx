import { useState } from 'react'
import {
  Briefcase,
  Camera,
  Eye,
  EyeOff,
  GraduationCap,
  Phone,
} from 'lucide-react'
import { toast } from 'sonner'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import type { DashboardRole } from '@/lib/auth-session'
import { useDashboardRole } from '@/stores/auth-store'

const ROLE_META: Record<
  DashboardRole,
  {
    label: string
    fieldLabel?: string
    fieldValue?: string
  }
> = {
  intern: {
    label: 'Thực tập sinh (Intern)',
  },
  mentor: {
    label: 'Mentor',
    fieldLabel: 'Phòng ban',
    fieldValue: 'Kỹ thuật (Engineering)',
  },
  hr: {
    label: 'Nhân sự (HR)',
  },
  admin: {
    label: 'Quản trị hệ thống (Admin)',
  },
}

const INITIAL_PROFILE = {
  fullName: 'Đỗ Hải Yến',
  email: 'yen.do@edunera.vn',
  phone: '0912345678',
  address: 'Số 12 Nguyễn Trãi, Thanh Xuân, Hà Nội',
  cccd: '001304056789',
  bio: 'Thực tập sinh Frontend tại Edunera, tập trung vào React, TypeScript và tối ưu trải nghiệm người dùng.',
  education: {
    university: 'Đại học Phenikaa',
    major: 'Công nghệ thông tin',
    studentId: '22010456',
    cohort: 'Khóa K16 (2022–2026)',
  },
  internship: {
    program: 'Frontend Engineering — Khóa Q4/2026',
    position: 'Thực tập sinh Frontend',
    mentor: 'Trần Quang Huy',
    period: '01/12/2026 – 28/02/2027 (12 tuần)',
  },
}

function maskCccd(value: string): string {
  const digits = value.trim()
  if (digits.length < 7) return '***'
  return `${digits.slice(0, 4)}****${digits.slice(-4)}`
}

export function PersonalInfoSection() {
  const role = useDashboardRole()
  const roleMeta = role ? ROLE_META[role] : null
  const isIntern = role === 'intern'

  const [fullName, setFullName] = useState(INITIAL_PROFILE.fullName)
  const [phone, setPhone] = useState(INITIAL_PROFILE.phone)
  const [address, setAddress] = useState(INITIAL_PROFILE.address)
  const [bio, setBio] = useState(INITIAL_PROFILE.bio)
  const [showCccd, setShowCccd] = useState(false)
  const [errors, setErrors] = useState<{ fullName?: string; phone?: string }>(
    {}
  )
  const [saving, setSaving] = useState(false)

  const initials = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map(p => p[0]?.toUpperCase() ?? '')
    .join('')

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const nextErrors: { fullName?: string; phone?: string } = {}
    if (!fullName.trim()) {
      nextErrors.fullName = 'Vui lòng nhập họ và tên.'
    }
    if (phone.trim() && !/^(0|\+84)\d{9,10}$/.test(phone.trim())) {
      nextErrors.phone = 'Số điện thoại không hợp lệ.'
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setErrors({})
    setSaving(true)
    // shortcut: giả lập gọi API cập nhật hồ sơ; thay bằng PATCH /users/me khi nối backend
    window.setTimeout(() => {
      setSaving(false)
      toast.success('Đã lưu thông tin cá nhân.')
    }, 350)
  }

  return (
    <form onSubmit={handleSubmit}>
      <Card className='shadow-none'>
        <CardHeader>
          <CardTitle>Thông tin cá nhân</CardTitle>
          <CardDescription>
            Cập nhật thông tin hiển thị và liên hệ của tài khoản.
          </CardDescription>
        </CardHeader>

        <CardContent className='space-y-6'>
          {/* Avatar & role summary */}
          <div className='flex flex-col gap-4 sm:flex-row sm:items-center'>
            <Avatar className='size-16 shrink-0 border-2 border-brand/25'>
              <AvatarFallback className='bg-brand/15 text-lg font-bold text-brand-strong'>
                {initials || 'U'}
              </AvatarFallback>
            </Avatar>
            <div className='space-y-2'>
              <div className='flex flex-wrap items-center gap-2'>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  className='gap-2'
                  onClick={() =>
                    toast.info('Chức năng tải ảnh đại diện sẽ sớm được bổ sung.')
                  }
                >
                  <Camera className='size-4' />
                  Đổi ảnh đại diện
                </Button>
                <Badge
                  variant='outline'
                  className='border-brand/30 bg-brand/10 text-brand-strong dark:border-brand/40 dark:bg-brand/20'
                >
                  {roleMeta?.label ?? 'Chưa xác định vai trò'}
                </Badge>
              </div>
              <p className='text-xs text-muted-foreground'>
                Hỗ trợ PNG, JPG hoặc WEBP tối đa 2MB.
              </p>
            </div>
          </div>

          <Separator />

          {/* Section 1: Liên hệ */}
          <section className='space-y-4'>
            {isIntern && (
              <h3 className='flex items-center gap-2 text-sm font-semibold text-foreground'>
                <Phone className='size-4 text-brand-strong' />
                Thông tin liên hệ
              </h3>
            )}

            <div className='grid gap-4 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='profile-full-name'>
                  Họ và tên <span className='text-destructive'>*</span>
                </Label>
                <Input
                  id='profile-full-name'
                  value={fullName}
                  aria-invalid={Boolean(errors.fullName)}
                  onChange={e => {
                    setFullName(e.target.value)
                    if (errors.fullName)
                      setErrors(prev => ({ ...prev, fullName: undefined }))
                  }}
                />
                {errors.fullName && (
                  <p className='text-xs text-destructive'>{errors.fullName}</p>
                )}
              </div>

              <div className='space-y-2'>
                <Label htmlFor='profile-email'>Email</Label>
                <Input
                  id='profile-email'
                  value={INITIAL_PROFILE.email}
                  disabled
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='profile-phone'>Số điện thoại</Label>
                <Input
                  id='profile-phone'
                  value={phone}
                  placeholder='0912345678'
                  aria-invalid={Boolean(errors.phone)}
                  onChange={e => {
                    setPhone(e.target.value)
                    if (errors.phone)
                      setErrors(prev => ({ ...prev, phone: undefined }))
                  }}
                />
                {errors.phone && (
                  <p className='text-xs text-destructive'>{errors.phone}</p>
                )}
              </div>

              <div className='space-y-2'>
                <Label htmlFor='profile-cccd'>CCCD</Label>
                <div className='relative'>
                  <Input
                    id='profile-cccd'
                    value={
                      showCccd
                        ? INITIAL_PROFILE.cccd
                        : maskCccd(INITIAL_PROFILE.cccd)
                    }
                    disabled
                    className='pe-10 tabular-nums'
                  />
                  <Button
                    type='button'
                    size='icon'
                    variant='ghost'
                    className='absolute inset-e-1 top-1/2 size-7 -translate-y-1/2 text-muted-foreground'
                    aria-label={showCccd ? 'Ẩn số CCCD' : 'Hiện số CCCD'}
                    onClick={() => setShowCccd(prev => !prev)}
                  >
                    {showCccd ? (
                      <Eye className='size-4' />
                    ) : (
                      <EyeOff className='size-4' />
                    )}
                  </Button>
                </div>
              </div>

              {isIntern && (
                <div className='space-y-2 sm:col-span-2'>
                  <Label htmlFor='profile-address'>Địa chỉ liên hệ</Label>
                  <Input
                    id='profile-address'
                    value={address}
                    placeholder='Số nhà, đường, quận/huyện, tỉnh/thành phố'
                    onChange={e => setAddress(e.target.value)}
                  />
                </div>
              )}

              {roleMeta?.fieldLabel && (
                <div className='space-y-2 sm:col-span-2'>
                  <Label htmlFor='profile-role-field'>
                    {roleMeta.fieldLabel}
                  </Label>
                  <Input
                    id='profile-role-field'
                    value={roleMeta.fieldValue ?? ''}
                    disabled
                  />
                </div>
              )}

              <div className='space-y-2 sm:col-span-2'>
                <Label htmlFor='profile-bio'>Giới thiệu ngắn</Label>
                <Textarea
                  id='profile-bio'
                  rows={3}
                  value={bio}
                  placeholder='Mô tả ngắn về chuyên môn hoặc mục tiêu thực tập...'
                  onChange={e => setBio(e.target.value)}
                />
              </div>
            </div>
          </section>

          {/* Intern-only sections: Đào tạo & Thực tập */}
          {isIntern && (
            <>
              <Separator />

              <section className='space-y-4'>
                <h3 className='flex items-center gap-2 text-sm font-semibold text-foreground'>
                  <GraduationCap className='size-4 text-brand-strong' />
                  Thông tin đào tạo
                </h3>
                <div className='grid gap-4 sm:grid-cols-2'>
                  <div className='space-y-2'>
                    <Label htmlFor='profile-university'>Trường đại học</Label>
                    <Input
                      id='profile-university'
                      value={INITIAL_PROFILE.education.university}
                      disabled
                    />
                  </div>
                  <div className='space-y-2'>
                    <Label htmlFor='profile-major'>Ngành học</Label>
                    <Input
                      id='profile-major'
                      value={INITIAL_PROFILE.education.major}
                      disabled
                    />
                  </div>
                  <div className='space-y-2'>
                    <Label htmlFor='profile-student-id'>Mã sinh viên</Label>
                    <Input
                      id='profile-student-id'
                      value={INITIAL_PROFILE.education.studentId}
                      disabled
                      className='tabular-nums'
                    />
                  </div>
                  <div className='space-y-2'>
                    <Label htmlFor='profile-cohort'>Khóa học</Label>
                    <Input
                      id='profile-cohort'
                      value={INITIAL_PROFILE.education.cohort}
                      disabled
                    />
                  </div>
                </div>
              </section>

              <Separator />

              <section className='space-y-4'>
                <h3 className='flex items-center gap-2 text-sm font-semibold text-foreground'>
                  <Briefcase className='size-4 text-brand-strong' />
                  Thông tin thực tập
                </h3>
                <div className='grid gap-4 sm:grid-cols-2'>
                  <div className='space-y-2'>
                    <Label htmlFor='profile-program'>
                      Chương trình thực tập
                    </Label>
                    <Input
                      id='profile-program'
                      value={INITIAL_PROFILE.internship.program}
                      disabled
                    />
                  </div>
                  <div className='space-y-2'>
                    <Label htmlFor='profile-position'>Vị trí thực tập</Label>
                    <Input
                      id='profile-position'
                      value={INITIAL_PROFILE.internship.position}
                      disabled
                    />
                  </div>
                  <div className='space-y-2'>
                    <Label htmlFor='profile-mentor'>Mentor phụ trách</Label>
                    <Input
                      id='profile-mentor'
                      value={INITIAL_PROFILE.internship.mentor}
                      disabled
                    />
                  </div>
                  <div className='space-y-2'>
                    <Label htmlFor='profile-period'>Thời gian thực tập</Label>
                    <Input
                      id='profile-period'
                      value={INITIAL_PROFILE.internship.period}
                      disabled
                    />
                  </div>
                </div>
              </section>
            </>
          )}
        </CardContent>

        <CardFooter className='justify-end gap-2 border-t pt-6'>
          <Button
            type='button'
            variant='outline'
            disabled={saving}
            onClick={() => {
              setFullName(INITIAL_PROFILE.fullName)
              setPhone(INITIAL_PROFILE.phone)
              setAddress(INITIAL_PROFILE.address)
              setBio(INITIAL_PROFILE.bio)
              setErrors({})
            }}
          >
            Khôi phục
          </Button>
          <Button
            type='submit'
            loading={saving}
            loadingText='Đang lưu...'
            className='bg-brand-strong text-brand-foreground hover:bg-brand-strong-hover'
          >
            Lưu thay đổi
          </Button>
        </CardFooter>
      </Card>
    </form>
  )
}
