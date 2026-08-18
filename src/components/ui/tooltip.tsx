import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export function Tooltip({
  content,
  children,
}: {
  content: string
  children: ReactNode
}) {
  const id = useId()
  const triggerRef = useRef<HTMLSpanElement>(null)
  const tooltipRef = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState({ top: 0, left: 0 })
  const hoverTimer = useRef<number | null>(null)

  function clearTimer() {
    if (hoverTimer.current) {
      window.clearTimeout(hoverTimer.current)
      hoverTimer.current = null
    }
  }

  function place() {
    const trigger = triggerRef.current
    const tooltip = tooltipRef.current
    if (!trigger || !tooltip) return

    const rect = trigger.getBoundingClientRect()
    const tip = tooltip.getBoundingClientRect()
    const gap = 8
    const pad = 8

    let left = rect.left + rect.width / 2 - tip.width / 2
    left = Math.min(Math.max(left, pad), window.innerWidth - tip.width - pad)

    let top = rect.top - tip.height - gap
    if (top < pad) {
      top = rect.bottom + gap
    }

    setCoords({ top, left })
  }

  function show() {
    clearTimer()
    hoverTimer.current = window.setTimeout(() => setOpen(true), 80)
  }

  function hide() {
    clearTimer()
    setOpen(false)
  }

  useLayoutEffect(() => {
    if (!open) return
    place()
  }, [open, content])

  useEffect(() => {
    if (!open) return
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [open])

  useEffect(() => () => clearTimer(), [])

  return (
    <span
      ref={triggerRef}
      className="inline-flex"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      {open &&
        createPortal(
          <span
            ref={tooltipRef}
            role="tooltip"
            id={id}
            style={{ top: coords.top, left: coords.left }}
            className="pointer-events-none fixed z-[80] max-w-[260px] rounded-md bg-zinc-900 px-2.5 py-1.5 text-xs leading-snug text-white shadow-lg"
          >
            {content}
          </span>,
          document.body
        )}
    </span>
  )
}
