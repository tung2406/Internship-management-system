import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import { Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  departmentError,
  departmentQueryKey,
  saveDepartment,
  type Department,
} from '../api'
import { isServerOrNetworkError } from '@/lib/handle-server-error'
import { internshipProgramsQueryKey } from '@/features/hr-programs/api'

const schema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập mã phòng ban.')
    .max(20, 'Mã tối đa 20 ký tự.'),
  name: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập tên phòng ban.')
    .max(150, 'Tên tối đa 150 ký tự.'),
  description: z.string().trim().max(500, 'Mô tả tối đa 500 ký tự.'),
})
type Values = z.infer<typeof schema>

export function DepartmentForm({
  department,
  onClose,
}: {
  department: Department | null
  onClose: () => void
}) {
  const client = useQueryClient()
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      code: department?.code ?? '',
      name: department?.name ?? '',
      description: department?.description ?? '',
    },
  })
  const save = useMutation({
    mutationFn: (values: Values) =>
      saveDepartment(
        { ...values, description: values.description || null },
        department?.id
      ),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: departmentQueryKey }),
        client.invalidateQueries({ queryKey: internshipProgramsQueryKey }),
      ])
      toast.success(department ? 'Đã cập nhật phòng ban.' : 'Đã tạo phòng ban.')
      onClose()
    },
    onError: (error: unknown) => {
      if (isServerOrNetworkError(error)) {
        toast.error(departmentError(error))
        return
      }
      if (error instanceof AxiosError) {
        const errors: unknown = error.response?.data?.errors
        if (errors && typeof errors === 'object') {
          const fieldErrors = errors as Record<string, unknown>
          for (const field of ['code', 'name'] as const) {
            const message = fieldErrors[field]
            if (typeof message === 'string') {
              form.setError(field, { message })
            }
          }
        }
      }
    },
  })
  return (
    <Dialog
      open
      onOpenChange={open => {
        if (!open && !save.isPending) onClose()
      }}
    >
      <DialogContent
        className='sm:max-w-lg'
        onEscapeKeyDown={event => {
          if (save.isPending) event.preventDefault()
        }}
        onInteractOutside={event => {
          if (save.isPending) event.preventDefault()
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {department ? 'Sửa phòng ban' : 'Thêm phòng ban'}
          </DialogTitle>
          <DialogDescription>
            Nhập thông tin phòng ban. Mã và tên phòng ban là bắt buộc.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(values => save.mutate(values))}
            className='space-y-4'
          >
            <fieldset disabled={save.isPending} className='space-y-4'>
              <FormField
                control={form.control}
                name='code'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mã phòng ban *</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        maxLength={20}
                        placeholder='Ví dụ IT'
                        autoComplete='off'
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='name'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tên phòng ban *</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        maxLength={150}
                        placeholder='Ví dụ Công nghệ thông tin'
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='description'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mô tả</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        maxLength={500}
                        rows={4}
                        placeholder='Nhập mô tả phòng ban'
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </fieldset>
            {save.isError && !isServerOrNetworkError(save.error) && (
              <Alert variant='destructive'>
                <AlertDescription>
                  {departmentError(save.error)}
                </AlertDescription>
              </Alert>
            )}
            <DialogFooter>
              <Button
                type='button'
                variant='outline'
                disabled={save.isPending}
                onClick={onClose}
              >
                Hủy
              </Button>
              <Button
                type='submit'
                disabled={save.isPending}
                className='bg-brand-strong text-brand-foreground hover:bg-brand-strong-hover'
              >
                {save.isPending && <Loader2 className='size-4 animate-spin' />}
                {department ? 'Lưu thay đổi' : 'Thêm phòng ban'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
