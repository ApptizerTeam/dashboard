import {
  useCallback,
  useRef,
  useState,
  type Dispatch,
  type DragEvent,
  type SetStateAction,
} from 'react'

interface Identifiable {
  id: string
}

export interface DragReorder {
  enabled: boolean
  handleProps: (id: string) => {
    disabled: boolean
    onPointerDown: () => void
    onPointerUp: () => void
  }
  itemProps: (id: string) => {
    draggable: boolean
    onDragStart: (event: DragEvent<HTMLElement>) => void
    onDragOver: (event: DragEvent<HTMLElement>) => void
    onDrop: (event: DragEvent<HTMLElement>) => void
    onDragEnd: () => void
  }
  isDragging: (id: string) => boolean
}

function place<T extends Identifiable>(
  items: T[],
  dragId: string,
  targetId: string,
  after: boolean
): T[] {
  const from = items.findIndex((item) => item.id === dragId)
  if (from === -1) return items

  const next = items.slice()
  const [moved] = next.splice(from, 1)
  const target = next.findIndex((item) => item.id === targetId)
  if (target === -1) return items

  next.splice(after ? target + 1 : target, 0, moved)
  return next.every((item, index) => item.id === items[index].id) ? items : next
}

/**
 * Reordena listas por arrastar. O arrasto só começa a partir da alça
 * (`handleProps`), para não competir com seleção de texto e cliques na linha.
 * `onCommit` recebe a ordem final apenas quando ela muda de fato.
 */
export function useDragReorder<T extends Identifiable>(
  setItems: Dispatch<SetStateAction<T[]>>,
  options: {
    enabled?: boolean
    onCommit?: (items: T[]) => void
    axis?: 'x' | 'y'
  } = {}
): DragReorder {
  const { enabled = true, onCommit, axis = 'y' } = options

  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [armedId, setArmedId] = useState<string | null>(null)
  const latest = useRef<T[] | null>(null)

  const finish = useCallback(() => {
    setDraggingId(null)
    setArmedId(null)
    if (latest.current) {
      onCommit?.(latest.current)
      latest.current = null
    }
  }, [onCommit])

  const handleProps = useCallback<DragReorder['handleProps']>(
    (id) => ({
      disabled: !enabled,
      onPointerDown: () => enabled && setArmedId(id),
      onPointerUp: () => setArmedId(null),
    }),
    [enabled]
  )

  const itemProps = useCallback<DragReorder['itemProps']>(
    (id) => ({
      draggable: enabled && armedId === id,
      onDragStart: (event) => {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', id)
        latest.current = null
        setDraggingId(id)
      },
      onDragOver: (event) => {
        if (!draggingId) return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
        if (draggingId === id) return

        const rect = event.currentTarget.getBoundingClientRect()
        const after =
          axis === 'x'
            ? event.clientX - rect.left > rect.width / 2
            : event.clientY - rect.top > rect.height / 2
        setItems((prev) => {
          const next = place(prev, draggingId, id, after)
          if (next !== prev) latest.current = next
          return next
        })
      },
      onDrop: (event) => {
        event.preventDefault()
        finish()
      },
      onDragEnd: finish,
    }),
    [armedId, axis, draggingId, enabled, finish, setItems]
  )

  const isDragging = useCallback((id: string) => draggingId === id, [draggingId])

  return { enabled, handleProps, itemProps, isDragging }
}
