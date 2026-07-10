import { describe, expect, it, vi } from 'vitest'

import {
  authFeatureFlagKey,
  getAuthEnvironment,
  isAuthEnabled
} from './featureFlags.server'

const localRequest = new Request('http://localhost:5174/')
const previewRequest = new Request(
  'https://abc123-geoswap-web.mttwllms.workers.dev/'
)
const productionRequest = new Request('https://geoswap.io/')

const createFlagship = (values: Record<string, boolean>) =>
  ({
    getBooleanValue: vi.fn(
      async (key: string, defaultValue: boolean) => values[key] ?? defaultValue
    )
  }) as unknown as Flagship

describe('Cloudflare Flagship feature flags', () => {
  it('fails closed when the Flagship binding is unavailable', async () => {
    await expect(isAuthEnabled({} as Env, localRequest)).resolves.toBe(false)
  })

  it('resolves auth with the request environment as targeting context', async () => {
    const FLAGS = createFlagship({
      [authFeatureFlagKey]: true
    })

    await expect(isAuthEnabled({ FLAGS } as Env, previewRequest)).resolves.toBe(
      true
    )
    expect(FLAGS.getBooleanValue).toHaveBeenCalledWith('web-auth', false, {
      environment: 'preview'
    })
  })

  it('fails closed when Flagship evaluation throws', async () => {
    const FLAGS = {
      getBooleanValue: vi.fn().mockRejectedValue(new Error('unavailable'))
    } as unknown as Flagship

    await expect(isAuthEnabled({ FLAGS } as Env, localRequest)).resolves.toBe(
      false
    )
  })

  it.each([
    [localRequest, 'local'],
    [previewRequest, 'preview'],
    [productionRequest, 'production'],
    [new Request('https://unknown.example/'), 'production']
  ] as const)('classifies %s as %s', (request, environment) => {
    expect(getAuthEnvironment(request)).toBe(environment)
  })
})
