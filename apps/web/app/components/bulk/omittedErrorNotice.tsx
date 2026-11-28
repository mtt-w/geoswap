import type { BulkOmittedErrorEntry } from '@/lib/bulk/types'
import { Badge, Flex, Icon, Text, type FlexProps } from '@chakra-ui/react'
import { LuEyeOff } from 'react-icons/lu'

const interpretationLabels = { yx: ' (Y,X)', xy: ' (X,Y)', 'n/a': '' }

const policyLabels = {
  all: 'all error rows are kept',
  'failed-inputs': 'failed alternatives are omitted',
  none: 'all error rows are omitted'
}

// Preview only: explains a sampled result the export will leave out.
export const OmittedErrorNotice = ({
  entry,
  ...rest
}: { entry: BulkOmittedErrorEntry } & FlexProps) => (
  <Flex alignItems='flex-start' gap={2.5} color='fg.muted' {...rest}>
    <Icon flexShrink={0} boxSize={3.5} marginTop={0.5}>
      <LuEyeOff />
    </Icon>
    <Text fontSize='xs' lineHeight='tall' whiteSpace='normal'>
      <Badge marginRight={2} colorPalette='gray' size='xs' variant='outline'>
        Preview only · not exported
      </Badge>
      Record {entry.sourceIndex + 1}
      {interpretationLabels[entry.interpretation]} would produce an error row,
      but {policyLabels[entry.errorRows]}: {entry.error}
    </Text>
  </Flex>
)
