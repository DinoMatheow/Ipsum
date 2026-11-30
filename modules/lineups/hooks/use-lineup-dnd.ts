import {
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  TouchSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { useLayoutEffect, useRef, useState } from 'react'
import type { CardBounds, LineupMode, Point } from '../types/lineup'

type DragOptions = {
  mode: LineupMode
  revision: string
  onStaleDrop: () => void
  onAssign: (slot: string, id: string) => void
  onBench: (id: string) => void
  onPlace: (id: string, point: Point, bounds: CardBounds) => void
}

export function useLineupDnd({
  mode,
  revision,
  onStaleDrop,
  onAssign,
  onBench,
  onPlace,
}: DragOptions) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const dragRevision = useRef<string | null>(null)
  const courtRef = useRef<HTMLDivElement>(null)
  const pitchCardRef = useRef<HTMLDivElement>(null)
  const [cardBounds, setCardBounds] = useState<CardBounds | null>(null)

  function measureCard(): CardBounds | null {
    const court = courtRef.current?.getBoundingClientRect()
    const card = pitchCardRef.current?.getBoundingClientRect()
    if (!court?.width || !court.height || !card?.width || !card.height)
      return null
    return {
      halfWidth: (card.width / court.width) * 50,
      halfHeight: (card.height / court.height) * 50,
    }
  }

  useLayoutEffect(() => {
    const court = courtRef.current
    const card = pitchCardRef.current
    if (!court || !card) return
    function measure() {
      const next = measureCard()
      setCardBounds((previous) =>
        previous?.halfWidth === next?.halfWidth &&
        previous?.halfHeight === next?.halfHeight
          ? previous
          : next,
      )
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(court)
    observer.observe(card)
    return () => observer.disconnect()
  }, [])

  function placeOnCourt(id: string, clientX: number, clientY: number) {
    const court = courtRef.current?.getBoundingClientRect()
    const bounds = measureCard()
    if (!court || !bounds) return
    onPlace(
      id,
      {
        x: ((clientX - court.left) / court.width) * 100,
        y: ((clientY - court.top) / court.height) * 100,
      },
      bounds,
    )
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 120, tolerance: 5 },
    }),
    useSensor(KeyboardSensor),
  )

  const collisionDetection: CollisionDetection = (args) => {
    if (mode === 'free') {
      const { left, top, width, height } = args.collisionRect
      return pointerWithin({
        ...args,
        pointerCoordinates: args.pointerCoordinates ?? {
          x: left + width / 2,
          y: top + height / 2,
        },
        droppableContainers: args.droppableContainers.filter(
          ({ id }) => id === 'court' || id === 'bench',
        ),
      })
    }
    return closestCenter(args)
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null)
    if (!over) return
    if (dragRevision.current !== revision) return onStaleDrop()
    const id = String(active.id)
    const target = String(over.id)
    if (target.startsWith('slot:')) onAssign(target.slice(5), id)
    if (target === 'bench') onBench(id)
    if (target !== 'court' || mode !== 'free') return

    const source = active.rect.current.translated
    if (source) {
      placeOnCourt(
        id,
        source.left + source.width / 2,
        source.top + source.height / 2,
      )
    }
  }

  return {
    activeId,
    courtRef,
    pitchCardRef,
    cardBounds,
    placeOnCourt,
    sensors,
    collisionDetection,
    onDragEnd,
    onDragStart: ({ active }: DragStartEvent) => {
      dragRevision.current = revision
      setActiveId(String(active.id))
    },
    onDragCancel: () => setActiveId(null),
  }
}
