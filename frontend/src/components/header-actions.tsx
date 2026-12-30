import { Bell, HelpCircle, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'

const SAMPLE_NOTIFICATIONS = [
  {
    id: 'n1',
    title: 'Báo cáo tuần 4 đã được duyệt',
    time: '15 phút trước',
  },
  {
    id: 'n2',
    title: 'Lịch họp 1-1 với Mentor vào 14:00 thứ 6',
    time: '2 giờ trước',
  },
  {
    id: 'n3',
    title: 'Cập nhật tài liệu hướng dẫn Sprint 3',
    time: 'Hôm qua',
  },
]

const SAMPLE_MESSAGES = [
  {
    id: 'm1',
    from: 'Mentor Trần Quang Huy',
    preview: 'Em xem lại phần empty state của bảng task nhé.',
    time: '1 giờ trước',
  },
  {
    id: 'm2',
    from: 'Bộ phận HR',
    preview: 'Xác nhận lịch phỏng vấn vòng 2 đợt Q1/2027.',
    time: 'Hôm qua',
  },
]

export function HeaderActions() {
  return (
    <div className='flex h-10 items-center gap-0.5 rounded-lg border bg-muted/30 px-1'>
      {/* Thông báo */}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant='ghost'
            size='icon'
            aria-label='Thông báo'
            title='Thông báo'
            className='relative size-8 rounded-md'
          >
            <Bell className='size-4' />
            <span
              aria-hidden='true'
              className='absolute end-1.5 top-1.5 size-2 rounded-full bg-brand'
            />
          </Button>
        </PopoverTrigger>
        <PopoverContent align='end' className='w-72 p-0'>
          <div className='px-3.5 py-2.5 text-sm font-semibold'>Thông báo</div>
          <Separator />
          <div className='divide-y'>
            {SAMPLE_NOTIFICATIONS.map(item => (
              <div key={item.id} className='px-3.5 py-2.5 text-xs'>
                <p className='font-medium text-foreground'>{item.title}</p>
                <p className='mt-0.5 text-muted-foreground'>{item.time}</p>
              </div>
            ))}
          </div>
        </PopoverContent>
      </Popover>

      {/* Trung tâm hỗ trợ */}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant='ghost'
            size='icon'
            aria-label='Trung tâm hỗ trợ'
            title='Trung tâm hỗ trợ'
            className='size-8 rounded-md'
          >
            <HelpCircle className='size-4' />
          </Button>
        </PopoverTrigger>
        <PopoverContent align='end' className='w-64 p-0'>
          <div className='px-3.5 py-2.5 text-sm font-semibold'>
            Trung tâm hỗ trợ
          </div>
          <Separator />
          <div className='space-y-1 p-1.5 text-xs'>
            <button
              type='button'
              className='flex w-full rounded-md px-2.5 py-2 text-start transition-colors hover:bg-muted'
            >
              Hướng dẫn sử dụng hệ thống
            </button>
            <button
              type='button'
              className='flex w-full rounded-md px-2.5 py-2 text-start transition-colors hover:bg-muted'
            >
              Câu hỏi thường gặp (FAQ)
            </button>
            <button
              type='button'
              className='flex w-full rounded-md px-2.5 py-2 text-start transition-colors hover:bg-muted'
            >
              Liên hệ bộ phận hỗ trợ
            </button>
          </div>
        </PopoverContent>
      </Popover>

      {/* Thư */}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant='ghost'
            size='icon'
            aria-label='Hộp thư'
            title='Thư'
            className='relative size-8 rounded-md'
          >
            <Mail className='size-4' />
            <span
              aria-hidden='true'
              className='absolute end-1.5 top-1.5 size-2 rounded-full bg-brand'
            />
          </Button>
        </PopoverTrigger>
        <PopoverContent align='end' className='w-72 p-0'>
          <div className='px-3.5 py-2.5 text-sm font-semibold'>Hộp thư</div>
          <Separator />
          <div className='divide-y'>
            {SAMPLE_MESSAGES.map(msg => (
              <div key={msg.id} className='px-3.5 py-2.5 text-xs'>
                <div className='flex items-center justify-between gap-2'>
                  <p className='font-medium text-foreground'>{msg.from}</p>
                  <span className='shrink-0 text-[11px] text-muted-foreground'>
                    {msg.time}
                  </span>
                </div>
                <p className='mt-0.5 truncate text-muted-foreground'>
                  {msg.preview}
                </p>
              </div>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
