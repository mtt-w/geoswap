// The converter's demo samples, shared by the homepage, the signed-in Convert
// page and the extension. All of them resolve to the SAME point at the Great
// Pyramid of Giza, in different notations, except the flipped one, which is
// the ambiguity showcase.

export interface ConversionRow {
  label: string
  abbr: string
  value: string
}

export interface DemoPoint {
  lat: number
  lng: number
  place: string
  rows: ConversionRow[]
}

export interface DemoPreset {
  tab: string
  raw: string
  detected: string
  valid: boolean
  ambiguous: boolean
  primary: DemoPoint
  alternate?: DemoPoint
  note: string
}

// Full conversion set for 29.9794, 31.1342 (Great Pyramid of Giza).
// Values are real @geoswap/core outputs for this point.
export const giza: DemoPoint = {
  lat: 29.9794,
  lng: 31.1342,
  place: 'Great Pyramid of Giza, Egypt',
  rows: [
    { label: 'Decimal Degrees', abbr: 'DD', value: '29.9794, 31.1342' },
    {
      label: 'Deg Min Sec',
      abbr: 'DMS',
      value: `29° 58' 45.84" N, 31° 8' 3.12" E`
    },
    {
      label: 'Deg Dec Min',
      abbr: 'DDM',
      value: `29° 58.764' N, 31° 8.052' E`
    },
    { label: 'UTM', abbr: 'UTM', value: '36N 319994.71 3317967.56' },
    { label: 'MGRS', abbr: 'MGRS', value: '36R UU 19994 17967' },
    { label: 'USNG', abbr: 'USNG', value: '36R UU 19994 17967' },
    { label: 'Plus Code', abbr: 'PLUS', value: '7GXHX4HM+QM' },
    {
      label: 'ECEF',
      abbr: 'ECEF',
      value: '4732935.89, 2858944, 3168395.91'
    },
    { label: 'Maidenhead', abbr: 'GRID', value: 'KL59nx65cb' },
    { label: 'Geohash', abbr: 'GEO', value: 'stq4s3x4xm' }
  ]
}

// The flipped reading: 31.1342 as latitude, 29.9794 as longitude → Alexandria.
export const alexandria: DemoPoint = {
  lat: 31.1342,
  lng: 29.9794,
  place: 'Alexandria, Egypt',
  rows: [
    { label: 'Decimal Degrees', abbr: 'DD', value: '31.1342, 29.9794' },
    {
      label: 'Deg Min Sec',
      abbr: 'DMS',
      value: `31° 8' 3.12" N, 29° 58' 45.84" E`
    },
    {
      label: 'Deg Dec Min',
      abbr: 'DDM',
      value: `31° 8.052' N, 29° 58.764' E`
    },
    { label: 'UTM', abbr: 'UTM', value: '35N 784092.49 3448296.09' },
    { label: 'MGRS', abbr: 'MGRS', value: '35R QQ 84092 48296' }
  ]
}

// Demo samples used by tests and ambiguity copy.
export const demoPresets: DemoPreset[] = [
  {
    tab: 'Decimal',
    raw: '29.9794 N, 31.1342 E',
    detected: 'Decimal Degrees',
    valid: true,
    ambiguous: false,
    primary: giza,
    note: 'Hemisphere letters pin the order, so it reads as Latitude, Longitude.'
  },
  {
    tab: 'DMS',
    raw: `29°58'46"N 31°08'03"E`,
    detected: 'Deg Min Sec',
    valid: true,
    ambiguous: false,
    primary: giza,
    note: 'Hemisphere glyphs fix the order, so there is no ambiguity.'
  },
  {
    tab: 'MGRS',
    raw: '36R UU 19994 17967',
    detected: 'MGRS',
    valid: true,
    ambiguous: false,
    primary: giza,
    note: 'Grid reference: a single unambiguous cell.'
  },
  {
    tab: 'Ambiguous',
    raw: '31.1342, 29.9794',
    detected: 'Decimal Degrees',
    valid: true,
    ambiguous: true,
    primary: alexandria,
    alternate: giza,
    note: 'Both orderings are in range.'
  }
]
