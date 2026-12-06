import { afterEach, describe, expect, it, vi } from 'vitest'

import { emailSender, sendEmail } from './send.server'

const content = {
  subject: 'Verify your GeoSwap email',
  html: '<p>https://geoswap.io/secret-link</p>',
  text: 'https://geoswap.io/secret-link'
}

const envWith = (send: SendEmail['send']) =>
  ({ EMAIL: { send } }) as unknown as Env

afterEach(() => {
  vi.restoreAllMocks()
})

describe('sendEmail', () => {
  it('sends from the GeoSwap sender through the EMAIL binding', async () => {
    const send = vi.fn().mockResolvedValue({ messageId: 'm1' })

    await sendEmail(envWith(send), 'ada@example.com', content)

    expect(send).toHaveBeenCalledWith({
      from: emailSender,
      to: 'ada@example.com',
      ...content
    })
  })

  it('fails clearly without the binding', async () => {
    await expect(
      sendEmail({} as Env, 'ada@example.com', content)
    ).rejects.toThrow('Missing email binding: EMAIL')
  })

  it('logs and throws only the error code, never the recipient or link', async () => {
    const error = Object.assign(new Error('rejected ada@example.com'), {
      code: 'E_RECIPIENT_PLAN_RESTRICTED'
    })
    const send = vi.fn().mockRejectedValue(error)
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})

    // better-auth logs what a background send throws, so the thrown error
    // must be as clean as our own log line.
    const thrown = await sendEmail(
      envWith(send),
      'ada@example.com',
      content
    ).catch((reason: unknown) => reason)

    expect(thrown).toBeInstanceOf(Error)
    expect((thrown as Error).message).toBe(
      'Email send failed: E_RECIPIENT_PLAN_RESTRICTED'
    )
    expect(thrown).not.toBe(error)
    expect(log).toHaveBeenCalledWith(
      'Email send failed',
      'E_RECIPIENT_PLAN_RESTRICTED'
    )
    expect(JSON.stringify(log.mock.calls)).not.toContain('ada@example.com')
    expect(JSON.stringify(log.mock.calls)).not.toContain('secret-link')
  })
})
