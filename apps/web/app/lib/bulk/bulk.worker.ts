import { BulkError } from 'geoswap/bulk'

import type { BulkFullResponses } from './results'
import { runBulkTextConversion, type BulkRunInput } from './runBulkInBrowser'

export interface BulkWorkerRequest extends BulkRunInput {
  id: number
}

export type BulkWorkerResponse =
  | { id: number; ok: true; responses: BulkFullResponses }
  | { id: number; ok: false; error: { code: string; message: string } }

interface WorkerScope {
  addEventListener: (
    type: 'message',
    listener: (event: MessageEvent<BulkWorkerRequest>) => void
  ) => void
  postMessage: (message: BulkWorkerResponse) => void
}

const workerScope = globalThis as unknown as WorkerScope

workerScope.addEventListener('message', (event) => {
  const { id, ...input } = event.data

  try {
    const { responses } = runBulkTextConversion(input)
    workerScope.postMessage({ id, ok: true, responses })
  } catch (error) {
    workerScope.postMessage({
      id,
      ok: false,
      error: {
        code: error instanceof BulkError ? error.code : 'conversion_failed',
        message: error instanceof Error ? error.message : 'Conversion failed.'
      }
    })
  }
})
