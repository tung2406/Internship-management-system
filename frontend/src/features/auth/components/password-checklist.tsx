import { Check, Circle, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { PASSWORD_REQUIREMENTS } from '../password-requirements'

export function PasswordChecklist({ password }: { password: string }) {
  return (
    <ul className='space-y-1 pt-1 text-xs'>
      {PASSWORD_REQUIREMENTS.map(rule => {
        const passed = password.length > 0 && rule.test(password)
        const Icon = !password ? Circle : passed ? Check : X
        return (
          <li
            key={rule.label}
            className={cn(
              'flex items-center gap-1.5',
              passed ? 'text-green-600' : 'text-muted-foreground'
            )}
          >
            <Icon className='size-3.5 shrink-0' />
            {rule.label}
          </li>
        )
      })}
    </ul>
  )
}
