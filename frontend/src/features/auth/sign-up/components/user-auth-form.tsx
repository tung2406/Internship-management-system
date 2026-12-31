import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { AxiosError } from 'axios'
import { AlertCircle, ArrowLeft, ArrowRight, Check, X } from 'lucide-react'
import { useForm } from 'react-hook-form'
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { registerApi } from '@/lib/api-client'
import {
  getServerErrorMessage,
  isServerOrNetworkError,
} from '@/lib/handle-server-error'
import { cn } from '@/lib/utils'
import { NEW_PASSWORD_MIN, todayInVietnam } from '../../validation'
import {
  PASSWORD_REQUIREMENTS,
  signUpSchema,
  type SignUpFormValues,
} from '../data/schema'

interface UserAuthFormProps {
  redirectTo?: string
}

const STEP_FIELDS = {
  1: ['email', 'password', 'confirmPassword'] as const,
  2: ['hoTen', 'soDienThoai', 'ngaySinh', 'gioiTinh', 'soCanCuoc'] as const,
}

function PasswordChecklist({ password }: { password: string }) {
  return (
    <ul className='space-y-1 pt-1 text-xs'>
      {PASSWORD_REQUIREMENTS.map(rule => {
        const passed = rule.test(password)
        return (
          <li
            key={rule.label}
            className={cn(
              'flex items-center gap-1.5',
              passed ? 'text-green-600' : 'text-muted-foreground'
            )}
          >
            {passed ? (
              <Check className='size-3.5' />
            ) : (
              <X className='size-3.5' />
            )}
            {rule.label}
          </li>
        )
      })}
    </ul>
  )
}

function getSignUpErrorMessage(error: unknown): string {
  if (error instanceof AxiosError && error.response) {
    if (error.response.status === 409) {
      return (
        error.response.data.message || 'Email hoặc số căn cước đã được sử dụng.'
      )
    }
  }
  return getServerErrorMessage(error, 'Đăng ký thất bại. Vui lòng thử lại sau.')
}

