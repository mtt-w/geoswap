const seedName = 'bulk-conversion-test.csv'

/**
 * Dev only: the repo's bulk seed file, one record per supported format, so
 * the workbench can be tried without hunting for a file. Null in production
 * builds, where Vite drops the branch and the seed with it.
 */
export const loadBulkSeedFile = import.meta.env.DEV
  ? async () => {
      const { default: text } =
        await import('../../../../../seeds/bulk-conversion-test.csv?raw')

      return new File([text], seedName, { type: 'text/csv' })
    }
  : null
