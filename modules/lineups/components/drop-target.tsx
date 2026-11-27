import { useDroppable } from '@dnd-kit/core'
import type { ComponentPropsWithoutRef } from 'react'
export function DropTarget({
  id,
  children,
  className = '',
  ...props
}: ComponentPropsWithoutRef<'div'> & { id: string }) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <div
      {...props}
      ref={setNodeRef}
      className={className}
      data-drop-target={id}
      data-over={isOver || undefined}
    >
      {children}
    </div>
  )
}
