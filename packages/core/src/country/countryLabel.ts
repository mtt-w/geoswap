import type { CountryAnswer } from './types'

let either: Intl.ListFormat | undefined

// The answer as a label: "Egypt", "United States or Mexico" near a border,
// or the sea or ocean ("Mediterranean Sea").
export function countryLabel(answer: CountryAnswer): string {
  if (answer.kind === 'water') return answer.name ?? 'Open sea'
  if (answer.neighbours.length === 0) return answer.name

  either ??= new Intl.ListFormat('en', { type: 'disjunction' })
  return either.format([
    answer.name,
    ...answer.neighbours.map((neighbour) => neighbour.name)
  ])
}
