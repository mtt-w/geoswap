import { PageHeader } from '@/components/layout'
import {
  Button,
  Flex,
  Heading,
  Icon,
  List,
  Span,
  Stack,
  Text
} from '@chakra-ui/react'
import {
  goldColor,
  primaryButtonStyle,
  proHighlightStyle
} from '@geoswap/ui/converter'
import { LuArrowUpRight, LuCheck, LuSparkles } from 'react-icons/lu'

const siteUrl = 'https://geoswap.io'

// As on the homepage's Pro pricing card.
const proFeatures = [
  'Reverse geocoding',
  'Saved & synced history',
  'Bulk CSV / GeoJSON conversion, on the web',
  'Interactive map mode',
  'On-webpage coordinate popover',
  'Alternate projections (PROJ4JS)',
  'Advanced coordinate formats'
]

// The Pro teaser, like the web app's Pro feature page: a gold-edged plan
// card and links out to the web app. Billing isn't built, so there is no
// upgrade action.
export const Pro = () => (
  <>
    <PageHeader title='GeoSwap Pro' />
    <Flex
      alignItems='center'
      justifyContent='center'
      flex={1}
      overflowY='auto'
      paddingX={6}
      paddingY={4}
    >
      <Stack gap={4} width='full' maxWidth='md'>
        <Stack alignItems='center' gap={2} textAlign='center'>
          <Icon boxSize={6} color={goldColor}>
            <LuSparkles />
          </Icon>
          <Heading
            as='h2'
            fontSize='xl'
            fontWeight='semibold'
            letterSpacing='-0.02em'
          >
            More for frequent coordinate work
          </Heading>
          <Text color='fg.muted' fontSize='sm'>
            Pro adds place names, history and more to the converter, in the
            extension and on the web.
          </Text>
        </Stack>

        <Stack
          gap={3}
          padding={5}
          borderWidth={1}
          borderColor={proHighlightStyle.borderColor}
          rounded='lg'
        >
          <Flex alignItems='center' justifyContent='space-between'>
            <Heading as='h3' fontSize='md' fontWeight='semibold'>
              Pro
            </Heading>
            <Text
              color={goldColor}
              fontFamily='mono'
              fontSize='11px'
              letterSpacing='0.04em'
              textTransform='uppercase'
            >
              Coming soon
            </Text>
          </Flex>
          <List.Root gap={2} fontSize='sm' listStyle='none'>
            {proFeatures.map((feature) => (
              // A flex row, so a wrapped line stays beside its check.
              <List.Item
                key={feature}
                alignItems='flex-start'
                gap={2.5}
                display='flex'
              >
                <List.Indicator
                  asChild
                  flex='none'
                  boxSize={3.5}
                  marginTop={1}
                  color={goldColor}
                >
                  <Icon>
                    <LuCheck />
                  </Icon>
                </List.Indicator>
                <Span>{feature}</Span>
              </List.Item>
            ))}
          </List.Root>
        </Stack>

        <Flex justifyContent='center' flexWrap='wrap' gap={2}>
          <Button
            asChild
            colorPalette='blue'
            css={primaryButtonStyle}
            size='sm'
          >
            <a href={`${siteUrl}/#pricing`} rel='noreferrer' target='_blank'>
              See plans
              <LuArrowUpRight />
            </a>
          </Button>
          <Button asChild size='sm' variant='outline'>
            <a href={siteUrl} rel='noreferrer' target='_blank'>
              Open GeoSwap on the web
              <LuArrowUpRight />
            </a>
          </Button>
        </Flex>
      </Stack>
    </Flex>
  </>
)
