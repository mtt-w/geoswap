import { describe, expect, it } from 'vitest'

import { deleteTokenFromHash, holdsDeleteToken } from './deleteLink'

describe('deleteTokenFromHash', () => {
  it('reads the token from the link’s fragment', () => {
    expect(deleteTokenFromHash('#delete-token=abc123')).toBe('abc123')
  })

  // The token stays in the fragment until an outcome, so a refresh reads it
  // again.
  it('reads the same token again after a refresh', () => {
    const hash = '#delete-token=abc123'

    expect(deleteTokenFromHash(hash)).toBe(deleteTokenFromHash(hash))
  })

  it('reads a second link’s token in place of the first', () => {
    expect(deleteTokenFromHash('#delete-token=second')).toBe('second')
  })

  it('has no token without one in the fragment', () => {
    expect(deleteTokenFromHash('')).toBeNull()
    expect(deleteTokenFromHash('#token=reset')).toBeNull()
    expect(deleteTokenFromHash('#delete-token=%20')).toBeNull()
  })
})

describe('holdsDeleteToken', () => {
  it('matches the link still in the address bar', () => {
    expect(holdsDeleteToken('#delete-token=first', 'first')).toBe(true)
  })

  // A request for the first link that fails after a second link opened must
  // not clear the second.
  it('leaves a newer link alone', () => {
    expect(holdsDeleteToken('#delete-token=second', 'first')).toBe(false)
  })

  it('matches nothing once the link is gone', () => {
    expect(holdsDeleteToken('', 'first')).toBe(false)
  })
})
