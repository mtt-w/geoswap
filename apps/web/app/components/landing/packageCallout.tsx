import { openSource } from '@/components/landing/data'
import { Code, Flex, Heading, Link, Text } from '@chakra-ui/react'
import { ClipboardIconButton, ClipboardRoot } from '@geoswap/ui'

// Points developers at the open source npm package.
const PackageCallout = () => (
  <Flex
    alignItems='center'
    justifyContent='space-between'
    flexWrap='wrap'
    gap={6}
    marginTop={10}
    padding={7}
    borderWidth='1px'
    borderColor='border'
    rounded='lg'
  >
    <Flex flexDirection='column' gap={2.5}>
      <Heading as='h3' fontSize='17px' fontWeight='semibold'>
        Use GeoSwap in your own code
      </Heading>
      <Text color='fg.muted' fontSize='sm' lineHeight='1.55'>
        Free and open source under the MIT license, on{' '}
        <Link
          color='fg'
          textDecoration='underline'
          href={openSource.npmUrl}
          rel='noreferrer'
          target='_blank'
          textUnderlineOffset='3px'
        >
          npm
        </Link>{' '}
        and{' '}
        <Link
          color='fg'
          textDecoration='underline'
          href={openSource.githubUrl}
          rel='noreferrer'
          target='_blank'
          textUnderlineOffset='3px'
        >
          GitHub
        </Link>
        .
      </Text>
    </Flex>
    <ClipboardRoot
      alignItems='center'
      gap={2}
      display='flex'
      value={openSource.installCommand}
    >
      <Code
        height={9}
        fontSize='sm'
        paddingX={4}
        rounded='md'
        variant='outline'
      >
        {openSource.installCommand}
      </Code>
      <ClipboardIconButton rounded='md' variant='outline' />
    </ClipboardRoot>
  </Flex>
)

export { PackageCallout }
