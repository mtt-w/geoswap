export interface DisputedArea {
  name: string // 'East Jerusalem'
  claim: string // 'Administered by Israel, claimed by Palestine'
}

export interface CountryRef {
  // ISO 3166-1 alpha-2, at territory level ('PR', 'GI'). Null for places
  // without one, such as Northern Cyprus.
  code: string | null
  name: string
}

// The country a coordinate falls in, or the sea or ocean when it's more
// than 12 nautical miles from land.
export type CountryAnswer =
  | (CountryRef & {
      kind: 'country'
      // Other countries within NEAR_BORDER_KM, most probe hits first.
      neighbours: CountryRef[]
      disputed: DisputedArea | null
    })
  | { kind: 'water'; name: string | null }
