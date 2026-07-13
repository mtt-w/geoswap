import type { IconType } from 'react-icons'
import {
  LuBug,
  LuFlaskConical,
  LuLandmark,
  LuLayers,
  LuMap,
  LuMapPin,
  LuRadio,
  LuRepeat,
  LuSatellite,
  LuScanSearch,
  LuShieldCheck
} from 'react-icons/lu'

// Pre-canned (but accurate) conversions + all homepage copy. All demo samples
// resolve to the SAME point at the Great Pyramid of Giza, expressed in
// different notations except the flipped one, which is the ambiguity showcase.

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
    note: 'Hemisphere letters pin the order — read as Latitude, Longitude.'
  },
  {
    tab: 'DMS',
    raw: `29°58'46"N 31°08'03"E`,
    detected: 'Deg Min Sec',
    valid: true,
    ambiguous: false,
    primary: giza,
    note: 'Hemisphere glyphs fix the order — no ambiguity possible.'
  },
  {
    tab: 'MGRS',
    raw: '36R UU 19994 17967',
    detected: 'MGRS',
    valid: true,
    ambiguous: false,
    primary: giza,
    note: 'Grid reference — single unambiguous cell.'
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

export interface BentoFeature {
  icon: IconType
  tier?: 'free' | 'pro'
  title: string
  description: string
}

export const bentoFeatures: BentoFeature[] = [
  {
    icon: LuScanSearch,
    tier: 'free',
    title: 'Format detection',
    description:
      'Paste a supported coordinate. GeoSwap identifies the notation as you type.'
  },
  {
    icon: LuShieldCheck,
    tier: 'free',
    title: 'Range validation',
    description:
      'Checks latitude and longitude ranges and explains invalid values.'
  },
  {
    icon: LuRepeat,
    title: 'Supported output formats',
    description:
      'DD, DDM, packed DDM, DMS, packed DMS, UTM, MGRS, USNG, Maidenhead, Geohash, Plus Code, GARS, GEOREF, ECEF, GeoJSON, and WKT.'
  },
  {
    icon: LuMap,
    title: 'Map preview',
    description:
      'A map marker helps confirm the interpreted location before you use or share the result.'
  },
  {
    icon: LuMapPin,
    tier: 'pro',
    title: 'Reverse geocoding',
    description:
      'Adds a nearby place name to help confirm the coordinate location.'
  }
]

export interface UseCase {
  icon: IconType
  who: string
  description: string
}

export const useCases: UseCase[] = [
  {
    icon: LuLayers,
    who: 'GIS analysts',
    description:
      'Clean a messy coordinate column to one consistent format before it touches the basemap.'
  },
  {
    icon: LuBug,
    who: 'Developers',
    description:
      'Sanity-check a location payload — is that lng,lat or lat,lng? — without writing a script.'
  },
  {
    icon: LuLandmark,
    who: 'Government teams',
    description:
      'Convert between standard systems: MGRS for the field, DD for the database, UTM for the survey.'
  },
  {
    icon: LuRadio,
    who: 'Field operations',
    description:
      'Validate a coordinate reads to the right place before anyone acts on it.'
  },
  {
    icon: LuSatellite,
    who: 'Imagery & tasking',
    description:
      'Confirm a collection or tasking location across grid and geodetic systems at a glance.'
  },
  {
    icon: LuFlaskConical,
    who: 'Researchers',
    description:
      'Normalise sample coordinates from field notes into something a mapping tool will accept.'
  }
]

export interface PricingTier {
  name: string
  price: string
  unit: string
  cta: string
  availability: 'available' | 'comingSoon'
  highlight: boolean
  blurb: string
  features: string[]
}

export const pricingTiers: PricingTier[] = [
  {
    name: 'Free',
    price: '$0',
    unit: 'forever',
    cta: 'Use GeoSwap free',
    availability: 'available',
    highlight: false,
    blurb: 'Core tools for individual coordinate checks.',
    features: [
      'Single coordinate conversion',
      'Format detection',
      'Basic validation',
      'Map preview',
      'Custom precision settings',
      'Preferred output formats',
      'Decimal padding & altitude',
      'Browser extension'
    ]
  },
  {
    name: 'Pro',
    price: 'Coming soon',
    unit: '',
    cta: 'Coming soon',
    availability: 'comingSoon',
    highlight: true,
    blurb: 'For frequent coordinate work.',
    features: [
      'Everything in Free',
      'Reverse geocoding',
      'Saved & synced history',
      'Bulk CSV / GeoJSON conversion',
      'Interactive map mode',
      'On-webpage coordinate popover',
      'Alternate projections (PROJ4JS)',
      'Advanced coordinate formats'
    ]
  },
  {
    name: 'Team',
    price: 'Coming soon',
    unit: '',
    cta: 'Coming soon',
    availability: 'comingSoon',
    highlight: false,
    blurb: 'For teams that need shared settings and administration.',
    features: [
      'Everything in Pro',
      'Shared workspace',
      'Team settings',
      'Centralised billing',
      'API access',
      'Admin controls',
      'Priority support'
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
      'When both coordinate orders are valid, GeoSwap shows both interpretations for comparison.'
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
