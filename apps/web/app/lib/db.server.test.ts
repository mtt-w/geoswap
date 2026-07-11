import { describe, expect, it } from 'vitest'

import { createDb } from './db.server'

describe('createDb', () => {
  it('connects through the Hyperdrive binding with one request-local client', async () => {
    const connectionString = 'postgres://hyperdrive.local/geoswap'
    const db = createDb({
      HYPERDRIVE: { connectionString } as Hyperdrive
    } as Env)

    expect(db.$client.options.connectionString).toBe(connectionString)
    expect(db.$client.options.max).toBe(1)

    await db.$client.end()
  })
})
