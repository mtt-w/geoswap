import { handleError } from '@/entry.server'
import { RouterContextProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { logServerError, serverErrorLog } from './logError.server'

describe('server error logging', () => {
  afterEach(() => vi.restoreAllMocks())

  it('formats an ordinary error with stack trace', () => {
    const entry = serverErrorLog(new Error('Something broke'))

    expect(entry).toEqual({
      message: 'Server error',
      error: expect.stringMatching(/^Error: Something broke\n/)
    })
  })

  it('walks cause chains and stops cleanly at a cause cycle', () => {
    const first = new Error('first')
    const second = new Error('second', { cause: first })
    first.cause = second

    const entry = serverErrorLog(second, { event: 'Cycle test' })

    expect(entry.message).toBe('Cycle test')
    expect(entry.error).toContain('Error: second')
    expect(entry.error).toContain('Caused by: Error: first')
  })

  it('includes a valid error code from the cause chain and ignores invalid ones', () => {
    const withValidCode = Object.assign(new Error('outer'), {
      cause: Object.assign(new Error('inner'), { code: 'ECONNRESET' })
    })
    const withInvalidCode = Object.assign(new Error('bad code'), {
      code: 'not-a-valid code!'
    })

    expect(serverErrorLog(withValidCode).code).toBe('ECONNRESET')
    expect(serverErrorLog(withInvalidCode)).not.toHaveProperty('code')
  })

  it('logs stringified non-Error values without crashing', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})

    logServerError('plain failure')

    expect(error).toHaveBeenCalledWith({
      message: 'Server error',
      error: 'plain failure'
    })
  })

  it('logs request errors via handleError', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})

    handleError(new Error('Something broke'), {
      request: new Request('https://geoswap.io/'),
      params: {},
      context: new RouterContextProvider()
    })

    expect(error).toHaveBeenCalledWith({
      message: 'Request failed',
      error: expect.stringMatching(/^Error: Something broke\n/)
    })
  })

  it('doesn’t log a request the browser abandoned', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const controller = new AbortController()
    controller.abort()

    handleError(new Error('aborted'), {
      request: new Request('https://geoswap.io/convert', {
        signal: controller.signal
      }),
      params: {},
      context: undefined as never
    })

    expect(error).not.toHaveBeenCalled()
  })
})
