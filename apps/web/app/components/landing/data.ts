// Pre-canned (but accurate) conversions + all homepage copy. All demo samples
// resolve to the SAME point at the Great Pyramid of Giza, expressed in
// different notations except the flipped one, which is the ambiguity showcase.

import { alexandria, giza } from '@geoswap/ui/converter'

export {
  alexandria,
  demoPresets,
  giza,
  type ConversionRow,
  type DemoPoint,
  type DemoPreset
} from '@geoswap/ui/converter'

export const ambiguityExample = {
  input: '31.1342, 29.9794',
  readings: [
    {
      axis: 'xy' as const,
      color: 'blue' as const,
      point: giza,
      place: 'first value as longitude → Great Pyramid of Giza'
    },
    {
      axis: 'yx' as const,
      color: 'lime' as const,
      point: alexandria,
      place: 'first value as latitude → Alexandria, Egypt'
    }
  ]
}

export interface FormatExample {
  name: string
  abbr: string
  value: string
  inputValue?: string
}

export const geoJsonFeatureExample =
  '{"geometry":{"coordinates":[31.1342,29.9794],"type":"Point"},"properties":{"source":"https://geoswap.io"},"type":"Feature"}'

// Each notation paired with a real example of the SAME point (Great Pyramid).
export const formatExamples: FormatExample[] = [
  { name: 'Decimal Degrees', abbr: 'DD', value: '29.9794, 31.1342' },
  { name: 'Deg Dec Min', abbr: 'DDM', value: `29° 58.764' N, 31° 8.052' E` },
  {
    name: 'Deg Min Sec',
    abbr: 'DMS',
    value: `29° 58' 45.84" N, 31° 8' 3.12" E`
  },
  { name: 'Packed DMS', abbr: 'DMS', value: '295845.84N0310803.12E' },
  { name: 'UTM', abbr: 'UTM', value: '36N 319994.71 3317967.56' },
  { name: 'MGRS', abbr: 'MGRS', value: '36R UU 19994 17967' },
  { name: 'USNG', abbr: 'USNG', value: '36R UU 19994 17967' },
  {
    name: 'ECEF',
    abbr: 'ECEF',
    value: '4732935.89, 2858944, 3168395.91'
  },
  { name: 'Plus Code', abbr: 'PLUS', value: '7GXHX4HM+QM' },
  { name: 'Maidenhead', abbr: 'GRID', value: 'KL59nx65cb' },
  { name: 'Geohash', abbr: 'GEO', value: 'stq4s3x4xm' },
  {
    name: 'GeoJSON',
    abbr: 'JSON',
    value: '[31.1342, 29.9794]',
    inputValue: geoJsonFeatureExample
  },
  { name: 'WKT', abbr: 'WKT', value: 'POINT (31.1342 29.9794)' }
]

export interface UseCase {
  who: string
  description: string
}

export const geoswapUseCases: UseCase[] = [
  {
    who: 'GIS analysts',
    description:
      'Clean a messy coordinate column to one consistent format before it touches the basemap.'
  },
  {
    who: 'Developers',
    description:
      'Sanity-check a location payload, lng,lat or lat,lng, without writing a script.'
  },
  {
    who: 'Government teams',
    description:
      'Convert between standard systems: MGRS for the field, DD for the database, UTM for the survey.'
  },
  {
    who: 'Field operations',
    description:
      'Validate a coordinate reads to the right place before anyone acts on it.'
  },
  {
    who: 'Imagery & tasking',
    description:
      'Confirm a collection or tasking location across grid and geodetic systems at a glance.'
  },
  {
    who: 'Researchers',
    description:
      'Normalise sample coordinates from field notes into something a mapping tool will accept.'
  },
  {
    who: 'AI workflows',
    description:
      'Check coordinates from AI-generated responses before copying them into a map or dataset.'
  },
  {
    who: 'Geocachers',
    description:
      'Cache listings come in DDM, your GPS wants something else. Paste the listing and get every format at once.'
  }
]

export const alsoUsedBy = [
  'Pilots & sailors',
  'Amateur radio operators',
  'OSINT & journalists',
  'Search & rescue',
  'Surveyors & engineers'
]

export interface PricingTier {
  name: string
  price: string
  unit: string
  cta: string
  availability: 'available' | 'comingSoon'
  highlight: boolean
  blurb: string
  featuresLabel: string
  features: string[]
  // Planned for this tier but not built yet; shown with a "Coming soon"
  // badge. Move an item into features when it ships.
  comingSoon?: string[]
}

