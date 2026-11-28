import { describe, expect, it } from 'vitest'

import {
  byCollapse,
  isCollapsedNow,
  sidebarCollapse,
  sidebarToggle
} from './useSidebarState'

describe('sidebarCollapse', () => {
  it('follows the saved preference on pages without a rail', () => {
    expect(sidebarCollapse('expanded', false, false)).toBe(false)
    expect(sidebarCollapse('collapsed', false, false)).toBe(true)
  })

  it('collapses below xl on rail pages until the user expands it', () => {
    expect(sidebarCollapse('expanded', true, false)).toBe('belowXl')
    expect(sidebarCollapse('expanded', true, true)).toBe(false)
    // A saved collapsed preference always wins.
    expect(sidebarCollapse('collapsed', true, false)).toBe(true)
  })
})

describe('byCollapse', () => {
  it('resolves the automatic collapse in CSS', () => {
    expect(byCollapse('belowXl', '68px', '248px')).toEqual({
      base: '68px',
      xl: '248px'
    })
    expect(byCollapse(true, '68px', '248px')).toBe('68px')
    expect(byCollapse(false, '68px', '248px')).toBe('248px')
  })

  it('reads the automatic collapse against the viewport', () => {
    expect(isCollapsedNow('belowXl', false)).toBe(true)
    expect(isCollapsedNow('belowXl', true)).toBe(false)
    expect(isCollapsedNow(true, true)).toBe(true)
  })
})

describe('sidebarToggle', () => {
  it('saves the preference on ordinary pages', () => {
    expect(
      sidebarToggle({
        autoApplies: false,
        collapsedNow: false,
        keepExpanded: false,
        state: 'expanded'
      })
    ).toEqual({ keepExpanded: false, save: 'collapsed' })
    expect(
      sidebarToggle({
        autoApplies: false,
        collapsedNow: true,
        keepExpanded: false,
        state: 'collapsed'
      })
    ).toEqual({ keepExpanded: false, save: 'expanded' })
  })

  it('expands an auto-collapsed sidebar for the visit without saving', () => {
    const expanded = sidebarToggle({
      autoApplies: true,
      collapsedNow: true,
      keepExpanded: false,
      state: 'expanded'
    })

    expect(expanded).toEqual({ keepExpanded: true })
    // Collapsing again returns to the automatic rail, still unsaved.
    expect(
      sidebarToggle({
        autoApplies: true,
        collapsedNow: false,
        keepExpanded: true,
        state: 'expanded'
      })
    ).toEqual({ keepExpanded: false })
  })

  it('saves an explicit expand of a saved collapsed sidebar', () => {
    expect(
      sidebarToggle({
        autoApplies: true,
        collapsedNow: true,
        keepExpanded: false,
        state: 'collapsed'
      })
    ).toEqual({ keepExpanded: true, save: 'expanded' })
  })

  it('saves a collapse made at xl on a rail page', () => {
    expect(
      sidebarToggle({
        autoApplies: false,
        collapsedNow: false,
        keepExpanded: false,
        state: 'expanded'
      })
    ).toEqual({ keepExpanded: false, save: 'collapsed' })
  })
})
