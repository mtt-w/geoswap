import type { SystemStyleObject } from '@chakra-ui/react'

// Pure-CSS scroll shadows: a shade appears on an edge only while there is more
// content past it. Covers scroll with the content ("local") and hide the
// shades ("scroll") at either end. Content must sit on a transparent
// background over the surface color, which this sets.
const covers = {
  x: [
    'linear-gradient(to right, var(--cover) 30%, transparent)',
    'linear-gradient(to left, var(--cover) 30%, transparent)',
    'radial-gradient(farthest-side at 0 50%, var(--shade), transparent)',
    'radial-gradient(farthest-side at 100% 50%, var(--shade), transparent)'
  ],
  y: [
    'linear-gradient(var(--cover) 30%, transparent)',
    'linear-gradient(transparent, var(--cover) 70%)',
    'radial-gradient(farthest-side at 50% 0, var(--shade), transparent)',
    'radial-gradient(farthest-side at 50% 100%, var(--shade), transparent)'
  ]
}

const layout = {
  x: {
    backgroundPosition: 'left center, right center, left center, right center',
    backgroundSize: '2.5rem 100%, 2.5rem 100%, 0.875rem 100%, 0.875rem 100%'
  },
  y: {
    backgroundPosition: 'center top, center bottom, center top, center bottom',
    backgroundSize: '100% 2.5rem, 100% 2.5rem, 100% 0.875rem, 100% 0.875rem'
  }
}

export const scrollShadows = (axis: 'x' | 'y'): SystemStyleObject => ({
  '--cover': '{colors.white}',
  '--shade': '{colors.gray.900/16}',
  _dark: { '--cover': '{colors.gray.900}', '--shade': '{colors.gray.950/80}' },
  backgroundColor: 'var(--cover)',
  backgroundImage: covers[axis].join(', '),
  backgroundRepeat: 'no-repeat',
  backgroundAttachment: 'local, local, scroll, scroll',
  ...layout[axis]
})
