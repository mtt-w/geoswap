// Who runs GeoSwap, as the legal pages name it. GeoSwap is a sole
// proprietorship for now and will move under an LLC; change it here, not in
// the policy text. Business contact details only, never personal ones.
export const legalOperator = {
  // The business behind GeoSwap, named in the policies once it's set. Null
  // until then, and the policies just say "GeoSwap".
  legalEntity: null as string | null,
  privacyEmail: 'privacy@geoswap.io',
  minimumAge: 16
} as const

// The legal pages adapt the Basecamp open-source policies, which CC BY 4.0
// requires us to credit. `commit` is the version the text was copied from;
// the repository is archived, so it won't change.
export const legalSource = {
  name: 'Basecamp open-source policies',
  url: 'https://github.com/basecamp/policies',
  commit: '05fb1f9ddaaf604fc5816990fa66f3ffd7f0a462',
  license: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/'
} as const
