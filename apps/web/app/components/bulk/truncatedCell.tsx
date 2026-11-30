import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type PointerEvent,
  type Ref
} from 'react'
import { Portal, Tooltip } from '@chakra-ui/react'

/** The full text of a cell its ellipsis cuts off, or null if it all shows. */
export const truncatedText = (cell: {
  clientWidth: number
  scrollWidth: number
  textContent: string | null
}) =>
  cell.scrollWidth > cell.clientWidth && cell.textContent
    ? cell.textContent
    : null

const openDelay = 300

interface HoveredCell {
  cell: HTMLElement
  // Each hover gets a fresh tooltip, positioned against its own cell.
  id: number
  text: string
}

type ShowCell = (hovered: HoveredCell | null) => void

// Holds the hover itself, so opening it re-renders only the tooltip, never
// the table's cells.
const CellTooltip = ({ ref }: { ref: Ref<ShowCell> }) => {
  const [hovered, setHovered] = useState<HoveredCell | null>(null)

  useImperativeHandle(ref, () => setHovered, [])

  if (!hovered) return null

  return (
    <Tooltip.Root
      key={hovered.id}
      open
      positioning={{
        getAnchorElement: () => hovered.cell,
        placement: 'top'
      }}
    >
      <Portal>
        <Tooltip.Positioner>
          <Tooltip.Content
            maxWidth='24rem'
            fontFamily='mono'
            wordBreak='break-word'
          >
            {hovered.text}
          </Tooltip.Content>
        </Tooltip.Positioner>
      </Portal>
    </Tooltip.Root>
  )
}

/**
 * One tooltip for the whole table, rather than one per cell: hovering a cell
 * whose value is cut off shows its full value. Spread `bodyProps` on the
 * table body (cells carry `data-value`) and render `tooltip` anywhere.
 */
export function useTruncatedCellTooltip() {
  const show = useRef<ShowCell>(null)
  const current = useRef<HTMLElement | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const hoverId = useRef(0)

  useEffect(() => () => clearTimeout(timer.current), [])

  const hide = () => {
    clearTimeout(timer.current)
    current.current = null
    show.current?.(null)
  }

  const onPointerOver = (event: PointerEvent<HTMLElement>) => {
    const cell = (event.target as HTMLElement).closest<HTMLElement>(
      'td[data-value]'
    )

    if (cell === current.current) return
    hide()

    const text = cell ? truncatedText(cell) : null
    if (!cell || !text) return

    current.current = cell
    timer.current = setTimeout(() => {
      hoverId.current += 1
      show.current?.({ cell, id: hoverId.current, text })
    }, openDelay)
  }

  return {
    bodyProps: { onPointerLeave: hide, onPointerOver },
    tooltip: <CellTooltip ref={show} />
  }
}
