import { describe, expect, it } from 'vitest'

import { inspectBulkFile } from './bulkFile'
import { loadBulkSeedFile } from './seedFile'

describe('bulk seed file', () => {
  it('loads the repo seed as a CSV the workbench can read', async () => {
    const file = await loadBulkSeedFile?.()

    expect(file?.name).toBe('bulk-conversion-test.csv')
    await expect(inspectBulkFile(file as File)).resolves.toMatchObject({
      fileType: 'csv',
      headers: expect.arrayContaining(['id', 'coordinates'])
    })
  })
})
