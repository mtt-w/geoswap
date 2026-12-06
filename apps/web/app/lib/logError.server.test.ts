import { handleError } from '@/entry.server'
import { appSessionContext, type AppUser } from '@/lib/appUser.server'
import { RouterContextProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { getSignInProviders } from './accountData.server'
import { redactError } from './logError.server'

const unreachableDb = {
  HYPERDRIVE: {
    connectionString: 'postgres://user:pass@127.0.0.1:1/geoswap'
  } as Hyperdrive
} as Env

// The summary line; stack frames follow it.
const firstLine = (logged: unknown) => String(logged).split('\n')[0]

describe('server error logging', () => {
  afterEach(() => vi.restoreAllMocks())

  it('keeps an ordinary error whole, stack and all', () => {
    const error = new Error('Something broke')

    expect(redactError(error)).toBe(error)
  })

  it('logs a query error by name, code and SQL, without its parameters', () => {
    const cause = Object.assign(new Error('connection reset'), {
      code: 'ECONNRESET'
    })
    const failure = Object.assign(
      new Error('Failed query: select 1 where id = $1\nparams: user-secret'),
      { name: 'DrizzleQueryError', params: ['user-secret'], cause }
    )

    expect(firstLine(redactError(failure))).toBe(
      'Database query failed: select 1 where id = $1 (ECONNRESET)'
    )
  })

  // Where it failed, to debug it, without the message the stack starts with.
  it('keeps the stack’s frames but none of its message', () => {
    const failure = Object.assign(
      new Error('Failed query: select 1 where id = $1\nparams: user-secret'),
      { params: ['user-secret'] }
    )
    const [, ...frames] = String(redactError(failure)).split('\n')

    expect(frames.join('\n')).toContain('logError.server.test.ts')
    expect(frames.every((line) => /^\s+at /.test(line))).toBe(true)
    expect(String(redactError(failure))).not.toContain('user-secret')
  })

  // A wrapper's message can name the user too, so none is copied.
  it('finds a query error deep in a cause chain, and copies no wrapper', () => {
    let error: Error = Object.assign(
      new Error('Failed query: select 1 where id = $1\nparams: user-secret'),
      { params: ['user-secret'] }
    )

    for (let depth = 0; depth < 6; depth++) {
      error = new Error(`Couldn't load ada@example.test (${depth})`, {
        cause: error
      })
    }

    expect(firstLine(redactError(error))).toBe(
      'Database query failed: select 1 where id = $1'
    )
    expect(String(redactError(error))).not.toContain('ada@example.test')
  })

  it('stops at a cause cycle', () => {
    const first = new Error('first')
    const second = new Error('second', { cause: first })
    first.cause = second

    expect(redactError(first)).toBe(first)
  })

  it('drops a code that isn’t a plain identifier', () => {
    const failure = Object.assign(
      new Error('Failed query: select 1\nparams: x'),
      { params: ['x'], code: 'ada@example.test' }
    )

    expect(firstLine(redactError(failure))).toBe(
      'Database query failed: select 1'
    )
  })

  // A loader whose query fails throws to React Router, which logs through
  // handleError. The /account loader's query carries the user's id.
  // A loader whose query fails throws to React Router, which logs through
  // handleError. The /account loader's query carries the user's id as a
  // value: the error text leaves it out, and the entry names the signed-in
  // user in its own field instead.
  it('logs a loader’s failed query without its values, under the user', async () => {
    const logged: unknown[] = []
    vi.spyOn(console, 'error').mockImplementation((...args) => {
      logged.push(...args)
    })
    const userId = 'user-id-in-the-query'
    const context = new RouterContextProvider()
    context.set(appSessionContext, { userId, user: {} as AppUser })

    const failure = await getSignInProviders(unreachableDb, userId).catch(
      (error: unknown) => error
    )
    handleError(failure, {
      request: new Request('https://geoswap.io/account'),
      params: {},
      context
    })

    expect(failure).toBeInstanceOf(Error)
    expect(logged).toEqual([
      {
        message: 'Request failed',
        userId,
        code: 'ECONNREFUSED',
        error: expect.stringMatching(
          /^Database query failed: select .* \(ECONNREFUSED\)\n\s+at /
        )
      }
    ])
    expect((logged[0] as { error: string }).error).not.toContain(userId)
  })

  it('logs without a user outside the signed-in pages', () => {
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
      request: new Request('https://geoswap.io/account', {
        signal: controller.signal
      }),
      params: {},
      context: undefined as never
    })

    expect(error).not.toHaveBeenCalled()
  })
})