export function UserAuthForm({ redirectTo }: UserAuthFormProps) {
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)
  const [step, setStep] = useState<1 | 2>(1)
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward')

  const form = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    mode: 'onTouched',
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

  const { mutate, isPending } = useMutation({
    mutationFn: (values: SignUpFormValues) =>
      registerApi({
        email: values.email,
        password: values.password,
        fullName: values.hoTen,
        phoneNumber: values.soDienThoai,
        dateOfBirth: values.ngaySinh,
        gender: values.gioiTinh,
        identityNumber: values.soCanCuoc,
      }),
    onSuccess: () => {
      toast.success('Đăng ký thành công. Vui lòng đăng nhập.')
      navigate({
        to: '/sign-in',
        search: { redirect: redirectTo },
        replace: true,
      })
    },
    onError: error => {
      if (isServerOrNetworkError(error)) {
        setServerError(null)
        toast.error(getSignUpErrorMessage(error))
        return
      }
      setServerError(getSignUpErrorMessage(error))
    },
  })

  async function handleNextStep() {
    setServerError(null)
    const valid = await form.trigger(STEP_FIELDS[1])
    if (!valid) return
    setDirection('forward')
    setStep(2)
  }

  function handlePrevStep() {
    setServerError(null)
    setDirection('backward')
    setStep(1)
  }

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
        {/* Animated 2-step circular stepper */}
        <div className='space-y-2 pb-2'>
          <div className='relative mx-auto w-44'>
            {/* Connecting track line sits cleanly behind circles (z-0) */}
            <div className='absolute top-1/2 right-8 left-8 z-0 h-0.5 -translate-y-1/2 rounded-full bg-muted'>
              <div
                className='h-full rounded-full bg-brand-strong transition-all duration-300 ease-out'
                style={{ width: step === 1 ? '0%' : '100%' }}
              />
            </div>

            {/* Sliding active blue circle */}
            <span
              aria-hidden='true'
              className={cn(
                'pointer-events-none absolute top-0 z-10 size-8 rounded-full bg-brand-strong shadow-xs transition-transform duration-300 ease-out',
                step === 1 ? 'translate-x-0' : 'translate-x-[calc(11rem-2rem)]'
              )}
            />

            <div className='relative z-20 flex items-center justify-between'>
              <button
                type='button'
                disabled={isPending}
                onClick={() => step === 2 && handlePrevStep()}
                aria-label='Bước 1: Thông tin tài khoản'
                aria-current={step === 1 ? 'step' : undefined}
                className={cn(
                  'flex size-8 items-center justify-center rounded-full text-xs font-semibold transition-colors duration-300',
                  step === 1
                    ? 'text-brand-foreground'
                    : 'cursor-pointer bg-brand-strong text-brand-foreground hover:bg-brand-strong-hover'
                )}
              >
                1
              </button>

              <span
                aria-label='Bước 2: Thông tin cá nhân'
                aria-current={step === 2 ? 'step' : undefined}
                className={cn(
                  'flex size-8 items-center justify-center rounded-full text-xs font-semibold transition-colors duration-300',
                  step === 2
                    ? 'text-brand-foreground'
                    : 'bg-muted text-muted-foreground'
                )}
              >
                2
              </span>
            </div>
          </div>

          <div className='overflow-hidden text-center'>
            <p
              key={`step-label-${step}`}
              className={cn(
                'animate-in text-xs font-medium text-brand-strong duration-300 fade-in-0',
                direction === 'forward'
                  ? 'slide-in-from-right-2'
                  : 'slide-in-from-left-2'
              )}
            >
              {step === 1
                ? 'Bước 1: Thông tin tài khoản'
                : 'Bước 2: Thông tin cá nhân'}
            </p>
          </div>
        </div>

        {serverError && (
          <Alert variant='destructive'>
            <AlertCircle className='size-4' />
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}

        <div
          key={step}
          className={cn(
            'grid animate-in gap-4 duration-300 fade-in-0',
            direction === 'forward'
              ? 'slide-in-from-right-4'
              : 'slide-in-from-left-4'
          )}
        >
          {step === 1 ? (
            <>
              <FormField
                control={form.control}
                name='email'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        type='email'
                        required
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
                    <FormLabel>Mật khẩu</FormLabel>
                    <FormControl>
                      <PasswordInput
                        required
                        autoComplete='new-password'
                        placeholder={`Ít nhất ${NEW_PASSWORD_MIN} ký tự`}
                        disabled={isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                    {password.length > 0 && <PasswordChecklist password={password} />}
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
                        required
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

              <Button
                type='button'
                onClick={handleNextStep}
                className='mt-1 w-full gap-2 bg-brand-strong text-brand-foreground hover:bg-brand-strong-hover'
              >
                Tiếp tục
                <ArrowRight className='size-4' />
              </Button>
            </>
          ) : (
            <>
              <FormField
                control={form.control}
                name='hoTen'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Họ tên</FormLabel>
                    <FormControl>
                      <Input
                        type='text'
                        required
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

              <div className='grid gap-4 sm:grid-cols-2'>
                <FormField
                  control={form.control}
                  name='soDienThoai'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Số điện thoại</FormLabel>
                      <FormControl>
                        <Input
                          type='tel'
                          required
                          autoComplete='tel'
                          placeholder='09xxxxxxxx'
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
                          required
                          min='1000-01-01'
                          max={todayInVietnam()}
                          disabled={isPending}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name='gioiTinh'
                render={({ field }) => (
                  <FormItem className='space-y-2'>
                    <FormLabel>Giới tính</FormLabel>
                    <FormControl>
                      <RadioGroup
                        required
                        onValueChange={field.onChange}
                        value={field.value ?? ''}
                        disabled={isPending}
                        className='flex flex-wrap items-center gap-4 pt-1'
                      >
                        {[
                          { value: 'NAM', label: 'Nam' },
                          { value: 'NU', label: 'Nữ' },
                          { value: 'KHAC', label: 'Khác' },
                        ].map(option => (
                          <FormItem
                            key={option.value}
                            className='flex items-center gap-2 space-y-0'
                          >
                            <FormControl>
                              <RadioGroupItem value={option.value} />
                            </FormControl>
                            <FormLabel className='cursor-pointer font-normal'>
                              {option.label}
                            </FormLabel>
                          </FormItem>
                        ))}
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='soCanCuoc'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Số CCCD</FormLabel>
                    <FormControl>
                      <Input
                        type='text'
                        required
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

              <div className='mt-1 flex items-center gap-2'>
                <Button
                  type='button'
                  variant='outline'
                  disabled={isPending}
                  onClick={handlePrevStep}
                  className='gap-2'
                >
                  <ArrowLeft className='size-4' />
                  Quay lại
                </Button>
                <Button
                  type='submit'
                  loading={isPending}
                  loadingText='Đang đăng ký...'
                  className='flex-1 bg-brand-strong text-brand-foreground hover:bg-brand-strong-hover'
                >
                  Đăng ký
                </Button>
              </div>
            </>
          )}
        </div>
      </form>
    </Form>
  )
}
