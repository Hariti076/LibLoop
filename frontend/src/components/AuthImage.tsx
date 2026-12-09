import { useEffect, useState } from 'react'
import api from '@/lib/api'

export function AuthImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let objectUrl: string | null = null
    let cancelled = false
    api.get(src.replace(/^\/api/, ''), { responseType: 'blob' }).then((r) => {
      if (cancelled) return
      objectUrl = URL.createObjectURL(r.data)
      setUrl(objectUrl)
    }).catch(() => setUrl(null))
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [src])
  if (!url) return <div className={className} aria-label={alt} />
  return <img src={url} alt={alt} className={className} />
}
