import { describe, expect, it } from 'vitest'

import {
  parseSidebarCookie,
  serializeSidebarCookie,
  sidebarCookieName
} from './sidebarPreference'

describe('parseSidebarCookie', () => {
  it('defaults to expanded without a cookie header', () => {
    expect(parseSidebarCookie(null)).toBe('expanded')
    expect(parseSidebarCookie('')).toBe('expanded')
  })

  it('reads a collapsed preference among other cookies', () => {
    expect(
      parseSidebarCookie(
        `better-auth.session_token=abc=123; ${sidebarCookieName}=collapsed; theme=dark`
      )
    ).toBe('collapsed')
  })

  it('reads an explicit expanded preference', () => {
    expect(parseSidebarCookie(`${sidebarCookieName}=expanded`)).toBe('expanded')
  })

  it('falls back to expanded for unknown values and lookalike names', () => {
    expect(parseSidebarCookie(`${sidebarCookieName}=wide`)).toBe('expanded')
    expect(parseSidebarCookie(`x-${sidebarCookieName}=collapsed`)).toBe(
      'expanded'
    )
  })
})

describe('serializeSidebarCookie', () => {
  it('stores the preference site-wide for a year', () => {
    expect(serializeSidebarCookie('collapsed')).toBe(
      `${sidebarCookieName}=collapsed; Path=/; Max-Age=31536000; SameSite=Lax`
    )
  })

  it('round-trips through the parser', () => {
    const [pair] = serializeSidebarCookie('collapsed').split(';')

    expect(parseSidebarCookie(pair)).toBe('collapsed')
  })
})
