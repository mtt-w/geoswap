import { openSource } from '@/components/landing/data'
import { Link, type LinkProps } from '@chakra-ui/react'

const linkStyle: LinkProps = {
  color: 'fg',
  rel: 'noreferrer',
  target: '_blank',
  textDecoration: 'underline',
  textUnderlineOffset: '3px'
}

// "GitHub and npm", linked, for use inside a sentence.
const OpenSourceLinks = () => (
  <>
    <Link {...linkStyle} href={openSource.githubUrl}>
      GitHub
    </Link>{' '}
    and{' '}
    <Link {...linkStyle} href={openSource.npmUrl}>
      npm
    </Link>
  </>
)

export { OpenSourceLinks }
