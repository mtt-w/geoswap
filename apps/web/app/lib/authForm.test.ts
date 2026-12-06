import { describe, expect, it } from 'vitest'

import {
  authErrorMessage,
  validateEmail,
  validateName,
  validatePassword
} from './authForm'

describe('auth form validation', () => {
  it('requires a display name', () => {
    expect(validateName('   ')).toBe('Enter your name.')
    expect(validateName('Ada Lovelace')).toBeUndefined()
  })

  it('requires a valid email address', () => {
    expect(validateEmail('')).toBe('Enter your email address.')
    expect(validateEmail('ada@localhost')).toBe('Enter a valid email address.')
    expect(validateEmail(' ada@example.com ')).toBeUndefined()
  })

  it('matches Better Auth password length defaults', () => {
    expect(validatePassword('short')).toBe(
      'Password must be at least 8 characters.'
    )
    expect(validatePassword('a'.repeat(129))).toBe(
      'Password must be 128 characters or fewer.'
    )
    expect(validatePassword('correct horse')).toBeUndefined()
  })
})

describe('authErrorMessage', () => {
  it('shows the server message, or a fallback without one', () => {
    expect(authErrorMessage(new Error('Invalid token'))).toBe('Invalid token')
    expect(authErrorMessage(new Error(''))).toBe('Please try again.')
    expect(authErrorMessage('boom')).toBe('Please try again.')
  })
})
