import { pricingTiers } from '@/components/landing/data'
import { ExtensionInstallButton } from '@/components/landing/extensionInstallButton'
import type { ExtensionStore } from '@/components/landing/extensionStore'
import {
  MicroLabel,
  Section,
  SectionHeading
} from '@/components/landing/section'
import {
  Button,
  chakra,
  Collapsible,
  Flex,
  Heading,
  Icon,
  List,
  SimpleGrid,
  Span,
  Text
} from '@chakra-ui/react'
import { LuCheck, LuChevronDown } from 'react-icons/lu'

const FeatureList = ({
  checkColor,
  color,
  items
}: {
  checkColor: string
  color?: string
  items: string[]
}) => (
  <List.Root gap={2.5} color={color} fontSize='sm' listStyle='none'>
    {items.map((feature) => (
      <List.Item key={feature} alignItems='flex-start' display='flex' gap={2.5}>
        <List.Indicator
          asChild
          flex='none'
          boxSize={3.5}
          marginTop={1}
          color={checkColor}
        >
          <Icon>
            <LuCheck />
          </Icon>
        </List.Indicator>
        {feature}
      </List.Item>
    ))}
  </List.Root>
)

interface PricingProps {
  authEnabled: boolean
  preferredStore: ExtensionStore
}

const Pricing = ({ authEnabled, preferredStore }: PricingProps) => (
  <Section
    id='pricing'
    borderTop='1px solid'
    borderColor='border'
    innerProps={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}
  >
    <Flex flexDirection='column' flex='1 1 320px' gap={4} maxWidth='400px'>
      <MicroLabel>Pricing</MicroLabel>
      <SectionHeading>
        Free for one-offs.
        <br />
        Pro for datasets.
      </SectionHeading>
      <Text color='fg.muted' lineHeight='1.55'>
        Convert, check, and map individual coordinates for free. Pro adds bulk
        file conversion, API access, and history that follows you across
        devices.
      </Text>
    </Flex>
    {/* The 1px gap over a border-coloured grid draws the divider. */}
    <SimpleGrid
      flex='999 1 560px'
      gap='1px'
      overflow='hidden'
      background='border'
      borderWidth='1px'
      borderColor='border'
      columns={{ base: 1, md: 2 }}
      rounded='lg'
    >
      {pricingTiers.map((tier) => (
        <Flex
          key={tier.name}
          flexDirection='column'
          gap={4}
          padding={7}
          background='bg.page'
          // Pro's gold rule sits inside the cell so both columns stay aligned.
          boxShadow={tier.highlight ? 'inset 0 2px 0 {colors.gold}' : undefined}
        >
          <Heading as='h3' fontSize='17px' fontWeight='semibold'>
            {tier.name}
          </Heading>
          {/* An unpriced tier shares the $0 line box so the CTAs stay aligned. */}
          <Flex alignItems='baseline' gap={2}>
            <Text
              color={tier.availability === 'comingSoon' ? 'fg.muted' : 'fg'}
              fontSize='32px'
              fontWeight='semibold'
              lineHeight='1.2'
              letterSpacing='-0.02em'
            >
              {tier.price}
            </Text>
            {tier.unit && (
              <MicroLabel as='span' fontSize='11px'>
                {tier.unit}
              </MicroLabel>
            )}
          </Flex>
          <Text
            minHeight={{ md: '3em' }}
            color='fg.muted'
            fontSize='sm'
            lineHeight='1.55'
          >
            {tier.blurb}
          </Text>
          {tier.availability === 'comingSoon' ? (
            <Button
              width='full'
              colorPalette='gray'
              disabled
              rounded='md'
              variant='outline'
            >
              {tier.cta}
            </Button>
          ) : (
            // Sign-up only exists while web auth is on; otherwise the free
            // plan is the converter at the top of the page.
            <Button
              layerStyle='raised'
              width='full'
              asChild
              colorPalette='blue'
              rounded='md'
              variant='solid'
            >
              {authEnabled ? (
                <a href='/signup'>Sign up free</a>
              ) : (
                <a href='#converter'>{tier.cta}</a>
              )}
            </Button>
          )}
          <Text marginTop={4} fontSize='sm' fontWeight='semibold'>
            {tier.featuresLabel}
          </Text>
          <FeatureList
            checkColor={tier.highlight ? 'gold' : 'fg.muted'}
            items={tier.features}
          />
          {tier.comingSoon && (
            // Pinned to the bottom so both cards' toggles line up.
            <Collapsible.Root marginTop='auto' paddingTop={2}>
              <Collapsible.Trigger asChild>
                <chakra.button
                  alignItems='center'
                  display='flex'
                  gap={1.5}
                  color='fg.muted'
                  fontFamily='mono'
                  fontSize='xs'
                  letterSpacing='0.04em'
                  textTransform='uppercase'
                  cursor='pointer'
                  _hover={{ color: 'fg' }}
                  focusVisibleRing='outside'
                >
                  <Icon
                    boxSize={3.5}
                    transition='transform 150ms'
                    css={{
                      '[data-state=closed] &': { transform: 'rotate(-90deg)' }
                    }}
                  >
                    <LuChevronDown />
                  </Icon>
                  Coming soon
                  <Span color='fg.subtle'>{tier.comingSoon.length}</Span>
                </chakra.button>
              </Collapsible.Trigger>
              <Collapsible.Content paddingTop={4}>
                <FeatureList
                  checkColor='fg.subtle'
                  color='fg.muted'
                  items={tier.comingSoon}
                />
              </Collapsible.Content>
            </Collapsible.Root>
          )}
        </Flex>
      ))}
      {/* The extension needs no account, so it sits apart from the plans. */}
      <Flex
        alignItems={{ base: 'flex-start', sm: 'center' }}
        justifyContent='space-between'
        flexDirection={{ base: 'column', sm: 'row' }}
        gap={4}
        gridColumn='1 / -1'
        padding={7}
        background='bg.muted'
      >
        <Flex flexDirection='column' gap={1.5}>
          <Heading as='h3' fontSize='17px' fontWeight='semibold'>
            Browser extension
          </Heading>
          <Text color='fg.muted' fontSize='sm' lineHeight='1.55'>
            The converter in your toolbar for Chrome and Firefox. Free, no
            account needed.
          </Text>
        </Flex>
        <ExtensionInstallButton
          flex='none'
          borderColor='border'
          rounded='md'
          store={preferredStore}
          variant='outline'
        />
      </Flex>
    </SimpleGrid>
  </Section>
)

export { Pricing }
