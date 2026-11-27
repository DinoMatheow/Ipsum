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
import { useRef, useState } from 'react'
import type { LineupMode, Point } from '../types/lineup'

type DragOptions = {
  mode: LineupMode
  onAssign: (slot: string, id: string) => void
  onBench: (id: string) => void
  onPlace: (
    id: string,
    point: Point,
    halfWidth: number,
    halfHeight: number,
  ) => void
}

export function useLineupDnd({
  mode,
  onAssign,
  onBench,
  onPlace,
}: DragOptions) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const courtRef = useRef<HTMLDivElement>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 120, tolerance: 5 },
    }),
    useSensor(KeyboardSensor),
  )

  const collisionDetection: CollisionDetection = (args) => {
    if (mode === 'free') {
      const hits = pointerWithin(args).filter((hit) => hit.id === 'court')
      if (hits.length) return hits
    }
    return closestCenter(args)
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null)
    if (!over) return
    const id = String(active.id)
    const target = String(over.id)
    if (target.startsWith('slot:')) onAssign(target.slice(5), id)
    if (target === 'bench') onBench(id)
    if (target !== 'court' || mode !== 'free') return

    const rect = courtRef.current?.getBoundingClientRect()
    const source = active.rect.current.translated
    if (!rect?.width || !rect.height || !source) return
    const halfWidth = (source.width / rect.width) * 50
    const halfHeight = (source.height / rect.height) * 50
    const x = Math.max(
      halfWidth,
      Math.min(
        100 - halfWidth,
        ((source.left + source.width / 2 - rect.left) / rect.width) * 100,
      ),
    )
    const y = Math.max(
      halfHeight,
      Math.min(
        100 - halfHeight,
        ((source.top + source.height / 2 - rect.top) / rect.height) * 100,
      ),
    )
    onPlace(id, { x, y }, halfWidth, halfHeight)
  }

  return {
    activeId,
    courtRef,
    sensors,
    collisionDetection,
    onDragEnd,
    onDragStart: ({ active }: DragStartEvent) => setActiveId(String(active.id)),
    onDragCancel: () => setActiveId(null),
  }
}
