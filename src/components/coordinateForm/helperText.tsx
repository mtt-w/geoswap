import type { CoordinateFormat } from '@/utils/parseUniversal/types'
import { Kbd } from '@chakra-ui/react'

const formatsWithSeparators = new Set<CoordinateFormat>(['DD', 'DDM', 'DMS'])

const SeparatorHint = () => (
  <>
    Separators <Kbd>,</Kbd> <Kbd>|</Kbd> <Kbd>/</Kbd> <Kbd>\</Kbd> <Kbd>_</Kbd>{' '}
    <Kbd>:</Kbd> <Kbd>space</Kbd>
  </>
)

interface HelperTextProps {
  format?: string | null
}

export const HelperText = ({ format }: HelperTextProps) => {
  if (format && formatsWithSeparators.has(format as CoordinateFormat)) {
    return <SeparatorHint />
  }

  return null
}
