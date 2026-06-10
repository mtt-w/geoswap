import type { ReactNode } from 'react'
import {
  Badge,
  Box,
  Clipboard,
  Flex,
  Span,
  Text,
  type BadgeProps,
  type BoxProps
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

export const ValueGroup = (props: BoxProps) => (
  <Box
    background={sunkenColor}
    rounded='lg'
    padding={1.5}
    border='1px solid'
    borderColor='border'
    {...props}
  />
)

// Clipboard card — label row + mono value, copy-on-click with a hover button.
export const ClipboardCard = ({
  label,
  abbr,
  value,
  color = 'blue'
}: {
  label: string
  abbr: string
  value: string
  color?: 'blue' | 'lime'
}) => (
  <Clipboard.Root value={value} timeout={1400}>
    <Clipboard.Trigger asChild>
      <Flex
        className='group'
        css={{ '--color': `colors.${color}.500` }}
        position='relative'
        flexDirection='column'
        gap={1}
        width='full'
        textAlign='left'
        background={raisedColor}
        backgroundImage='none'
        border='1px solid'
        borderColor={lineStrongColor}
        paddingX={3}
        paddingY={2}
        cursor='pointer'
        userSelect='none'
        marginTop='-1px'
        _first={{ borderTopRadius: 'md', marginTop: 0 }}
        _last={{ borderBottomRadius: 'md' }}
        _hover={{
          backgroundImage:
            'radial-gradient(60% 80% at 100% 50%, {var(--color)/20} 0%, transparent 100%)'
        }}
        transition='background 200ms ease'
      >
        <Flex gap={2} alignItems='center'>
          <Text fontSize='sm' color='fg.muted' lineHeight='1'>
            {label}
          </Text>
          <FmtTag colorPalette={color}>{abbr}</FmtTag>
        </Flex>
        <Text
          fontFamily='mono'
          fontSize='sm'
          fontWeight='bold'
          lineHeight='1.1'
          whiteSpace='nowrap'
          overflow='hidden'
          textOverflow='ellipsis'
        >
          {value}
        </Text>
        <Badge
          colorPalette={color}
          variant='surface'
          size='sm'
          position='absolute'
          top='50%'
          right={2.5}
          transform='translateY(-50%)'
          opacity={0}
          _groupHover={{ opacity: 1 }}
          transition='opacity 150ms ease'
        >
          <Clipboard.Indicator copied='Copied'>Copy</Clipboard.Indicator>
        </Badge>
      </Flex>
    </Clipboard.Trigger>
  </Clipboard.Root>
)
