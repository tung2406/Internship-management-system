import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { AlertCircle, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { PasswordInput } from '@/components/password-input'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { loginApi } from '@/lib/api-client'
import { useAuthStore } from '@/stores/auth-store'
import { signInSchema, type SignInFormValues } from '../data/schema'

interface UserAuthFormProps {
  redirectTo?: string
}

export function UserAuthForm({ redirectTo }: UserAuthFormProps) {
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)

  const form = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
  })

  const { mutate, isPending } = useMutation({
    mutationFn: (values: SignInFormValues) =>
      loginApi({
        email: values.email,
        password: values.password,
        rememberMe: values.rememberMe,
      }),
    onSuccess: data => {
      const auth = useAuthStore.getState().auth
      auth.setAccessToken(data.accessToken)
      auth.setUser(data.user)
      toast.success('Đăng nhập thành công.')
      navigate({ href: redirectTo || '/', replace: true })
    },
    onError: () => {
      setServerError('Email hoặc mật khẩu không chính xác.')
    },
  })

  function onSubmit(values: SignInFormValues) {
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
          name='password'
          render={({ field }) => (
            <FormItem>
              <div className='flex items-center justify-between gap-2'>
                <FormLabel>Mật khẩu</FormLabel>
                <a
                  href='/forgot-password'
                  className='rounded-xs text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50'
                >
                  Quên mật khẩu?
                </a>
              </div>
              <FormControl>
                <PasswordInput
                  autoComplete='current-password'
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
          name='rememberMe'
          render={({ field }) => (
            <FormItem className='flex items-center gap-2 space-y-0'>
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={isPending}
                />
              </FormControl>
              <Label
                htmlFor='remember'
                className='cursor-pointer text-sm font-normal text-muted-foreground'
              >
                Ghi nhớ đăng nhập
              </Label>
            </FormItem>
          )}
        />

        <Button type='submit' className='w-full' disabled={isPending}>
          {isPending && <Loader2 className='size-4 animate-spin' />}
          {isPending ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </Button>
      </form>
    </Form>
  )
}
