import { getSession } from './session.server'

const tierRank = { free: 0, pro: 1, team: 2 } as const

export type Tier = keyof typeof tierRank

export interface SessionUser {
  id: string
  email: string
  name: string
  tier: string
}

// Fails closed: anything not in tierRank ranks -1 and is denied. Object.hasOwn
// keeps inherited keys like "constructor" from resolving to a real rank.
export function hasTier(
  userTier: string | null | undefined,
  min: Tier
): boolean {
  const rank =
    typeof userTier === 'string' && Object.hasOwn(tierRank, userTier)
      ? tierRank[userTier as Tier]
      : -1

  return rank >= tierRank[min]
}

export function normalizeTier(userTier: string | null | undefined): Tier {
  return typeof userTier === 'string' && Object.hasOwn(tierRank, userTier)
    ? (userTier as Tier)
    : 'free'
}

function errorResponse(
  status: number,
  code: string,
  message: string,
  detail: Record<string, unknown> = {}
) {
  return Response.json({ error: { code, message, ...detail } }, { status })
}

export async function requireUser(request: Request, env: Env) {
  const session = await getSession(request, env)

  if (!session) {
    throw errorResponse(401, 'unauthenticated', 'Sign in to continue.')
  }

  return session.user as unknown as SessionUser
}

export async function requireTier(request: Request, env: Env, min: Tier) {
  const user = await requireUser(request, env)

  if (!hasTier(user.tier, min)) {
    throw errorResponse(
      403,
      'tier_required',
      `This feature requires the ${min} plan.`,
      { required: min, current: user.tier ?? 'free' }
    )
  }

  return user
}
