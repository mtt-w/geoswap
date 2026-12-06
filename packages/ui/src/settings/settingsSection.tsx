import type { ReactNode } from 'react'
import { Flex, Heading, Stack, Text, type FlexProps } from '@chakra-ui/react'

interface SettingsSectionProps {
  // Controls on the label's line, such as a count or a reset button.
  aside?: ReactNode
  children: ReactNode
  id?: string
  label: string
}

// One group of settings, as in Linear's settings: a small mono label like the
// bulk rail's, then flat rows in one hairline box, divided by hairlines.
export const SettingsSection = ({
  aside,
  children,
  id,
  label
}: SettingsSectionProps) => (
  <Stack as='section' gap={2.5} aria-label={label} id={id}>
    <Flex alignItems='center' justifyContent='space-between' gap={2}>
      <Heading
        as='h3'
        color='fg.muted'
        fontFamily='mono'
        fontSize='xs'
        fontWeight='normal'
        letterSpacing='0.06em'
        textTransform='uppercase'
      >
        {label}
      </Heading>
      {aside}
    </Flex>
    <Stack
      gap={0}
      borderWidth={1}
      borderColor='border'
      divideColor='border'
      divideY='1px'
      rounded='lg'
    >
      {children}
    </Stack>
  </Stack>
)

interface SettingRowProps extends Omit<FlexProps, 'title'> {
  children?: ReactNode
  description?: ReactNode
  // Before the text, such as an avatar.
  leading?: ReactNode
  title: ReactNode
  // Wide controls drop under the text on small screens.
  wide?: boolean
}

// A setting: its name and a short note on the left, the control on the right.
export const SettingRow = ({
  children,
  description,
  leading,
  title,
  wide = false,
  ...rest
}: SettingRowProps) => (
  <Flex
    alignItems={wide ? { base: 'flex-start', sm: 'center' } : 'center'}
    justifyContent='space-between'
    flexDirection={wide ? { base: 'column', sm: 'row' } : 'row'}
    gap={{ base: 3, sm: 6 }}
    paddingX={4}
    paddingY={3}
    {...rest}
  >
    <Flex alignItems='center' flex={1} gap={3}>
      {leading}
      <Stack flex={1} gap={0.5}>
        <Text as='div' fontSize='sm' fontWeight='medium'>
          {title}
        </Text>
        {description ? (
          // A long unbroken value, such as an email address, wraps rather
          // than pushing the control off a phone's screen.
          <Text
            as='div'
            color='fg.muted'
            fontSize='13px'
            overflowWrap='anywhere'
          >
            {description}
          </Text>
        ) : null}
      </Stack>
    </Flex>
    {children}
  </Flex>
)