export const pricingTiers: PricingTier[] = [
  {
    name: 'Free',
    price: '$0',
    unit: 'forever',
    cta: 'Use GeoSwap free',
    availability: 'available',
    highlight: false,
    blurb: 'Everything you need to convert and check a single coordinate.',
    featuresLabel: "What's included:",
    features: [
      'Convert between 16 coordinate formats',
      'Automatic format detection',
      'Ambiguous latitude/longitude order detection',
      'Coordinate validation',
      'Precision, padding & altitude controls'
    ],
    comingSoon: [
      'Place names for coordinates (reverse geocoding)',
      'Preferences synced with the extension',
      'Recent conversion history'
    ]
  },
  {
    name: 'Pro',
    price: 'Coming soon',
    unit: '',
    cta: 'Launching soon',
    availability: 'comingSoon',
    highlight: true,
    blurb:
      'Convert datasets in bulk, find place names, and automate coordinate workflows through the API.',
    featuresLabel: 'Everything in Free, plus:',
    features: [
      'Bulk CSV / GeoJSON conversion',
      'National grids & projections, like State Plane',
      'Place names for coordinates (reverse geocoding)',
      'Click a map location for coordinates'
    ],
    comingSoon: [
      'API access',
      'Highlight coordinates on any webpage to convert them',
      'Saved history, synced across devices',
      'MCP server for AI assistants'
    ]
  }
]

export interface TrustItem {
  title: string
  description: string
}

export const trustItems: TrustItem[] = [
  {
    title: 'Clear validation',
    description:
      'Results are labeled valid or invalid. Invalid coordinates include a specific error message.'
  },
  {
    title: 'Transparent assumptions',
    description:
      'The detected format and the axis order it used are always shown on the result.'
  },
  {
    title: 'Ambiguity shown clearly',
    description:
      'When both coordinate orders are valid, both readings land on the same map for comparison.'
  },
  {
    title: 'Built for real workflows',
    description:
      'Grid, geodetic and geocentric systems that field, GIS and orbital work actually use.'
  }
]

export interface LiveFeedItem {
  id: string
  lat: number
  lng: number
  format: string
  coordinate: string
  placeName: string
}

// Live feed of conversions for the footer globe.
export const liveFeed: LiveFeedItem[] = [
  {
    id: 'giza',
    lat: 29.9794,
    lng: 31.1342,
    format: 'MGRS',
    coordinate: '36R UU 19994 17967',
    placeName: 'Giza, EG'
  },
  {
    id: 'london',
    lat: 51.5074,
    lng: -0.1278,
    format: 'DD',
    coordinate: '51.50740, -0.12780',
    placeName: 'London, UK'
  },
  {
    id: 'tokyo',
    lat: 35.6762,
    lng: 139.6503,
    format: 'UTM',
    coordinate: '54S 388500 3949000',
    placeName: 'Tokyo, JP'
  },
  {
    id: 'sydney',
    lat: -33.8688,
    lng: 151.2093,
    format: 'DMS',
    coordinate: '33°52′08″S 151°12′33″E',
    placeName: 'Sydney, AU'
  },
  {
    id: 'paris',
    lat: 48.8566,
    lng: 2.3522,
    format: 'DD',
    coordinate: '48.85660, 2.35220',
    placeName: 'Paris, FR'
  },
  {
    id: 'san-francisco',
    lat: 37.7749,
    lng: -122.4194,
    format: 'Plus',
    coordinate: '849VQHF8+QV',
    placeName: 'San Francisco, US'
  },
  {
    id: 'moscow',
    lat: 55.7558,
    lng: 37.6173,
    format: 'MGRS',
    coordinate: '37U DB 12000 47000',
    placeName: 'Moscow, RU'
  },
  {
    id: 'rio-de-janeiro',
    lat: -22.9068,
    lng: -43.1729,
    format: 'DD',
    coordinate: '-22.90680, -43.17290',
    placeName: 'Rio de Janeiro, BR'
  },
  {
    id: 'singapore',
    lat: 1.3521,
    lng: 103.8198,
    format: 'ECEF',
    coordinate: '-1521000 6196000 149000',
    placeName: 'Singapore, SG'
  },
  {
    id: 'mexico-city',
    lat: 19.4326,
    lng: -99.1332,
    format: 'USNG',
    coordinate: '14Q MG 4500 5000',
    placeName: 'Mexico City, MX'
  },
  {
    id: 'cairo',
    lat: 30.0444,
    lng: 31.2357,
    format: 'DDM',
    coordinate: '30°02.664′N 31°14.142′E',
    placeName: 'Cairo, EG'
  },
  {
    id: 'new-delhi',
    lat: 28.6139,
    lng: 77.209,
    format: 'DD',
    coordinate: '28.61390, 77.20900',
    placeName: 'New Delhi, IN'
  }
]
