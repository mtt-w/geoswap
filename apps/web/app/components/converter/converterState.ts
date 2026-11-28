import {
  parseWithFormatFallback,
  type ParseSubmittedResult
} from '@geoswap/core'

// The homepage demo parses its seeded input immediately; the signed-in
// converter starts empty and only shows results after an explicit submit.
export const initialSubmission = (
  input: string,
  autoSubmit: boolean
): ParseSubmittedResult | null =>
  autoSubmit ? parseWithFormatFallback(input, 'Unknown') : null
