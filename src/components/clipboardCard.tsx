import {
  ClipboardIndicator,
  ClipboardRoot,
  ClipboardTrigger,
  Skeleton,
  toaster
} from '@/components/ui'
import {
  Badge,
  Button,
  Flex,
  Group,
  Text,
  type FlexProps
} from '@chakra-ui/react'
import noiseImage from 'data-base64:@/assets/noise.png'
import React from 'react'

type ClipboardCardProps = FlexProps & {
  label: string
  badge?: string
  value: number | string
  color: string
}

const ClipboardCardPro: React.FC<ClipboardCardProps> = React.memo(
  ({ label, badge, value, color, ...rest }) => {
    return (
      <Flex
        className='group'
        position={'relative'}
        flexDirection={'column'}
        flex={1}
        paddingX={3}
        paddingY={1.5}
        userSelect='none'
        _after={{
          content: '""',
          display: 'block',
          position: 'absolute',
          inset: 0,
          backdropFilter: 'blur(3px)',
          background: 'bg/20'
        }}
        {...rest}
      >
        <Group position='relative' zIndex={1}>
          <Text textStyle={'sm'}>{label}</Text>
          {badge && <Badge colorPalette={color}>{badge}</Badge>}
        </Group>
        <Skeleton variant='none' background={'bg.emphasized'} marginY={1}>
          <Text textStyle={'2xs'} fontWeight={'bold'}>
            {value.toString()}
          </Text>
        </Skeleton>
      </Flex>
    )
  }
)

const ClipboardCard: React.FC<ClipboardCardProps> = React.memo(
  ({ label, badge, value, color, ...rest }) => {
    return (
      <Flex
        css={{ '--color': `colors.${color}.400` }}
        className='group'
        position={'relative'}
        flexDirection={'column'}
        flex={1}
        background={'bg.muted'}
        borderRadius={'xl'}
        border={'1px solid'}
        borderColor={'border'}
        transition={''}
        overflow={'hidden'}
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
          bgImage: `radial-gradient(60% 70% at 100% 50%, {var(--color)/20} 0%, transparent 100%)`,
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
      >
        <ClipboardRoot
          timeout={1500}
          value={value.toString()}
          onStatusChange={() =>
            toaster.create({
              title: `Copied to clipboard`,
              description: `${value}`,
              meta: { closable: true }
            })
          }
        >
          <ClipboardTrigger asChild>
            <Flex
              flexDirection={'column'}
              flex={1}
              paddingX={3}
              paddingY={1.5}
              userSelect={'none'}
              position={'relative'}
              zIndex={1}
            >
              <Group>
                <Text textStyle={'sm'}>{label}</Text>
                {badge && (
                  <Badge
                    colorPalette={color}
                    fontFamily={'mono'}
                    fontWeight={'bold'}
                    variant={'subtle'}
                  >
                    {badge}
                  </Badge>
                )}
              </Group>
              <Text
                textStyle={'sm'}
                fontWeight={'bold'}
                marginTop={-0.5}
                fontFamily={'mono'}
              >
                {value.toString()}
              </Text>
              <Button
                css={{ '--color': `colors.${color}.700` }}
                cursor={'initial'}
                variant='surface'
                size='2xs'
                opacity={0}
                position={'absolute'}
                top={'50%'}
                transform={'translateY(-50%)'}
                right={3}
                colorPalette={color}
                shadowColor={'gray.900'}
                boxShadow={
                  'inset 0 0 0px 1px {var(--color)/30}, 0 1px 0px 0px {var(--shadow-color)/10}'
                }
                _groupHover={{
                  opacity: 1
                }}
              >
                <ClipboardIndicator copied={'Copied'}>Copy</ClipboardIndicator>
              </Button>
            </Flex>
          </ClipboardTrigger>
        </ClipboardRoot>
      </Flex>
    )
  }
)

ClipboardCardPro.displayName = 'ClipboardCardPro'
ClipboardCard.displayName = 'ClipboardCard'

export { ClipboardCard, ClipboardCardPro }
