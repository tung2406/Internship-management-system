import type { LucideIcon } from 'lucide-react'
import { PageLayout } from '@/components/layout/page-layout'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

type InternPreviewProps = {
  title: string
  heading: string
  icon: LucideIcon
  children: React.ReactNode
}

export function InternPreview({
  title,
  heading,
  icon: Icon,
  children,
}: InternPreviewProps) {
  return (
    <PageLayout
      title={title}
      description='Bạn đang xem dữ liệu mẫu. Trang này chưa kết nối với dữ liệu thực tập của bạn.'
    >
      <Card className='gap-2 shadow-none'>
        <CardHeader className='flex flex-wrap items-center justify-between gap-3'>
          <CardTitle className='flex items-center gap-2'>
            <Icon className='size-5 text-brand-strong' />
            {heading}
          </CardTitle>
          <Badge variant='secondary'>Chỉ xem</Badge>
        </CardHeader>
        <CardContent className='text-sm'>{children}</CardContent>
      </Card>
    </PageLayout>
  )
}
