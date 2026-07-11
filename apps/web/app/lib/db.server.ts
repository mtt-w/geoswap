import * as schema from '@geoswap/db/schema'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'

export function createDb(env: Env) {
  const client = new Pool({
    connectionString: env.HYPERDRIVE.connectionString,
    max: 1
  })

  return drizzle(client, { schema })
}

export type Database = ReturnType<typeof createDb>
