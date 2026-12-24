import { existsSync } from 'node:fs'
import { meta as bulk } from '@/views/bulk'
import { meta as changelog } from '@/views/changelog'
import { meta as home } from '@/views/home'
import { meta as privacyPolicy } from '@/views/privacyPolicy'
import { meta as convert } from '@/views/publicConvert'
import { describe, expect, it } from 'vitest'

type Tag = {
  title?: string
  name?: string
  property?: string
  content?: string
}

describe('link previews', () => {
  it.each(Object.entries({ home, convert, bulk, changelog, privacyPolicy }))(
    'match the title and description of the %s page',
    (_, meta) => {
      const tags = meta({} as never) as Tag[]
      const content = (key: string) =>
        tags.find((tag) => tag.name === key || tag.property === key)?.content

      expect(content('og:title')).toBe(tags.find((tag) => tag.title)?.title)
      expect(content('og:description')).toBe(content('description'))
      expect(content('twitter:card')).toBe('summary_large_image')
    }
  )

  it('point at an image the site serves', () => {
    const tags = home({} as never) as Tag[]
    const image = tags.find((tag) => tag.property === 'og:image')?.content
    const { origin, pathname } = new URL(image!)

    expect(origin).toBe('https://geoswap.io')
    expect(existsSync(`${import.meta.dirname}/../../public${pathname}`)).toBe(
      true
    )
  })
})
