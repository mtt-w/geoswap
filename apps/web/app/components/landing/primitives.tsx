import type { ReactNode } from 'react'
import noiseImage from '@/assets/noise.png'
import { toaster } from '@/components/ui'
import {
  Badge,
  Button,
  Clipboard,
  Flex,
  Group,
  Span,
  Text,
  type BadgeProps,
  type FlexProps
} from '@chakra-ui/react'

// Shared surface pairs for the landing page. The design uses one flat
// background with raised cards; these map its tokens onto the theme scales.
export const surfaceColor = { base: 'white', _dark: 'gray.900' }
export const raisedColor = { base: 'bg', _dark: 'gray.800' }
export const nestedColor = { base: 'gray.50', _dark: 'gray.900' }
export const sunkenColor = { base: 'gray.100', _dark: 'gray.950' }
export const lineStrongColor = { base: 'gray.300', _dark: 'gray.700' }

// Gold is the fixed Pro accent — independent of the blue brand palette.
export const goldColor = { base: 'yellow.600', _dark: 'yellow.400' }

// The Ocean brand gradient applied to emphasized headline words and stats.
export const GradientText = ({ children }: { children: ReactNode }) => (
  <Span
    bgGradient='to-r'
    gradientFrom='blue.600'
    gradientVia='blue.500'
    gradientTo='blue.400'
    bgClip='text'
    color='transparent'
  >
    {children}
  </Span>
)

// Format abbreviation tag (mono pill, e.g. "DD", "MGRS").
export const FmtTag = ({
  colorPalette = 'blue',
  ...rest
}: BadgeProps & { colorPalette?: 'blue' | 'lime' | 'gray' }) => (
  <Badge
    colorPalette={colorPalette}
    variant='subtle'
    size='xs'
    fontFamily='mono'
    fontWeight='bold'
    {...rest}
  />
)

// Axis chip — the "X Y" (blue) / "Y X" (lime) ordering badges.
export const AxisChip = ({ kind = 'xy' }: { kind?: 'xy' | 'yx' }) => (
  <FmtTag colorPalette={kind === 'yx' ? 'lime' : 'blue'}>
    {kind === 'yx' ? 'Y X' : 'X Y'}
  </FmtTag>
)

// Section tag chip ("Capabilities", "Pricing", …).
export const SectionTag = ({ children }: { children: ReactNode }) => (
  <Badge
    variant='outline'
    colorPalette='gray'
    size='sm'
    fontFamily='mono'
    fontWeight='bold'
    textTransform='uppercase'
    letterSpacing='0.04em'
    color='fg.muted'
    rounded='sm'
  >
    {children}
  </Badge>
)

// Card stack container, styled like the extension's results groups.
export const ValueGroup = (props: FlexProps) => (
  <Flex flexDirection='column' gap={1} {...props} />
)

type ClipboardCardProps = FlexProps & {
  label: string
  badge?: string
  value: number | string | undefined | null
  color?: 'blue' | 'lime'
}

const formatValue = (value: ClipboardCardProps['value']): string =>
  value === null || value === undefined ? '—' : value.toString()

// Clipboard card — label row + mono value, copy-on-click with a hover button,
// animated noise sheen, and a toast. Mirrors the extension's ClipboardCard.
export const ClipboardCard = ({
  label,
  badge,
  value,
  color = 'blue',
  ...rest
}: ClipboardCardProps) => (
  <Flex
    css={{ '--color': `colors.${color}.400` }}
    className='group'
    position='relative'
    flexDirection='column'
    flex={1}
    textAlign='left'
    background='bg.muted'
    border='1px solid'
    borderColor='border'
    overflow='hidden'
    {...rest}
    _hover={{
      _before: {
        opacity: 1
      },
      _after: {
        opacity: 0.8,
        animationPlayState: 'running'
      }
    }}
    _before={{
      content: '""',
      display: 'block',
      position: 'absolute',
      inset: 0,
      bgImage:
        'radial-gradient(60% 70% at 100% 50%, {var(--color)/20} 0%, transparent 100%)',
      borderRadius: 'inherit',
      opacity: 0,
      transition: 'ease-in opacity 200ms'
    }}
    _after={{
      content: '""',
      '--animate-from': '150px',
      animation: 'bg-position 4.5s linear infinite',
      animationPlayState: 'paused',
      display: 'block',
      position: 'absolute',
      inset: '0',
      bgImage: `url(${noiseImage})`,
      mixBlendMode: { base: 'hard-light', _dark: 'overlay' },
      borderRadius: 'inherit',
      opacity: 0,
      transition: 'ease-in opacity 200ms'
    }}
    _first={{
      borderTopRadius: 'xl'
    }}
    _last={{
      borderBottomRadius: 'xl'
    }}
  >
    <Clipboard.Root
      timeout={1500}
      value={value === null || value === undefined ? '' : value.toString()}
      onStatusChange={() =>
        toaster.create({
          title: 'Copied to clipboard',
          description: formatValue(value),
          closable: true,
          type: 'info'
        })
      }
    >
      <Clipboard.Trigger asChild>
        <Flex
          flexDirection='column'
          flex={1}
          paddingX={3}
          paddingY={1.5}
          userSelect='none'
          position='relative'
          zIndex={1}
        >
          <Group>
            <Text textStyle='sm'>{label}</Text>
            {badge && (
              <Badge
                colorPalette={color}
                fontFamily='mono'
                fontWeight='bold'
                variant='subtle'
                size='xs'
              >
                {badge}
              </Badge>
            )}
          </Group>
          <Text
            textStyle='sm'
            fontWeight='bold'
            marginTop={-0.5}
            fontFamily='mono'
            lineClamp={1}
          >
            {formatValue(value)}
          </Text>
          <Button
            css={{ '--color': `colors.${color}.700` }}
            cursor='initial'
            variant='surface'
            size='2xs'
            opacity={0}
            position='absolute'
            top='50%'
            transform='translateY(-50%)'
            right={3}
            colorPalette={color}
            shadowColor='gray.900'
            boxShadow='inset 0 0 0px 1px {var(--color)/30}, 0 1px 0px 0px {var(--shadow-color)/10}'
            _groupHover={{
              opacity: 1
            }}
          >
            <Clipboard.Indicator copied='Copied'>Copy</Clipboard.Indicator>
          </Button>
        </Flex>
      </Clipboard.Trigger>
    </Clipboard.Root>
  </Flex>
)
