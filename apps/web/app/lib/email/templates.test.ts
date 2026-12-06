import { describe, expect, it } from 'vitest'

import {
  approveEmailChangeEmail,
  deleteAccountEmail,
  newEmailVerificationEmail,
  passwordResetEmail,
  verificationEmail
} from './templates'

const url = 'https://geoswap.io/api/auth/verify-email?token=abc&callbackURL=%2F'

describe('auth email templates', () => {
  it.each([
    ['verification', verificationEmail, 'Verify your GeoSwap email'],
    ['password reset', passwordResetEmail, 'Reset your GeoSwap password'],
    [
      'email change approval',
      (email: { name: string; url: string }) =>
        approveEmailChangeEmail({ ...email, newEmail: 'new@example.com' }),
      'Approve your GeoSwap email change'
    ],
    [
      'new email verification',
      newEmailVerificationEmail,
      'Confirm your new GeoSwap email'
    ],
    [
      'account deletion',
      deleteAccountEmail,
      'Confirm deleting your GeoSwap account'
    ]
  ])(
    'renders the %s email with the link in both parts',
    async (_, build, subject) => {
      const email = await build({ name: 'Ada', url })

      expect(email.subject).toBe(subject)
      expect(email.html).toContain(
        'href="https://geoswap.io/api/auth/verify-email?token=abc&amp;callbackURL=%2F"'
      )
      expect(email.text).toContain(url)
      expect(email.text).toContain('Hi Ada,')
      expect(email.text).not.toContain('<')
    }
  )

  it('names the new address in the email change approval', async () => {
    const email = await approveEmailChangeEmail({
      name: 'Ada',
      newEmail: '<b>new@example.com</b>',
      url
    })

    expect(email.text).toContain('<b>new@example.com</b>')
    expect(email.html).toContain('&lt;b&gt;new@example.com&lt;/b&gt;')
  })

  it('makes only the deletion button red', async () => {
    const deletion = await deleteAccountEmail({ name: 'Ada', url })
    const verification = await verificationEmail({ name: 'Ada', url })

    expect(deletion.html).toContain('background:#dc2626')
    expect(verification.html).not.toContain('#dc2626')
    expect(verification.html).toContain('background:#0284c7')
  })

  it('loads the logo from the link origin', async () => {
    const local = await verificationEmail({
      name: 'Ada',
      url: 'http://localhost:5174/api/auth/verify-email?token=abc'
    })

    expect(local.html).toContain('src="http://localhost:5174/email/logo.png"')
  })

  it('escapes the name, which comes from the signup form', async () => {
    const email = await verificationEmail({
      name: '<img src=x onerror=alert(1)>',
      url
    })

    expect(email.html).not.toContain('<img src=x')
    expect(email.html).toContain('&lt;img src=x onerror=alert(1)&gt;')
  })

  it('falls back to a plain greeting without a name', async () => {
    const email = await passwordResetEmail({ name: '  ', url })

    expect(email.text).toContain('Hi,')
  })
})
