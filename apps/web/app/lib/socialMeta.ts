// Link previews need an absolute image URL. There is no og:url because it
// would drop the ?q= from a shared /convert link.
const imageUrl = 'https://geoswap.io/social-card.png'
const imageAlt =
  'GeoSwap: coordinate conversion with the ambiguity shown, not hidden.'

/** Open Graph and X card tags for a page. */
export const socialMeta = (title: string, description: string) => [
  { property: 'og:type', content: 'website' },
  { property: 'og:site_name', content: 'GeoSwap' },
  { property: 'og:title', content: title },
  { property: 'og:description', content: description },
  { property: 'og:image', content: imageUrl },
  { property: 'og:image:width', content: '1200' },
  { property: 'og:image:height', content: '630' },
  { property: 'og:image:alt', content: imageAlt },
  { name: 'twitter:card', content: 'summary_large_image' }
]
