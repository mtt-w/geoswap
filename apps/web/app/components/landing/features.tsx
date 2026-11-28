import { Flex, Icon } from '@chakra-ui/react'
import type { IconType } from 'react-icons'

type Tone = 'blue' | 'lime'

// Tinted icon tile. The landing page no longer uses it; the signed-in app
// cards import it from here.
const BentoIcon = ({
  icon,
  tone = 'blue'
}: {
  icon: IconType
  tone?: Tone
}) => {
  const BentoIconGlyph = icon
  return (
    <Flex
      alignItems='center'
      justifyContent='center'
      width='42px'
      height='42px'
      color={`${tone}.fg`}
      background={`${tone}.subtle`}
      border='1px solid'
      borderColor={`${tone}.muted`}
      rounded='md'
    >
      <Icon boxSize={5}>
        <BentoIconGlyph />
      </Icon>
    </Flex>
  )
}

export { BentoIcon }
