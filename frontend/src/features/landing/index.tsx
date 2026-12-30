import { Link } from '@tanstack/react-router'
import {
  ArrowRight,
  Code2,
  Server,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react'
import { Main } from '@/components/layout/main'
import { ThemeSwitch } from '@/components/theme-switch'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

const PROGRAMS = [
  {
    title: 'Frontend (React / TS)',
    desc: 'Xây dựng giao diện hiện đại với React 19, Tailwind CSS và chuẩn hóa quy trình review code cùng Mentor.',
    duration: '12 tuần',
    icon: Code2,
  },
  {
    title: 'Backend (Node / NestJS)',
    desc: 'Thiết kế API RESTful, làm việc với MySQL/TypeORM, xác thực phân quyền và triển khai thực tế.',
    duration: '12 tuần',
    icon: Server,
  },
  {
    title: 'QA & Kiểm thử phần mềm',
    desc: 'Viết test plan, kiểm thử chức năng/hồi quy và đảm bảo chất lượng sản phẩm trước mỗi sprint.',
    duration: '12 tuần',
    icon: ShieldCheck,
  },
]

export function LandingPage() {
  return (
    <div className='flex min-h-svh flex-col bg-background text-foreground'>
      {/* Top White Section (Header + Hero) */}
      <div className='relative overflow-x-clip bg-background'>
        <header className='sticky top-0 z-40 border-b border-border/60 bg-background/90 backdrop-blur-sm'>
          <div className='mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6'>
            <div className='flex items-center'>
              <img
                src='/images/Simp_Edunera_Logo_256.svg'
                alt='Edunera'
                className='h-9 w-auto object-contain dark:hidden'
              />
              <img
                src='/images/Simp_Edunera_Logo_256_White.svg'
                alt='Edunera'
                className='hidden h-9 w-auto object-contain dark:block'
              />
            </div>

            <div className='flex items-center gap-2'>
              <ThemeSwitch />
              <Button variant='ghost' className='hidden sm:inline-flex' asChild>
                <Link to='/sign-in'>Đăng nhập</Link>
              </Button>
              <Button
                className='bg-[#0099ff] text-white hover:bg-[#0082d9] dark:bg-[#0088e6] dark:hover:bg-[#0073c4]'
                asChild
              >
                <Link to='/sign-up'>Đăng ký</Link>
              </Button>
            </div>
          </div>
        </header>

        <section
          id='hero'
          className='mx-auto grid max-w-6xl items-end gap-8 px-4 pt-12 sm:px-6 lg:grid-cols-12 lg:pt-14'
        >
          {/* Left Copy Column */}
          <div className='relative z-10 pb-16 lg:col-span-6 lg:pb-24'>
            <h1 className='text-4xl font-bold tracking-tight text-foreground sm:text-5xl sm:leading-[1.15]'>
              Chọn Lộ Trình Thực Tập
              <span className='block text-[#0099ff]'>Tốt Nhất Cho Bạn</span>
            </h1>

            <p className='mt-5 max-w-md text-base leading-relaxed text-muted-foreground'>
              Nền tảng quản lý thực tập sinh Edunera kết nối trực tiếp sinh
              viên, Mentor và doanh nghiệp với quy trình minh bạch, bài bản.
            </p>

            <div className='relative mt-8 flex flex-wrap items-center gap-4'>
              <Button
                size='lg'
                className='h-11 gap-2 rounded-lg bg-[#0099ff] px-6 font-semibold text-white shadow-sm hover:bg-[#0082d9]'
                asChild
              >
                <a href='#chuong-trinh'>
                  Khám phá chương trình
                  <ArrowRight className='size-4' />
                </a>
              </Button>

              {/* Hand-drawn curved arrow pointing toward the CTA button */}
              <svg
                aria-hidden='true'
                viewBox='0 0 120 70'
                fill='none'
                className='hidden h-14 w-24 text-foreground/80 sm:block'
              >
                <path
                  d='M108 58C82 60 58 46 58 32C58 20 70 18 72 28C74 40 48 40 12 24'
                  stroke='currentColor'
                  strokeWidth='2.2'
                  strokeLinecap='round'
                  strokeLinejoin='round'
                />
                <path
                  d='M21 17L10 24L18 33'
                  stroke='currentColor'
                  strokeWidth='2.2'
                  strokeLinecap='round'
                  strokeLinejoin='round'
                />
              </svg>
            </div>

            <div className='mt-8 space-y-1.5'>
              <div className='flex items-center gap-1 text-[#0099ff]'>
                {Array.from({ length: 5 }, (_, idx) => (
                  <Star
                    key={idx}
                    className='size-5 fill-[#0099ff] text-[#0099ff]'
                  />
                ))}
              </div>
              <p className='text-sm text-muted-foreground'>
                <strong className='font-semibold text-foreground'>
                  Đánh giá 4.9/5
                </strong>{' '}
                - từ hơn 1.200 lượt nhận xét
              </p>
            </div>
          </div>

          {/* Right Enlarged Cutout Image Column (tucks behind blue slanted divider) */}
          <div className='relative z-0 flex justify-center lg:col-span-6 lg:justify-end'>
            <img
              src='/images/hero-mentor.png'
              alt='Cố vấn thực tập Edunera'
              className='pointer-events-none -mb-12 h-[420px] w-auto max-w-none object-contain object-bottom select-none sm:-mb-16 sm:h-[520px] lg:-mb-20 lg:h-[580px]'
            />
            <div className='absolute bottom-48 start-2 z-20 -rotate-3 sm:bottom-56 sm:start-4 lg:bottom-60 lg:-start-6'>
              {/* Highlight rays */}
              <svg
                aria-hidden='true'
                viewBox='0 0 40 40'
                fill='none'
                className='pointer-events-none absolute -top-7 -start-6 size-11 text-[#0099ff]'
              >
                <path
                  d='M20 3V16M6 12L14 19M3 28H14'
                  stroke='currentColor'
                  strokeWidth='3.5'
                  strokeLinecap='round'
                />
              </svg>
              <svg
                aria-hidden='true'
                viewBox='0 0 40 40'
                fill='none'
                className='pointer-events-none absolute -end-6 -bottom-6 size-10 text-[#0099ff]'
              >
                <path
                  d='M20 24V37M26 20L34 27M26 11H37'
                  stroke='currentColor'
                  strokeWidth='3.5'
                  strokeLinecap='round'
                />
              </svg>

              <div className='flex max-w-[320px] items-center gap-3 rounded-2xl border-2 border-[#0099ff] bg-card px-5 py-4 text-base leading-snug font-bold text-foreground shadow-[0_12px_32px_rgba(0,153,255,0.28)] sm:text-lg'>
                <span className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#0099ff] text-white shadow-sm'>
                  <Sparkles className='size-5' />
                </span>
                <span>Shark Hưng đã học, còn bạn thì sao?</span>
              </div>
            </div>
          </div>
        </section>

        {/* Subtle diagonal transition divider overlapping the bottom of the hero image */}
        <svg
          aria-hidden='true'
          viewBox='0 0 1440 56'
          preserveAspectRatio='none'
          className='relative z-10 block h-10 w-full text-[#0099ff] sm:h-14 dark:text-[#006bb3]'
        >
          <path d='M0 8L1440 48V56H0V8Z' fill='currentColor' />
        </svg>
      </div>

      {/* Lower #09f Blue Section (swapped from white) */}
      <Main
        fluid
        className='relative z-10 flex-1 bg-[#0099ff] px-0 pt-14 pb-20 text-white dark:bg-[#006bb3]'
      >
        <div className='mx-auto max-w-6xl px-4 sm:px-6'>
          {/* Two-column editorial intro */}
          <section
            id='gioi-thieu'
            className='grid scroll-mt-24 items-start gap-8 md:grid-cols-12'
          >
            <h2 className='text-3xl font-bold tracking-tight sm:text-4xl md:col-span-5'>
              Giải pháp tối ưu
              <span className='block'>Quản lý Thực tập</span>
            </h2>
            <p className='text-sm leading-relaxed text-white/90 sm:text-base md:col-span-7'>
              Chúng tôi xây dựng hệ thống thực tập bài bản được thiết kế bởi đội
              ngũ kỹ sư và giảng viên giàu kinh nghiệm. Với lộ trình cập nhật,
              theo dõi nhiệm vụ trực quan, báo cáo tuần định kỳ và đánh giá 1-1
              từ Mentor, sinh viên sẽ được trang bị đầy đủ kỹ năng để sẵn sàng
              bước vào môi trường doanh nghiệp.
            </p>
          </section>

          {/* Centered Programs Heading with decorative sparkles */}
          <section id='chuong-trinh' className='mt-20 scroll-mt-24'>
            <div className='relative mx-auto mb-10 flex max-w-xl items-center justify-center gap-4 text-center'>
              <Sparkles className='size-6 shrink-0 text-white/80' />
              <h2 className='text-3xl font-bold tracking-tight sm:text-4xl'>
                Chương trình dành cho bạn
              </h2>
              <Sparkles className='size-6 shrink-0 text-white/80' />
            </div>

            <div className='grid gap-6 md:grid-cols-3'>
              {PROGRAMS.map(program => {
                const Icon = program.icon
                return (
                  <Card
                    key={program.title}
                    className='rounded-2xl border-white/20 bg-white text-slate-900 shadow-md dark:bg-card dark:text-card-foreground'
                  >
                    <CardContent className='flex h-full flex-col justify-between p-6'>
                      <div>
                        <div className='mb-4 flex size-11 items-center justify-center rounded-xl bg-[#0099ff]/15 text-[#0099ff]'>
                          <Icon className='size-5' />
                        </div>
                        <h3 className='text-lg font-bold tracking-tight'>
                          {program.title}
                        </h3>
                        <p className='mt-2 text-sm leading-relaxed text-muted-foreground'>
                          {program.desc}
                        </p>
                      </div>
                      <div className='mt-6 flex items-center justify-between border-t pt-4 text-xs font-medium'>
                        <span className='text-muted-foreground'>
                          Thời lượng: {program.duration}
                        </span>
                        <span className='text-[#0099ff]'>Xem chi tiết →</span>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </section>
        </div>
      </Main>

      <footer className='border-t bg-background text-foreground'>
        <div className='mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4'>
          <div className='space-y-3'>
            <img
              src='/images/Simp_Edunera_Logo_256.svg'
              alt='Edunera'
              className='h-8 w-auto object-contain dark:hidden'
            />
            <img
              src='/images/Simp_Edunera_Logo_256_White.svg'
              alt='Edunera'
              className='hidden h-8 w-auto object-contain dark:block'
            />
            <p className='text-xs leading-relaxed text-muted-foreground'>
              Nền tảng quản lý chương trình thực tập, đánh giá năng lực và kết
              nối sinh viên với doanh nghiệp.
            </p>
          </div>

          <div>
            <h3 className='mb-3 text-xs font-semibold tracking-wider uppercase'>
              Chương trình
            </h3>
            <ul className='space-y-2 text-xs text-muted-foreground'>
              <li>
                <a
                  href='#chuong-trinh'
                  className='transition-colors hover:text-[#0099ff]'
                >
                  Frontend (React / TS)
                </a>
              </li>
              <li>
                <a
                  href='#chuong-trinh'
                  className='transition-colors hover:text-[#0099ff]'
                >
                  Backend (Node / NestJS)
                </a>
              </li>
              <li>
                <a
                  href='#chuong-trinh'
                  className='transition-colors hover:text-[#0099ff]'
                >
                  QA &amp; Kiểm thử phần mềm
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className='mb-3 text-xs font-semibold tracking-wider uppercase'>
              Hệ thống
            </h3>
            <ul className='space-y-2 text-xs text-muted-foreground'>
              <li>
                <a
                  href='#gioi-thieu'
                  className='transition-colors hover:text-[#0099ff]'
                >
                  Giới thiệu Edunera
                </a>
              </li>
              <li>
                <a
                  href='#hero'
                  className='transition-colors hover:text-[#0099ff]'
                >
                  Đánh giá học viên
                </a>
              </li>
              <li>Quy chế bảo mật dữ liệu</li>
            </ul>
          </div>

          <div>
            <h3 className='mb-3 text-xs font-semibold tracking-wider uppercase'>
              Liên hệ
            </h3>
            <ul className='space-y-2 text-xs text-muted-foreground'>
              <li>Email: hr@edunera.edu.vn</li>
              <li>Hà Nội, Việt Nam</li>
              <li>Thứ 2 – Thứ 6 (08:30 – 17:30)</li>
            </ul>
          </div>
        </div>

        <div className='border-t py-4 text-center text-xs text-muted-foreground'>
          © 2027 Edunera – Just Learn. All rights reserved.
        </div>
      </footer>
    </div>
  )
}
