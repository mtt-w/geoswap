import type { BulkWorkerResponse } from './bulk.worker'
import type { BulkFullResponses } from './results'
import { runBulkTextConversion, type BulkRunInput } from './runBulkInBrowser'

let sharedWorker: Worker | null = null
let nextRequestId = 1

const createAbortError = () => {
  const error = new Error('Conversion cancelled.')
  error.name = 'AbortError'
  return error
}

export const isBulkAbortError = (error: unknown): boolean =>
  error instanceof Error && error.name === 'AbortError'

function getWorker(): Worker {
  if (!sharedWorker) {
    sharedWorker = new Worker(new URL('./bulk.worker.ts', import.meta.url), {
      type: 'module'
    })
  }

  return sharedWorker
}

function resetWorker() {
  if (!sharedWorker) return
  sharedWorker.terminate()
  sharedWorker = null
}

/**
 * Runs bulk conversion off the main thread in a module Web Worker.
 * Aborting the signal immediately terminates the worker to stop heavy work.
 */
export function runBulkInWorker(
  input: BulkRunInput,
  signal?: AbortSignal
): Promise<BulkFullResponses> {
  if (import.meta.env.SSR) {
    return Promise.reject(new Error('Bulk conversion runs in the browser.'))
  }

  if (signal?.aborted) {
    return Promise.reject(createAbortError())
  }

  if (typeof Worker === 'undefined') {
    return Promise.resolve(runBulkTextConversion(input).responses)
  }

  const worker = getWorker()
  const id = nextRequestId++

  return new Promise((resolve, reject) => {
    const cleanup = () => {
      worker.removeEventListener('message', onMessage)
      worker.removeEventListener('error', onError)
      signal?.removeEventListener('abort', onAbort)
    }

    const onMessage = (event: MessageEvent<BulkWorkerResponse>) => {
      if (event.data.id !== id) return

      cleanup()
      if (event.data.ok) {
        resolve(event.data.responses)
      } else {
        reject(new Error(event.data.error.message))
      }
    }

    const onError = () => {
      cleanup()
      resetWorker()
      reject(new Error('Could not convert this file.'))
    }

    const onAbort = () => {
      cleanup()
      resetWorker()
      reject(createAbortError())
    }

    worker.addEventListener('message', onMessage)
    worker.addEventListener('error', onError)
    signal?.addEventListener('abort', onAbort, { once: true })
    worker.postMessage({ id, ...input })
  })
}
