import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { AxiosError } from 'axios'
import { AlertCircle, Loader2 } from 'lucide-react'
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
