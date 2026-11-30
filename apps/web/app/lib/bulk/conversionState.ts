import type { BulkOutputFormat } from './constants'
import type { BulkOptions } from './options'

/**
 * Tracks whether the workbench shows the live sample preview or completed
 * full results, and makes sure full results are only ever shown or
 * downloaded for the exact file, options, and outputs they were made from.
 */

export interface BulkConversionInputs {
  file: Pick<File, 'name' | 'size' | 'lastModified'>
  options: BulkOptions
  outputs: readonly BulkOutputFormat[]
}

/** A stable key for everything that changes the full conversion's output. */
export function bulkConversionFingerprint({
  file,
  options,
  outputs
}: BulkConversionInputs): string {
  const mapping = options.csvMapping

  // Built positionally so object key order can never change the key.
  return JSON.stringify([
    [file.name, file.size, file.lastModified],
    options.fileType,
    mapping?.type === 'single'
      ? ['single', mapping.coordinateColumn]
      : mapping?.type === 'separate'
        ? [
            'separate',
            mapping.latitudeColumn,
            mapping.longitudeColumn,
            mapping.altitudeColumn ?? ''
          ]
        : null,
    options.order,
    options.formats,
    options.precision,
    options.padDecimals,
    options.errorRows,
    options.formatErrors,
    [...outputs].sort()
  ])
}

export type BulkConversionState<Results> =
  | {
      mode: 'sample'
      /** Results were discarded because the parameters changed. */
      parametersChanged: boolean
      error?: string
    }
  | { mode: 'converting'; fingerprint: string }
  | { mode: 'complete'; fingerprint: string; results: Results }

export type BulkConversionAction<Results> =
  | { type: 'convert-started'; fingerprint: string }
  | { type: 'convert-succeeded'; fingerprint: string; results: Results }
  | { type: 'convert-failed'; fingerprint: string; error: string }
  | { type: 'parameters-changed'; fingerprint: string }
  | { type: 'reset' }

export const initialBulkConversionState = {
  mode: 'sample',
  parametersChanged: false
} as const satisfies BulkConversionState<never>

export function bulkConversionReducer<Results>(
  state: BulkConversionState<Results>,
  action: BulkConversionAction<Results>
): BulkConversionState<Results> {
  switch (action.type) {
    case 'reset':
      return initialBulkConversionState

    case 'convert-started':
      return { mode: 'converting', fingerprint: action.fingerprint }

    case 'convert-succeeded':
    case 'convert-failed':
      // A response for parameters that have since changed is discarded.
      if (
        state.mode !== 'converting' ||
        state.fingerprint !== action.fingerprint
      ) {
        return state
      }

      return action.type === 'convert-succeeded'
        ? {
            mode: 'complete',
            fingerprint: action.fingerprint,
            results: action.results
          }
        : { mode: 'sample', parametersChanged: false, error: action.error }

    case 'parameters-changed':
      if (state.mode === 'sample' || state.fingerprint === action.fingerprint) {
        return state
      }

      // Any change returns to the live sample; a new conversion is explicit.
      return { mode: 'sample', parametersChanged: true }
  }
}

export interface BulkConversionView<Results> {
  mode: BulkConversionState<Results>['mode']
  /** Full results, only while they match the current parameters. */
  results: Results | null
  canDownload: boolean
  parametersChanged: boolean
  error?: string
}

/**
 * Reads the state against the current fingerprint. Stale results are hidden
 * here too, so no render can offer them between a change and its dispatch.
 */
export function selectBulkConversion<Results>(
  state: BulkConversionState<Results>,
  currentFingerprint: string
): BulkConversionView<Results> {
  if (state.mode === 'sample') {
    return {
      mode: 'sample',
      results: null,
      canDownload: false,
      parametersChanged: state.parametersChanged,
      ...(state.error ? { error: state.error } : {})
    }
  }

  if (state.fingerprint !== currentFingerprint) {
    return {
      mode: 'sample',
      results: null,
      canDownload: false,
      parametersChanged: true
    }
  }

  if (state.mode === 'converting') {
    return {
      mode: 'converting',
      results: null,
      canDownload: false,
      parametersChanged: false
    }
  }

  return {
    mode: 'complete',
    results: state.results,
    canDownload: true,
    parametersChanged: false
  }
}
