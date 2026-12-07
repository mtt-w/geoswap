import { makeSignature } from 'better-auth/crypto'
import { handleOAuthUserInfo } from 'better-auth/oauth2'
import { Pool } from 'pg'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAuth } from './auth.server'

// better-auth's rate limiter against a real Postgres, configured as in
// production. Opt-in, because CI has no database:
//   GEOSWAP_TEST_DATABASE_URL=postgres://… npx vitest run auth.server.db
const url = process.env.GEOSWAP_TEST_DATABASE_URL

describe.skipIf(!url)('auth rate limiting (Postgres)', () => {
  // Created on first use: the describe body still runs when skipped, and
  // createAuth throws without a database binding.
  let auth: ReturnType<typeof createAuth> | undefined
  const productionAuth = () =>
    (auth ??= createAuth({
      HYPERDRIVE: { connectionString: url } as Hyperdrive,
      BETTER_AUTH_SECRET: 'a'.repeat(32),
      BETTER_AUTH_URL: 'https://geoswap.io',
      OAUTH_PROXY_SECRET: 'b'.repeat(32),
      GOOGLE_CLIENT_ID: 'google-client-id',
      GOOGLE_CLIENT_SECRET: 'google-client-secret'
    } as Env))
  // Documentation-range addresses, unique per run so reruns start clean.
  const run = Date.now() % 250
  const clientA = `192.0.2.${run + 1}`
  const clientB = `198.51.100.${run + 1}`

  const signIn = (headers: Record<string, string>) =>
    productionAuth().handler(
      new Request('https://geoswap.io/api/auth/sign-in/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://geoswap.io',
          ...headers
        },
        body: JSON.stringify({
          email: 'nobody@example.test',
          password: 'not-the-password'
        })
      })
    )

  afterAll(async () => {
    const pool = new Pool({ connectionString: url })
    await pool.query(
      `delete from rate_limit where key like $1 or key like $2`,
      [`${clientA}|%`, `${clientB}|%`]
    )
    await pool.end()
  })

  it('limits sign-in to 3 attempts per 10 seconds per client', async () => {
    const statuses = []
    for (let attempt = 0; attempt < 4; attempt++) {
      statuses.push((await signIn({ 'cf-connecting-ip': clientA })).status)
    }

    expect(statuses.slice(0, 3)).not.toContain(429)
    expect(statuses[3]).toBe(429)
  })

  it('ignores a client-supplied X-Forwarded-For', async () => {
    // Still client A by CF-Connecting-IP, so still limited, whatever
    // X-Forwarded-For claims.
    const response = await signIn({
      'cf-connecting-ip': clientA,
      'x-forwarded-for': clientB
    })

    expect(response.status).toBe(429)
  })

  it('counts each client separately', async () => {
    const response = await signIn({ 'cf-connecting-ip': clientB })

    expect(response.status).not.toBe(429)
  })
})

