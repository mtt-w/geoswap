import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { clearStoredCoordinates } from './clearStorage'

const storageMocks = vi.hoisted(() => ({
  storeFormatFallback: {
    removeValue: vi.fn()
  },
  storeSelectedFormat: {
    setValue: vi.fn()
  },
  storeSubmitted: {
    removeValue: vi.fn()
  },
  storeSubmittedValue: {
    setValue: vi.fn()
  }
}))

vi.mock('./storage', () => storageMocks)

describe('clearStoredCoordinates', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'log').mockImplementation(() => undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('clears submitted coordinate storage without resetting settings', async () => {
    await clearStoredCoordinates()

    expect(storageMocks.storeSubmittedValue.setValue).toHaveBeenCalledWith('')
    expect(storageMocks.storeSelectedFormat.setValue).toHaveBeenCalledWith(
      'Unknown'
    )
    expect(storageMocks.storeSubmitted.removeValue).toHaveBeenCalledTimes(1)
    expect(storageMocks.storeFormatFallback.removeValue).toHaveBeenCalledTimes(
      1
    )
  })
})
