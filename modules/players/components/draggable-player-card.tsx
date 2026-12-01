import { useDraggable } from '@dnd-kit/core'
import { PlayerCard, type PlayerCardProps } from './player-card'

type DraggablePlayerCardProps = Omit<PlayerCardProps, 'variant'> & {
  variant: 'pitch' | 'bench'
  onClick: () => void
  onDoubleClick: () => void
}

export function DraggablePlayerCard({
  onClick,
  onDoubleClick,
  ...card
}: DraggablePlayerCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: card.player.id,
      data: { playerId: card.player.id },
    })

  return (
    <PlayerCard
      {...card}
      render={(className, label, content) => (
        <button
          type="button"
          ref={setNodeRef}
          {...attributes}
          {...listeners}
          aria-label={label}
          onClick={onClick}
          onDoubleClick={onDoubleClick}
          className={`${className} touch-none cursor-grab active:cursor-grabbing data-[dragging]:opacity-[.28]`}
          data-dragging={isDragging || undefined}
          style={
            transform
              ? {
                  transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
                }
              : undefined
          }
        >
          {content}
        </button>
      )}
    />
  )
}
