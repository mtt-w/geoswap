import type { CoordinateFormat } from '@/utils/parseUniversal/types'
import { Kbd, Text } from '@chakra-ui/react'

const formatsWithSeparators = new Set<CoordinateFormat>(['DD', 'DDM', 'DMS'])
type HelperTextKind = 'separator' | 'utm'

const SeparatorHint = () => (
  <>
    Separators <Kbd>,</Kbd> <Kbd>|</Kbd> <Kbd>/</Kbd> <Kbd>\</Kbd> <Kbd>_</Kbd>{' '}
    <Kbd>:</Kbd> <Kbd>space</Kbd>
  </>
)

const UtmHint = () => <>Accepts standard UTM or banded UTM</>

interface HelperTextProps {
  format?: string | null
}

export const getHelperTextKind = (
  format?: string | null
): HelperTextKind | null => {
  if (format && formatsWithSeparators.has(format as CoordinateFormat)) {
    return 'separator'
  }

  if (format === 'UTM') {
    return 'utm'
  }

  return null
}

export const HelperText = ({ format }: HelperTextProps) => {
  const kind = getHelperTextKind(format)

  if (kind === 'separator') {
    return (
      <Text lineHeight={'22px'}>
        <SeparatorHint />
      </Text>
    )
  }

  if (kind === 'utm') {
    return (
      <Text lineHeight={'22px'}>
        <UtmHint />
      </Text>
    )
  }

  return null
}
