import { useEffect, useRef, type DOMAttributes } from 'react'

import type { FormatSelections } from './bulkFormTypes'

/**
 * Click and drag across the format rows: the row pressed decides the state,
 * the opposite of its own, and every row the drag crosses is set to it.
 */
export interface FormatDrag {
  checked: boolean
  moved: boolean
  origin: string
}

export const startFormatDrag = (
  origin: string,
  wasChecked: boolean
): FormatDrag => ({ checked: !wasChecked, moved: false, origin })

/**
 * The drag after the pointer enters `format`'s row, and the formats to set.
 * The pressed row is set too as soon as the drag leaves it: a plain click
 * toggles it instead.
 */
export const enterFormatDrag = (
  drag: FormatDrag,
  format: string
): { drag: FormatDrag; formats: string[] } =>
  format === drag.origin && !drag.moved
    ? { drag, formats: [] }
    : {
        drag: { ...drag, moved: true },
        formats: drag.moved ? [format] : [drag.origin, format]
      }

export type FormatDragHandlers = Pick<
  DOMAttributes<HTMLElement>,
  'onClickCapture' | 'onPointerDown' | 'onPointerEnter'
>

/**
 * Pointer handlers for each format row's checkbox. Mouse only: on touch a
 * drag scrolls the rail.
 */
export function useFormatDrag(
  selections: FormatSelections,
  onFormatCheckedChange: (format: string, checked: boolean) => void
): (format: string) => FormatDragHandlers {
  const drag = useRef<FormatDrag | null>(null)
  // A drag that ends over the row it started on would also click it.
  const swallowClick = useRef(false)

  useEffect(() => {
    const end = () => {
      drag.current = null
      // The click, if any, comes straight after the pointer is released.
      setTimeout(() => {
        swallowClick.current = false
      })
    }

    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    return () => {
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
    }
  }, [])

  return (format) => ({
    onClickCapture: (event) => {
      if (swallowClick.current) event.preventDefault()
    },
    onPointerDown: (event) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return
      drag.current = startFormatDrag(format, selections[format] !== undefined)
    },
    onPointerEnter: () => {
      if (!drag.current) return
      const next = enterFormatDrag(drag.current, format)

      drag.current = next.drag
      swallowClick.current = next.drag.moved
      // Only rows that change: re-checking a pair format would reset its
      // chosen orders.
      next.formats
        .filter(
          (value) => (selections[value] !== undefined) !== next.drag.checked
        )
        .forEach((value) => onFormatCheckedChange(value, next.drag.checked))
    }
  })
}
