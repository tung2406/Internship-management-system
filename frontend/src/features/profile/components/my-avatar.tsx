import { useCallback, type ComponentProps } from 'react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
import { getProfileInitials, useMyAvatar, type ProfileResponse } from '../api'

type BlobImageProps = Omit<ComponentProps<'img'>, 'src' | 'ref'> & {
  file: Blob
}

export function BlobImage({ file, ...props }: BlobImageProps) {
  const attach = useCallback(
    (image: HTMLImageElement | null) => {
      if (!image) return
      const url = URL.createObjectURL(file)
      image.src = url
      return () => URL.revokeObjectURL(url)
    },
    [file]
  )

  return <img ref={attach} {...props} />
}

type MyAvatarProps = {
  profile?: ProfileResponse
  fallbackName?: string
  variant?: 'profile' | 'compact' | 'expanded'
}

export function MyAvatar({
  profile,
  fallbackName,
  variant = 'profile',
}: MyAvatarProps) {
  const { data, isError } = useMyAvatar(profile)
  const large = variant === 'profile'
  return (
    <Avatar
      className={cn(
        large && 'size-16 border-2 border-brand/25',
        variant === 'expanded' && 'rounded-lg'
      )}
    >
      {data && !isError && profile?.hasAvatar ? (
        <BlobImage
          file={data}
          alt='Ảnh đại diện'
          className='size-full object-cover'
        />
      ) : (
        <AvatarFallback
          className={cn(
            'rounded-none bg-brand/15 font-semibold text-brand-strong',
            large && 'text-lg font-bold'
          )}
        >
          {getProfileInitials(profile?.fullName || fallbackName)}
        </AvatarFallback>
      )}
    </Avatar>
  )
}
