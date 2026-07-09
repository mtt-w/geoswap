import * as schema from '@geoswap/db/schema'
import { neon, neonConfig } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'

export function createDb(env: Env) {
  // Local dev (docker-compose): route the driver's HTTP requests to the
  // local Neon proxy instead of Neon's cloud endpoint.
  if (new URL(env.DATABASE_URL).hostname === 'db.localtest.me') {
    neonConfig.fetchEndpoint = 'http://db.localtest.me:4444/sql'
  }
  return drizzle(neon(env.DATABASE_URL), { schema })
}

export type Database = ReturnType<typeof createDb>
