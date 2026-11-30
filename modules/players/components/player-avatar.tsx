import { useState, type ReactNode } from 'react'

export function PlayerAvatar({
  src,
  className,
  fallback,
}: {
  src: string
  className: string
  fallback: ReactNode
}) {
  const [failedSrc, setFailedSrc] = useState('')
  if (!src || failedSrc === src) return fallback

  return (
    <img
      src={src}
      alt=""
      className={className}
      draggable={false}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
    />
  )
}
