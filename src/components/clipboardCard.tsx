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
  Skeleton as ChakraSkeleton,
  Flex,
  Group,
  Text,
  type FlexProps
} from '@chakra-ui/react'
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
        className='group'
        position={'relative'}
        flexDirection={'column'}
        flex={1}
        _hover={{
          backgroundColor: 'bg.subtle'
        }}
        {...rest}
      >
        <ClipboardRoot
          timeout={1500}
          value={value.toString()}
          onStatusChange={() =>
            toaster.create({
              title: `Copied ${label} : ${value}`
            })
          }
        >
          <ClipboardTrigger asChild>
            <Flex
              flexDirection={'column'}
              flex={1}
              paddingX={3}
              paddingY={1.5}
              userSelect='none'
            >
              <Group>
                <Text textStyle={'sm'}>{label}</Text>
                {badge && <Badge colorPalette={color}>{badge}</Badge>}
              </Group>
              <Text textStyle={'sm'} fontWeight={'bold'} marginTop={-1}>
                {value.toString()}
              </Text>
              <Button
                cursor={'initial'}
                variant='surface'
                size='xs'
                opacity={0}
                position={'absolute'}
                top={'50%'}
                transform={'translateY(-50%)'}
                right={3}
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
