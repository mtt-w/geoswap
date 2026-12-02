import { useState, useSyncExternalStore } from 'react'
import {
  serializeSidebarCookie,
  type SidebarState
} from '@/lib/sidebarPreference'

export const expandedSidebarWidth = '232px'
export const collapsedSidebarWidth = '56px'

/**
 * Whether the sidebar is collapsed. 'belowXl' collapses it below the xl
 * breakpoint and expands it from xl, resolved in CSS so the server render and
 * first paint already match the viewport.
 */
export type SidebarCollapse = boolean | 'belowXl'

// The theme's xl breakpoint (80em).
const xlQuery = '(min-width: 80em)'

// Saved so the server renders the next page at the same width.
const saveSidebarCookie = (state: SidebarState) => {
  document.cookie = serializeSidebarCookie(state)
}

const subscribeToXl = (onChange: () => void) => {
  const query = window.matchMedia(xlQuery)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/**
 * Whether the viewport is at least xl. Only for behaviour that is not
 * painted (tooltips, ARIA, menu placement): the server snapshot is false, so
 * anything visual must use responsive styles instead.
 */
export const useIsXl = () =>
  useSyncExternalStore(
    subscribeToXl,
    () => window.matchMedia(xlQuery).matches,
    () => false
  )

/** Whether a collapse value is collapsed right now, for unpainted behaviour. */
export const isCollapsedNow = (collapse: SidebarCollapse, isXl: boolean) =>
  collapse === 'belowXl' ? !isXl : collapse

/** A value that differs between the collapsed rail and the full sidebar. */
export const byCollapse = <T>(
  collapse: SidebarCollapse,
  collapsed: T,
  expanded: T
) =>
  collapse === 'belowXl'
    ? { base: collapsed, xl: expanded }
    : collapse
      ? collapsed
      : expanded

interface SidebarOptions {
  /**
   * Collapse below xl to leave room for a page's right-hand rail. This never
   * writes the cookie; expanding it again holds for the rest of the visit.
   */
  autoCollapseBelowXl?: boolean
}

/** The collapse value for a saved preference and this visit's override. */
export const sidebarCollapse = (
  state: SidebarState,
  autoCollapseBelowXl: boolean,
  keepExpanded: boolean
): SidebarCollapse =>
  state === 'collapsed'
    ? true
    : autoCollapseBelowXl && !keepExpanded
      ? 'belowXl'
      : false

/**
 * What a toggle click changes. `save` is a new cookie preference (only for an
 * explicit choice); `keepExpanded` is the visit-only override of the
 * automatic below-xl collapse.
 */
export function sidebarToggle({
  autoApplies,
  collapsedNow,
  keepExpanded,
  state
}: {
  /** The page auto-collapses and the viewport is below xl. */
  autoApplies: boolean
  collapsedNow: boolean
  keepExpanded: boolean
  state: SidebarState
}): { keepExpanded: boolean; save?: SidebarState } {
  if (collapsedNow) {
    return {
      keepExpanded: keepExpanded || autoApplies,
      ...(state === 'collapsed' ? { save: 'expanded' as const } : {})
    }
  }

  // Back to the automatic rail; the saved preference is untouched.
  if (autoApplies && keepExpanded) return { keepExpanded: false }

  return { keepExpanded, save: 'collapsed' }
}

// Desktop sidebar collapse state, seeded from the loader's cookie value so
// the server renders the same width, and saved back to the cookie when the
// user changes their preference.
export const useSidebarState = (
  initial: SidebarState = 'expanded',
  { autoCollapseBelowXl = false }: SidebarOptions = {}
) => {
  const [state, setState] = useState(initial)
  // Set when the user expands an auto-collapsed sidebar during this visit.
  const [keepExpanded, setKeepExpanded] = useState(false)
  const isXl = useIsXl()
  const collapse = sidebarCollapse(state, autoCollapseBelowXl, keepExpanded)

  const toggle = () => {
    const next = sidebarToggle({
      autoApplies: autoCollapseBelowXl && !window.matchMedia(xlQuery).matches,
      collapsedNow: isCollapsedNow(collapse, isXl),
      keepExpanded,
      state
    })

    if (next.save) {
      saveSidebarCookie(next.save)
      setState(next.save)
    }
    setKeepExpanded(next.keepExpanded)
  }

  return {
    collapse,
    toggle,
    width: byCollapse(collapse, collapsedSidebarWidth, expandedSidebarWidth)
  }
}
