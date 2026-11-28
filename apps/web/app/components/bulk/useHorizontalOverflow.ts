import { useEffect, useRef, useState } from 'react'

/**
 * Whether the element's content is wider than the element, kept current as
 * either the element or its content resizes. `contentKey` changes whenever
 * the rendered content is swapped (another output, page, or column set).
 */
export const useHorizontalOverflow = <T extends HTMLElement>(
  contentKey: unknown
) => {
  const ref = useRef<T>(null)
  const [overflowing, setOverflowing] = useState(false)

  useEffect(() => {
    const element = ref.current

    if (!element) return

    const measure = () =>
      setOverflowing(element.scrollWidth > element.clientWidth + 1)
    const observer = new ResizeObserver(measure)

    observer.observe(element)
    if (element.firstElementChild) observer.observe(element.firstElementChild)
    measure()

    return () => observer.disconnect()
  }, [contentKey])

  return { ref, overflowing }
}
