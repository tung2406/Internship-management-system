import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { Check } from 'lucide-react'
import { BrandLoader } from '@/components/ui/brand-loader'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all duration-150 outline-none shrink-0 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.96] active:duration-75 disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-busy:cursor-wait",
  {
    variants: {
      variant: {
        default:
          'bg-brand-strong text-brand-foreground shadow-xs hover:bg-brand-strong-hover active:bg-brand-strong-hover/90 disabled:hover:bg-brand-strong',
        destructive:
          'bg-red-600 text-white shadow-xs hover:bg-red-700 active:bg-red-800 focus-visible:ring-red-600 disabled:hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-500 dark:active:bg-red-700 dark:focus-visible:ring-red-500 dark:disabled:hover:bg-red-600',
        outline:
          'border bg-background shadow-xs hover:bg-accent active:bg-accent/80 disabled:hover:bg-background dark:bg-input/30 dark:border-input dark:hover:bg-input/50',
        secondary:
          'bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80 active:bg-secondary/70 disabled:hover:bg-secondary',
        ghost:
          'hover:bg-accent active:bg-accent/80 disabled:hover:bg-transparent dark:hover:bg-accent/50',
        link: 'text-primary underline-offset-4 hover:underline active:scale-100',
      },
      size: {
        default: 'h-9 px-4 py-2 has-[>svg]:px-3',
        sm: 'h-8 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5',
        lg: 'h-10 rounded-md px-6 has-[>svg]:px-4',
        icon: 'size-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

export interface ButtonProps
  extends React.ComponentProps<'button'>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  /** Đang xử lý API: tự động khóa double-click, giữ nguyên chiều rộng nút. */
  loading?: boolean
  /** Độ trễ hiện spinner (ms) để tránh nháy màn hình với tác vụ siêu nhanh. Mặc định: 150ms. */
  loadingDelayMs?: number
  /** Nhãn tùy chọn hiển thị cạnh spinner khi đang tải. */
  loadingText?: React.ReactNode
  /** Phản hồi thành công tại chỗ (icon dấu check). */
  success?: boolean
  /** Nhãn tùy chọn hiển thị khi thành công. */
  successText?: React.ReactNode
  /** Rung nhẹ 1 nhịp khi lỗi validate/API; vẫn giữ nút bấm lại được. */
  error?: boolean
}

function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  loadingDelayMs = 150,
  loadingText,
  success = false,
  successText,
  error = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const [spinnerReady, setSpinnerReady] = React.useState(false)

  React.useEffect(() => {
    if (!loading) return
    const delay = Math.max(0, loadingDelayMs)
    const timer = window.setTimeout(() => setSpinnerReady(true), delay)
    return () => {
      window.clearTimeout(timer)
      setSpinnerReady(false)
    }
  }, [loading, loadingDelayMs])

  const showSpinner = loading && (loadingDelayMs <= 0 || spinnerReady)

  const Comp = asChild ? Slot : 'button'
  const isDisabled = disabled || loading

  if (asChild) {
    return (
      <Comp
        data-slot='button'
        data-state={loading ? 'loading' : success ? 'success' : error ? 'error' : undefined}
        aria-busy={loading || undefined}
        aria-disabled={isDisabled || undefined}
        className={cn(
          buttonVariants({ variant, size }),
          error && 'animate-btn-shake',
          className
        )}
        {...props}
      >
        {children}
      </Comp>
    )
  }

  return (
    <Comp
      data-slot='button'
      data-state={loading ? 'loading' : success ? 'success' : error ? 'error' : undefined}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        buttonVariants({ variant, size }),
        showSpinner && 'disabled:opacity-85',
        success &&
          !loading &&
          'border-teal-600 bg-teal-600 text-white hover:bg-teal-600/90 dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950',
        error && 'animate-btn-shake',
        className
      )}
      {...props}
    >
      {showSpinner ? (
        loadingText ? (
          <>
            <BrandLoader decorative className='size-4' />
            <span>{loadingText}</span>
          </>
        ) : (
          <>
            <span className='inline-flex items-center gap-2 opacity-0' aria-hidden='true'>
              {children}
            </span>
            <BrandLoader decorative className='absolute size-4' />
          </>
        )
      ) : success ? (
        successText ? (
          <>
            <Check className='size-4' aria-hidden='true' />
            <span>{successText}</span>
          </>
        ) : (
          <>
            <span className='inline-flex items-center gap-2 opacity-0' aria-hidden='true'>
              {children}
            </span>
            <Check className='absolute size-4' aria-hidden='true' />
          </>
        )
      ) : (
        children
      )}
    </Comp>
  )
}

export { Button, buttonVariants }
