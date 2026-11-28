import { ambiguityExample, formatExamples } from '@/components/landing/data'
import { parseWithFormatFallback } from '@geoswap/core'
import { describe, expect, it } from 'vitest'

import { initialSubmission } from './converterState'

describe('initialSubmission', () => {
  it('starts the signed-in converter empty, without a result', () => {
    expect(initialSubmission('', false)).toBeNull()
  })

  it('waits for submit even when an example fills the input', () => {
    expect(initialSubmission(ambiguityExample.input, false)).toBeNull()
  })

  it('keeps the homepage demo result preloaded', () => {
    const submission = initialSubmission(formatExamples[0].value, true)

    expect(submission?.parseResult).toMatchObject({ detectedFormat: 'DD' })
  })
})

describe('submitted converter state', () => {
  it('keeps both interpretations for an ambiguous example', () => {
    const { parseResult } = parseWithFormatFallback(
      ambiguityExample.input,
      'Unknown'
    )

    expect('interpretations' in parseResult).toBe(true)
    if (!('interpretations' in parseResult)) return

    expect(
      parseResult.interpretations.map(({ decimal }) => [
        decimal.lat,
        decimal.lng
      ])
    ).toEqual([
      [31.1342, 29.9794],
      [29.9794, 31.1342]
    ])
  })
})
