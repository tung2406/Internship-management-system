import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { AxiosError } from 'axios'
import { AlertCircle, Check, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { PasswordInput } from '@/components/password-input'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { getServerErrorMessage } from '@/lib/handle-server-error'
import { signUpSchema, type SignUpFormValues } from '../data/schema'

interface UserAuthFormProps {
  redirectTo?: string
}

function getSignUpErrorMessage(error: unknown): string {
  if (error instanceof AxiosError && error.response) {
    if (error.response.status === 409) {
      return error.response.data.message || 'Email hoặc số căn cước đã được sử dụng.'
    }
  }
  return getServerErrorMessage(error, 'Đăng ký thất bại. Vui lòng thử lại sau.')
}

function getPasswordStrength(password: string): { score: number; label: string; color: string } {
  let score = 0
  if (password.length >= 8) score++
  if (/[A-Z]/.test(password)) score++
  if (/[a-z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++

  const strengths = [
    { score: 0, label: 'Rất yếu', color: 'text-red-500' },
    { score: 1, label: 'Yếu', color: 'text-red-500' },
    { score: 2, label: 'Trung bình', color: 'text-yellow-500' },
    { score: 3, label: 'Khá', color: 'text-blue-500' },
    { score: 4, label: 'Mạnh', color: 'text-green-500' },
    { score: 5, label: 'Rất mạnh', color: 'text-green-500' },
  ]

  return strengths[score] || strengths[0]
}

export function UserAuthForm({ }: UserAuthFormProps) {
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)

  const form = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
      hoTen: '',
      soDienThoai: '',
      ngaySinh: '',
      gioiTinh: undefined,
      soCanCuoc: '',
    },
  })

  const password = form.watch('password')
  const passwordStrength = getPasswordStrength(password)

  const { mutate, isPending } = useMutation({
    mutationFn: async (values: SignUpFormValues) => {
      // TODO: Call registerApi when backend is ready
      console.log('Registration data:', values)
      await new Promise(resolve => setTimeout(resolve, 1000))
      return { message: 'Đăng ký thành công', userId: 1 }
    },
    onSuccess: () => {
      toast.success('Đăng ký thành công. Vui lòng đăng nhập.')
      navigate({ href: '/sign-in', replace: true })
    },
    onError: error => {
      setServerError(getSignUpErrorMessage(error))
    },
  })

  function onSubmit(values: SignUpFormValues) {
    setServerError(null)
    mutate(values)
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className='grid gap-4'
        noValidate
      >
        {serverError && (
          <Alert variant='destructive'>
            <AlertCircle className='size-4' />
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}

        <FormField
          control={form.control}
          name='email'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  type='email'
                  autoComplete='email'
                  placeholder='ten@congty.vn'
                  disabled={isPending}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='hoTen'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Họ tên</FormLabel>
              <FormControl>
                <Input
                  type='text'
                  autoComplete='name'
                  placeholder='Nguyễn Văn A'
                  disabled={isPending}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='soDienThoai'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Số điện thoại</FormLabel>
              <FormControl>
                <Input
                  type='tel'
                  autoComplete='tel'
                  placeholder='09xxxxxxxxx'
                  disabled={isPending}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='ngaySinh'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Ngày sinh</FormLabel>
              <FormControl>
                <Input
                  type='date'
                  disabled={isPending}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='gioiTinh'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Giới tính</FormLabel>
              <Select
                onValueChange={field.onChange}
                defaultValue={field.value}
                disabled={isPending}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder='Chọn giới tính' />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value='NAM'>Nam</SelectItem>
                  <SelectItem value='NU'>Nữ</SelectItem>
                  <SelectItem value='KHAC'>Khác</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='soCanCuoc'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Số căn cước công dân</FormLabel>
              <FormControl>
                <Input
                  type='text'
                  autoComplete='off'
                  placeholder='12 số căn cước'
                  disabled={isPending}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='password'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Mật khẩu</FormLabel>
              <FormControl>
                <PasswordInput
                  autoComplete='new-password'
                  placeholder='••••••••'
                  disabled={isPending}
                  {...field}
                />
              </FormControl>
              <FormMessage />
              {password && (
                <>
                  <div className={`text-xs font-medium ${passwordStrength.color}`}>
                    Độ mạnh mật khẩu: {passwordStrength.label}
                  </div>
                  <div className='space-y-1 text-[11px] text-muted-foreground'>
                    <div className='flex items-center gap-2'>
                      <Check className={`size-3 ${password.length >= 8 ? 'text-green-500' : 'text-muted-foreground'}`} />
                      <span>Tối thiểu 8 ký tự</span>
                    </div>
                    <div className='flex items-center gap-2'>
                      <Check className={`size-3 ${/[A-Z]/.test(password) ? 'text-green-500' : 'text-muted-foreground'}`} />
                      <span>Ít nhất 1 chữ hoa</span>
                    </div>
                    <div className='flex items-center gap-2'>
                      <Check className={`size-3 ${/[a-z]/.test(password) ? 'text-green-500' : 'text-muted-foreground'}`} />
                      <span>Ít nhất 1 chữ thường</span>
                    </div>
                    <div className='flex items-center gap-2'>
                      <Check className={`size-3 ${/[0-9]/.test(password) ? 'text-green-500' : 'text-muted-foreground'}`} />
                      <span>Ít nhất 1 số</span>
                    </div>
                  </div>
                </>
              )}
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='confirmPassword'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Xác nhận mật khẩu</FormLabel>
              <FormControl>
                <PasswordInput
                  autoComplete='new-password'
                  placeholder='••••••••'
                  disabled={isPending}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type='submit' className='mt-1 w-full' disabled={isPending}>
          {isPending && <Loader2 className='size-4 animate-spin' />}
          {isPending ? 'Đang đăng ký...' : 'Đăng ký'}
        </Button>
      </form>
    </Form>
  )
}
