import React from 'react'
import {
  Badge,
  Button,
  Flex,
  Group,
  Skeleton,
  Text,
  type FlexProps
} from '@chakra-ui/react'

import noiseImage from '../../assets/noise.png'
import {
  ClipboardIndicator,
  ClipboardRoot,
  ClipboardTrigger,
  toaster
} from '../ui'

type ClipboardCardProps = FlexProps & {
  label: string
  badge?: string
  value: number | string | undefined | null
  color?: string
}

const formatValue = (value: ClipboardCardProps['value']): string =>
  value === null || value === undefined ? '—' : value.toString()

const ClipboardCardPro: React.FC<ClipboardCardProps> = ({
  label,
  badge,
  value,
  color = 'blue',
  ...rest
}) => {
  return (
    <Flex
      className='group'
      position='relative'
      flexDirection='column'
      flex={1}
      _after={{
        content: '""',
        display: 'block',
        position: 'absolute',
        inset: 0,
        backdropFilter: 'blur(3px)',
        background: 'bg/20'
      }}
      userSelect='none'
      paddingX={3}
      paddingY={1.5}
      {...rest}
    >
      <Group position='relative' zIndex={1}>
        <Text textStyle='sm'>{label}</Text>
        {badge && (
          <Badge
            fontFamily='mono'
            fontWeight='bold'
            colorPalette={color}
            size='xs'
            variant='subtle'
          >
            {badge}
          </Badge>
        )}
      </Group>
      <Skeleton background='bg.emphasized' marginY={1} variant='none'>
        <Text textStyle='2xs' fontWeight='bold'>
          {formatValue(value)}
        </Text>
      </Skeleton>
    </Flex>
  )
}

const ClipboardCard: React.FC<ClipboardCardProps> = ({
  label,
  badge,
  value,
  color = 'blue',
  ...rest
}) => {
  return (
    <Flex
      className='group'
      position='relative'
      flexDirection='column'
      flex={1}
      overflow='hidden'
      background='bg.muted'
      border='1px solid'
      borderColor='border'
      css={{ '--color': `colors.${color}.400` }}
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
      <ClipboardRoot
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
        <ClipboardTrigger asChild>
          <Flex
            position='relative'
            zIndex={1}
            flexDirection='column'
            flex={1}
            userSelect='none'
            paddingX={3}
            paddingY={1.5}
          >
            <Group>
              <Text textStyle='sm'>{label}</Text>
              {badge && (
                <Badge
                  fontFamily='mono'
                  fontWeight='bold'
                  colorPalette={color}
                  size='xs'
                  variant='subtle'
                >
                  {badge}
                </Badge>
              )}
            </Group>
            <Text
              textStyle='sm'
              marginTop={-0.5}
              fontFamily='mono'
              fontWeight='bold'
              lineClamp={1}
            >
              {formatValue(value)}
            </Text>
            <Button
              position='absolute'
              top='50%'
              right={3}
              opacity={0}
              boxShadow='inset 0 0 0px 1px {var(--color)/30}, 0 1px 0px 0px {var(--shadow-color)/10}'
              _groupHover={{
                opacity: 1
              }}
              transform='translateY(-50%)'
              cursor='initial'
              colorPalette={color}
              css={{ '--color': `colors.${color}.700` }}
              shadowColor='gray.900'
              size='2xs'
              variant='surface'
            >
              <ClipboardIndicator copied='Copied'>Copy</ClipboardIndicator>
            </Button>
          </Flex>
        </ClipboardTrigger>
      </ClipboardRoot>
    </Flex>
  )
}

ClipboardCardPro.displayName = 'ClipboardCardPro'
ClipboardCard.displayName = 'ClipboardCard'

export { ClipboardCard, ClipboardCardPro }
