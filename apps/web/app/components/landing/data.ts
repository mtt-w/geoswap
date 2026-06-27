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
// resolve to the SAME point in Philadelphia, expressed in different notations
// except the flipped one, which is the ambiguity showcase.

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

// Full conversion set for 39.9526, -75.1652 (Philadelphia City Hall area).
// Values are real @geoswap/core outputs for this point.
export const philly: DemoPoint = {
  lat: 39.9526,
  lng: -75.1652,
  place: 'Philadelphia, PA, United States',
  rows: [
    { label: 'Decimal Degrees', abbr: 'DD', value: '39.9526, -75.1652' },
    {
      label: 'Deg Min Sec',
      abbr: 'DMS',
      value: `39° 57' 9.36" N, 75° 9' 54.72" W`
    },
    {
      label: 'Deg Dec Min',
      abbr: 'DDM',
      value: `39° 57.156' N, 75° 9.912' W`
    },
    { label: 'UTM', abbr: 'UTM', value: '18N 485888.83 4422509.37' },
    { label: 'MGRS', abbr: 'MGRS', value: '18S VK 85888 22509' },
    { label: 'USNG', abbr: 'USNG', value: '18S VK 85888 22509' },
    { label: 'Plus Code', abbr: 'PLUS', value: '87F6XR3M+2W' },
    {
      label: 'ECEF',
      abbr: 'ECEF',
      value: '1253560.02, -4732892.79, 4073952.47'
    },
    { label: 'Maidenhead', abbr: 'GRID', value: 'FM29kw08eo' },
    { label: 'Geohash', abbr: 'GEO', value: 'dr4e394kgb' }
  ]
}

// The flipped reading: -75.1652 as latitude, 39.9526 as longitude → open ocean.
export const southernOcean: DemoPoint = {
  lat: -75.1652,
  lng: 39.9526,
  place: 'Southern Ocean — no populated place nearby',
  rows: [
    { label: 'Decimal Degrees', abbr: 'DD', value: '-75.1652, 39.9526' },
    {
      label: 'Deg Min Sec',
      abbr: 'DMS',
      value: `75° 9' 54.72" S, 39° 57' 9.36" E`
    },
    {
      label: 'Deg Dec Min',
      abbr: 'DDM',
      value: `75° 9.912' S, 39° 57.156' E`
    },
    { label: 'UTM', abbr: 'UTM', value: '37S 527223.82 1657742.3' },
    { label: 'MGRS', abbr: 'MGRS', value: '37C ES 27223 57742' }
  ]
}

// Demo samples used by tests and ambiguity copy.
export const demoPresets: DemoPreset[] = [
  {
    tab: 'Decimal',
    raw: '39.9526 N, 75.1652 W',
    detected: 'Decimal Degrees',
    valid: true,
    ambiguous: false,
    primary: philly,
    note: 'Hemisphere letters pin the order — read as Latitude, Longitude.'
  },
  {
    tab: 'DMS',
    raw: `39°57'09"N 75°09'55"W`,
    detected: 'Deg Min Sec',
    valid: true,
    ambiguous: false,
    primary: philly,
    note: 'Hemisphere glyphs fix the order — no ambiguity possible.'
  },
  {
    tab: 'MGRS',
    raw: '18S VK 85888 22509',
    detected: 'MGRS',
    valid: true,
    ambiguous: false,
    primary: philly,
    note: 'Grid reference — single unambiguous cell.'
  },
  {
    tab: 'Ambiguous',
    raw: '-75.1652, 39.9526',
    detected: 'Decimal Degrees',
    valid: true,
    ambiguous: true,
    primary: southernOcean,
    alternate: philly,
    note: 'Both orderings are in range.'
  }
]

export const heroStats: [string, string][] = [
  ['15+', 'Coordinate formats'],
  ['Local', 'coordinate parsing'],
  ['$0', 'free to start, no account']
]

