import { resolveMediaUrl } from '@/lib/api/asset-url'
import { cn } from '@/lib/utils'

interface AdminAvatarProps {
  name: string
  logoUrl?: string | null
  className?: string
}

export function AdminAvatar({ name, logoUrl, className }: AdminAvatarProps) {
  const imageUrl = resolveMediaUrl(logoUrl)
  const initial = name.trim().charAt(0).toUpperCase() || '?'

  return (
    <span
      className={cn(
        'inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/12 text-sm font-semibold text-primary',
        className,
      )}
    >
      {imageUrl ? <img src={imageUrl} alt={name} className="h-full w-full object-cover" /> : initial}
    </span>
  )
}
