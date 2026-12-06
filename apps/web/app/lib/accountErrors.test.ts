import { describe, expect, it } from 'vitest'

import {
  accountActionErrorMessage,
  accountRedirectErrorMessage,
  isRejectedDeleteToken
} from './accountErrors'

describe('accountActionErrorMessage', () => {
  it('explains the codes a change can fail with', () => {
    expect(
      accountActionErrorMessage({
        code: 'INVALID_PASSWORD',
        message: 'Invalid password'
      })
    ).toBe('That password is incorrect.')
    expect(
      accountActionErrorMessage({ code: 'SESSION_NOT_FRESH', status: 403 })
    ).toBe('For your security, sign out and sign in again first.')
    // The session check failed, as when the database is briefly unreachable.
    expect(
      accountActionErrorMessage({ code: 'UNAUTHORIZED', status: 401 })
    ).toBe('Sign in again, then try again.')
  })

  it('reports rate limiting whatever the message', () => {
    expect(
      accountActionErrorMessage({ status: 429, message: 'Too many requests.' })
    ).toBe('Too many attempts. Wait a minute and try again.')
  })

  it('falls back to the server message, then a generic one', () => {
    expect(
      accountActionErrorMessage({ code: 'OTHER', message: 'Email is the same' })
    ).toBe('Email is the same')
    expect(accountActionErrorMessage(null)).toBe('Please try again.')
  })
})

describe('accountRedirectErrorMessage', () => {
  it('explains a failed Google connection', () => {
    expect(accountRedirectErrorMessage("email_doesn't_match")).toMatch(
      /different email/
    )
  })

  it('has a generic message for an unknown code', () => {
    expect(accountRedirectErrorMessage('please_restart_the_process')).toBe(
      'Something went wrong. Please try again.'
    )
  })
})

describe('inherited object properties', () => {
  it.each(['constructor', 'toString', '__proto__', 'hasOwnProperty'])(
    'are not messages (%s)',
    (code) => {
      expect(accountRedirectErrorMessage(code)).toBe(
        'Something went wrong. Please try again.'
      )
      expect(accountActionErrorMessage({ code, message: 'Server says' })).toBe(
        'Server says'
      )
    }
  )
})

describe('isRejectedDeleteToken', () => {
  it('ends the link only when better-auth rejects the token', () => {
    expect(isRejectedDeleteToken({ code: 'INVALID_TOKEN', status: 404 })).toBe(
      true
    )
    expect(isRejectedDeleteToken({ status: 429 })).toBe(false)
    expect(isRejectedDeleteToken({ status: 500 })).toBe(false)
    expect(isRejectedDeleteToken(null)).toBe(false)
  })
})

describe('Google cancellation on the account page', () => {
  it('says Google wasn’t connected', () => {
    expect(accountRedirectErrorMessage('access_denied')).toBe(
      'Google wasn’t connected.'
    )
  })
})