export const ambiguityExample = {
  input: '-75.1652, 39.9526',
  readings: [
    {
      axis: 'xy' as const,
      color: 'blue' as const,
      point: philly,
      place: 'first value as longitude → Philadelphia, PA'
    },
    {
      axis: 'yx' as const,
      color: 'lime' as const,
      point: southernOcean,
      place: 'first value as latitude → Southern Ocean'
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
  '{"geometry":{"coordinates":[-75.1651875,39.952562500000006],"type":"Point"},"properties":{"source":"https://geoswap.io"},"type":"Feature"}'

// Each notation paired with a real example of the SAME point (Philadelphia).
export const formatExamples: FormatExample[] = [
  { name: 'Decimal Degrees', abbr: 'DD', value: '39.9526, -75.1652' },
  { name: 'Deg Dec Min', abbr: 'DDM', value: `39° 57.156' N, 75° 9.912' W` },
  {
    name: 'Deg Min Sec',
    abbr: 'DMS',
    value: `39° 57' 9.36" N, 75° 9' 54.72" W`
  },
  { name: 'Packed DMS', abbr: 'DMS', value: '395709.36N0750954.72W' },
  { name: 'UTM', abbr: 'UTM', value: '18N 485888.83 4422509.37' },
  { name: 'MGRS', abbr: 'MGRS', value: '18S VK 85888 22509' },
  { name: 'USNG', abbr: 'USNG', value: '18S VK 85888 22509' },
  {
    name: 'ECEF',
    abbr: 'ECEF',
    value: '1253560.02, -4732892.79, 4073952.47'
  },
  { name: 'Plus Code', abbr: 'PLUS', value: '87F6XR3M+2W' },
  { name: 'Maidenhead', abbr: 'GRID', value: 'FM29kw08eo' },
  { name: 'Geohash', abbr: 'GEO', value: 'dr4e394kgb' },
  {
    name: 'GeoJSON',
    abbr: 'JSON',
    value: '[-75.1652, 39.9526]',
    inputValue: geoJsonFeatureExample
  },
  { name: 'WKT', abbr: 'WKT', value: 'POINT (-75.1652 39.9526)' }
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
  lat: number
  lng: number
  to: string
  out: string
  place: string
}

// Live feed of conversions for the footer globe.
export const liveFeed: LiveFeedItem[] = [
  {
    lat: 39.9526,
    lng: -75.1652,
    to: 'MGRS',
    out: '18S UJ 23394 23671',
    place: 'Philadelphia, US'
  },
  {
    lat: 51.5074,
    lng: -0.1278,
    to: 'DD',
    out: '51.50740, -0.12780',
    place: 'London, UK'
  },
  {
    lat: 35.6762,
    lng: 139.6503,
    to: 'UTM',
    out: '54S 388500 3949000',
    place: 'Tokyo, JP'
  },
  {
    lat: -33.8688,
    lng: 151.2093,
    to: 'DMS',
    out: '33°52′08″S 151°12′33″E',
    place: 'Sydney, AU'
  },
  {
    lat: 48.8566,
    lng: 2.3522,
    to: 'DD',
    out: '48.85660, 2.35220',
    place: 'Paris, FR'
  },
  {
    lat: 37.7749,
    lng: -122.4194,
    to: 'Plus',
    out: '849VQHF8+QV',
    place: 'San Francisco, US'
  },
  {
    lat: 55.7558,
    lng: 37.6173,
    to: 'MGRS',
    out: '37U DB 12000 47000',
    place: 'Moscow, RU'
  },
  {
    lat: -22.9068,
    lng: -43.1729,
    to: 'DD',
    out: '-22.90680, -43.17290',
    place: 'Rio de Janeiro, BR'
  },
  {
    lat: 1.3521,
    lng: 103.8198,
    to: 'ECEF',
    out: '-1521000 6196000 149000',
    place: 'Singapore, SG'
  },
  {
    lat: 19.4326,
    lng: -99.1332,
    to: 'USNG',
    out: '14Q MG 4500 5000',
    place: 'Mexico City, MX'
  },
  {
    lat: 30.0444,
    lng: 31.2357,
    to: 'DDM',
    out: '30°02.664′N 31°14.142′E',
    place: 'Cairo, EG'
  },
  {
    lat: 28.6139,
    lng: 77.209,
    to: 'DD',
    out: '28.61390, 77.20900',
    place: 'New Delhi, IN'
  }
]