// Account management end to end, against a real Postgres. Local auth, so
// rate limiting stays off and emails are sent before responding.
describe.skipIf(!url)('account management (Postgres)', () => {
  const origin = 'http://localhost:5174'
  const password = 'correct horse battery'
  const run = Date.now()
  const send = vi.fn().mockResolvedValue({ messageId: 'm1' })
  const userIds: string[] = []
  let pool: Pool | undefined
  let auth: ReturnType<typeof createAuth> | undefined

  const localAuth = () =>
    (auth ??= createAuth({
      HYPERDRIVE: { connectionString: url } as Hyperdrive,
      BETTER_AUTH_SECRET: 'a'.repeat(32),
      BETTER_AUTH_URL: origin,
      GOOGLE_CLIENT_ID: 'google-client-id',
      GOOGLE_CLIENT_SECRET: 'google-client-secret',
      EMAIL: { send }
    } as unknown as Env))

  const db = () => (pool ??= new Pool({ connectionString: url }))

  // A user with the given sign-ins and a session. The cookie authenticates
  // requests as them.
  const createUser = async (
    name: string,
    {
      emailVerified = true,
      providers = ['credential']
    }: { emailVerified?: boolean; providers?: string[] } = {}
  ) => {
    const context = await localAuth().$context
    const email = `${name}-${run}-${userIds.length}@example.test`
    const user = await context.internalAdapter.createUser({
      email,
      name,
      emailVerified
    })
    userIds.push(user.id)

    for (const providerId of providers) {
      await context.internalAdapter.linkAccount({
        userId: user.id,
        providerId,
        accountId: providerId === 'credential' ? user.id : `g-${user.id}`,
        password:
          providerId === 'credential'
            ? await context.password.hash(password)
            : undefined,
        accessToken: `${name}-access-token`,
        refreshToken: `${name}-refresh-token`,
        idToken: `${name}-id-token`
      })
    }

    const session = await context.internalAdapter.createSession(user.id)
    const signed = await makeSignature(session.token, context.secret)
    const cookie = `better-auth.session_token=${encodeURIComponent(
      `${session.token}.${signed}`
    )}`

    return { id: user.id, email, cookie, sessionToken: session.token }
  }

  const request = (cookie: string, path: string, body?: object) =>
    localAuth().handler(
      new Request(`${origin}/api/auth${path}`, {
        method: body ? 'POST' : 'GET',
        headers: { 'Content-Type': 'application/json', Origin: origin, cookie },
        body: body ? JSON.stringify(body) : undefined
      })
    )

  const count = async (table: string, column: string, value: string) => {
    const { rows } = await db().query(
      `select count(*)::int as count from "${table}" where ${column} = $1`,
      [value]
    )
    return rows[0].count as number
  }

  const rowCounts = async (userId: string) => ({
    user: await count('user', 'id', userId),
    session: await count('session', 'user_id', userId),
    account: await count('account', 'user_id', userId),
    user_preference: await count('user_preference', 'user_id', userId),
    reverse_geocode_usage: await count(
      'reverse_geocode_usage',
      'user_id',
      userId
    ),
    verification: await count('verification', 'value', userId)
  })

  const addData = async (userId: string, order: string, units: number) => {
    await db().query(
      `insert into user_preference (user_id, coordinates) values ($1, $2)`,
      [userId, JSON.stringify({ coordinateOrder: order })]
    )
    await db().query(
      `insert into reverse_geocode_usage (user_id, period, units) values ($1, '2026-12', $2)`,
      [userId, units]
    )
  }

  const deleteToken = (to: string) => {
    const call = send.mock.calls.findLast(
      ([message]) =>
        (message as { to: string }).to === to &&
        (message as { subject: string }).subject.includes('deleting')
    )
    const text = (call![0] as { text: string }).text
    return decodeURIComponent(
      text.match(/\/app\/account#delete-token=([^\s)\]]+)/)![1]
    )
  }

  beforeEach(() => send.mockClear())

  afterAll(async () => {
    await db().query('delete from "user" where id = any($1)', [userIds])
    await db().query('delete from verification where value = any($1)', [
      userIds
    ])
    await pool?.end()
  })

  it('exports only the signed-in user’s data, without secrets', async () => {
    const ada = await createUser('ada', { providers: ['credential', 'google'] })
    const bob = await createUser('bob')
    await addData(ada.id, 'xy', 3)
    await addData(bob.id, 'yx', 7)

    const response = await request(ada.cookie, '/export-data')
    const body = await response.text()
    const data = JSON.parse(body)

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Disposition')).toMatch(
      /^attachment; filename="geoswap-data-\d{4}-\d{2}-\d{2}\.json"$/
    )
    expect(data.profile).toMatchObject({ email: ada.email, name: 'ada' })
    expect(
      data.signInMethods.map((method: { provider: string }) => method.provider)
    ).toEqual(['credential', 'google'])
    expect(data.sessions).toHaveLength(1)
    expect(data.preferences.coordinates).toEqual({ coordinateOrder: 'xy' })
    expect(data.reverseGeocodingUsage).toEqual([
      { period: '2026-12', units: 3 }
    ])
    for (const leak of [
      ada.sessionToken,
      'ada-access-token',
      '"password"',
      bob.id,
      bob.email,
      bob.sessionToken,
      '"yx"'
    ]) {
      expect(body).not.toContain(leak)
    }
  })

  it('never stores Google’s tokens', async () => {
    const ada = await createUser('tokens', {
      providers: ['credential', 'google']
    })
    const context = await localAuth().$context
    const [google] = (
      await context.internalAdapter.findAccounts(ada.id)
    ).filter((account) => account.providerId === 'google')
    await context.internalAdapter.updateAccount(google.id, {
      accessToken: 'fresh-access-token',
      refreshToken: 'fresh-refresh-token',
      idToken: 'fresh-id-token',
      accessTokenExpiresAt: new Date()
    })

    const { rows } = await db().query(
      `select access_token, refresh_token, id_token, access_token_expires_at, refresh_token_expires_at
       from account where user_id = $1`,
      [ada.id]
    )

    expect(rows).toHaveLength(2)
    for (const row of rows) {
      expect(Object.values(row)).toEqual([null, null, null, null, null])
    }
  })

  describe('Google sign-in', () => {
    const googleUser = (id: string, email: string) => ({
      userInfo: {
        id,
        email,
        name: 'Google name',
        emailVerified: true
      },
      account: {
        providerId: 'google',
        accountId: id,
        accessToken: 'google-access-token',
        idToken: 'google-id-token'
      },
      callbackURL: '/app/convert'
    })

    it('signs in an account Google is already linked to', async () => {
      const ada = await createUser('linked', {
        providers: ['credential', 'google']
      })
      const context = await localAuth().$context

      const result = await handleOAuthUserInfo(
        { context } as never,
        googleUser(`g-${ada.id}`, ada.email)
      )

      expect(result.error).toBeNull()
      expect(result.data?.user.id).toBe(ada.id)
      expect(await count('account', 'user_id', ada.id)).toBe(2)
    })

    it('never links Google to an existing account by its email', async () => {
      const ada = await createUser('unlinked')
      const context = await localAuth().$context

      const result = await handleOAuthUserInfo(
        { context } as never,
        googleUser(`g-new-${ada.id}`, ada.email)
      )

      // The OAuth callback redirects this as ?error=account_not_linked.
      expect(result.error).toBe('account not linked')
      expect(await count('account', 'user_id', ada.id)).toBe(1)
    })
  })

  describe('deleting an account', () => {
    it.each([
      ['missing', {}],
      ['empty', { password: '' }]
    ])(
      'needs the password of an account that has one (%s)',
      async (_, body) => {
        const ada = await createUser('nopassword')

        const response = await request(ada.cookie, '/delete-user', body)

        expect(response.status).toBe(400)
        expect(await response.json()).toMatchObject({
          code: 'PASSWORD_REQUIRED'
        })
        expect(send).not.toHaveBeenCalled()
      }
    )

    // getSessionFromCtx turns a failed lookup into null. The endpoint looks the
    // session up again, so a guard that let null through would be skipped
    // whenever the first lookup failed and the second worked.
    it('refuses when the session can’t be read, though a retry would work', async () => {
      const ada = await createUser('flaky')
      const context = await localAuth().$context
      const findSession = vi
        .spyOn(context.internalAdapter, 'findSession')
        .mockRejectedValueOnce(new Error('connection reset'))

      const response = await request(ada.cookie, '/delete-user', {})

      expect(findSession).toHaveBeenCalled()
      expect(response.status).toBe(401)
      expect(send).not.toHaveBeenCalled()
      findSession.mockRestore()
    })

    it('refuses a wrong password before sending anything', async () => {
      const ada = await createUser('wrongpassword')

      const response = await request(ada.cookie, '/delete-user', {
        password: 'wrong'
      })

      expect(response.status).toBe(400)
      expect(send).not.toHaveBeenCalled()
    })

    it('starts a Google-only deletion by email, and the link finishes it', async () => {
      const grace = await createUser('googleonly', { providers: ['google'] })

      const asked = await request(grace.cookie, '/delete-user', {})

      expect(asked.status).toBe(200)
      const deleted = await request(grace.cookie, '/delete-user', {
        token: deleteToken(grace.email)
      })

      expect(deleted.status).toBe(200)
      expect(await count('user', 'id', grace.id)).toBe(0)
    })

    it('removes an unfinished Connect Google, and only the user’s own', async () => {
      const ada = await createUser('linker')
      const bob = await createUser('otherlinker')
      const linkStates = (userId: string) =>
        db()
          .query(
            `select count(*)::int as count from verification where value like $1`,
            [`%"userId":"${userId}"%`]
          )
          .then(({ rows }) => rows[0].count as number)

      // Both start connecting Google and never come back.
      for (const user of [ada, bob]) {
        const started = await request(user.cookie, '/link-social', {
          provider: 'google',
          callbackURL: '/app/account',
          disableRedirect: true
        })
        expect(started.status).toBe(200)
      }
      expect(await linkStates(ada.id)).toBe(1)
      expect(await linkStates(bob.id)).toBe(1)

      await request(ada.cookie, '/delete-user', { password })
      const deleted = await request(ada.cookie, '/delete-user', {
        token: deleteToken(ada.email)
      })

      expect(deleted.status).toBe(200)
      expect(await linkStates(ada.id)).toBe(0)
      expect(await linkStates(bob.id)).toBe(1)
    })

    it('deletes every row only after the emailed link is used', async () => {
      const ada = await createUser('deleteme', {
        providers: ['credential', 'google']
      })
      await addData(ada.id, 'xy', 3)
      // Two more outstanding links: a password reset and a second deletion.
      await localAuth().api.requestPasswordReset({ body: { email: ada.email } })
      await request(ada.cookie, '/delete-user', { password })

      const asked = await request(ada.cookie, '/delete-user', { password })

      expect(asked.status).toBe(200)
      expect(await asked.json()).toMatchObject({
        message: 'Verification email sent'
      })
      expect(await rowCounts(ada.id)).toEqual({
        user: 1,
        session: 1,
        account: 2,
        user_preference: 1,
        reverse_geocode_usage: 1,
        verification: 3
      })

      const deleted = await request(ada.cookie, '/delete-user', {
        token: deleteToken(ada.email)
      })

      expect(deleted.status).toBe(200)
      expect(await deleted.json()).toMatchObject({ message: 'User deleted' })
      expect(await rowCounts(ada.id)).toEqual({
        user: 0,
        session: 0,
        account: 0,
        user_preference: 0,
        reverse_geocode_usage: 0,
        verification: 0
      })
      // Deleting by token leaves the cookie, which no longer resolves to a
      // session. The account page signs out afterwards to clear it.
      const session = await request(ada.cookie, '/get-session')
      expect(session.status).toBe(200)
      expect(await session.json()).toBeNull()
      expect(
        (await request(ada.cookie, '/sign-out', {})).headers
          .getSetCookie()
          .join()
      ).toMatch(/session_token=;/)
    })
  })

  describe('changing email', () => {
    it('emails the current address to approve the change', async () => {
      const ada = await createUser('changer')

      const response = await request(ada.cookie, '/change-email', {
        newEmail: `changed-${run}@example.test`,
        callbackURL: '/app/account'
      })

      expect(response.status).toBe(200)
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          to: ada.email,
          subject: 'Approve your GeoSwap email change'
        })
      )
    })

    it('refuses a session whose email isn’t verified', async () => {
      const ada = await createUser('unverified', { emailVerified: false })

      const response = await request(ada.cookie, '/change-email', {
        newEmail: `unverified-new-${run}@example.test`
      })

      expect(response.status).toBe(400)
      expect(await response.json()).toMatchObject({
        code: 'EMAIL_NOT_VERIFIED'
      })
      expect(send).not.toHaveBeenCalled()
      expect(await count('user', 'id', ada.id)).toBe(1)
    })
  })

  // Our guard runs before bearer() turns the header into the session cookie,
  // so it would check the cookie's account while the endpoint acts on the
  // header's. Both endpoints take the cookie only.
  describe('with an Authorization header', () => {
    const bearerRequest = (
      cookie: string,
      bearerCookie: string,
      path: string,
      body: object
    ) =>
      localAuth().handler(
        new Request(`${origin}/api/auth${path}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: origin,
            cookie,
            Authorization: `Bearer ${decodeURIComponent(bearerCookie.split('=')[1])}`
          },
          body: JSON.stringify(body)
        })
      )

    it.each([
      ['/change-email', { newEmail: `bearer-new-${run}@example.test` }],
      ['/delete-user', {}]
    ])('refuses %s with only a header', async (path, body) => {
      const ada = await createUser('bearer', { providers: ['google'] })

      const response = await bearerRequest('', ada.cookie, path, body)

      expect(response.status).toBe(401)
      expect(send).not.toHaveBeenCalled()
    })

    it('refuses a cookie for one account and a header for another', async () => {
      const verified = await createUser('cookie')
      const unverified = await createUser('header', { emailVerified: false })

      const response = await bearerRequest(
        verified.cookie,
        unverified.cookie,
        '/change-email',
        { newEmail: `mixed-new-${run}@example.test` }
      )

      expect(response.status).toBe(401)
      expect(send).not.toHaveBeenCalled()
    })
  })
})
