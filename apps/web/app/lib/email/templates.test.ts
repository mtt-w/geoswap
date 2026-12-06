import { describe, expect, it } from 'vitest'

import { passwordResetEmail, verificationEmail } from './templates'

const url = 'https://geoswap.io/api/auth/verify-email?token=abc&callbackURL=%2F'

describe('auth email templates', () => {
  it.each([
    ['verification', verificationEmail, 'Verify your GeoSwap email'],
    ['password reset', passwordResetEmail, 'Reset your GeoSwap password']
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
