import type { ReactNode } from 'react'
import { Tooltip } from '@/components/ui'
import { Button, HStack, IconButton, type StackProps } from '@chakra-ui/react'
import { LuBraces, LuGlobe, LuTable2 } from 'react-icons/lu'

import type { BulkResultsTab } from './workbenchModel'

// The three results views, in tab order, with the icons the header tabs and
// the record links share.
export const resultsTabs: Array<{
  icon: ReactNode
  label: string
  value: BulkResultsTab
}> = [
  { value: 'csv', label: 'CSV', icon: <LuTable2 /> },
  { value: 'geojson', label: 'GeoJSON', icon: <LuBraces /> },
  { value: 'map', label: 'Map', icon: <LuGlobe /> }
]

const linkLabels: Record<BulkResultsTab, string> = {
  csv: 'Show in CSV',
  geojson: 'Show in GeoJSON',
  map: 'Show on map'
}

export interface RecordLinkTargets {
  /** Whether a record's row can be shown in a view: on the map, only plotted rows. */
  canShow: (tab: BulkResultsTab, rowIndex: number) => boolean
  onShow: (tab: BulkResultsTab, rowIndex: number) => void
  /** The other views a row can be shown in, from the one it is shown in. */
  tabs: BulkResultsTab[]
}

interface RecordLinksProps extends StackProps {
  // Icon buttons, for a table cell or a card header, rather than labelled ones.
  compact?: boolean
  links: RecordLinkTargets
  rowIndex: number
}

// Links from one exported row to the same row in the other results views.
export const RecordLinks = ({
  compact = false,
  links,
  rowIndex,
  ...rest
}: RecordLinksProps) => (
  <HStack gap={compact ? 0.5 : 1.5} {...rest}>
    {resultsTabs
      .filter(
        ({ value }) =>
          links.tabs.includes(value) && links.canShow(value, rowIndex)
      )
      .map(({ icon, label, value }) =>
        compact ? (
          <Tooltip key={value} content={linkLabels[value]}>
            <IconButton
              color='fg.muted'
              aria-label={linkLabels[value]}
              onClick={() => links.onShow(value, rowIndex)}
              size='2xs'
              variant='ghost'
            >
              {icon}
            </IconButton>
          </Tooltip>
        ) : (
          <Button
            key={value}
            flex={1}
            onClick={() => links.onShow(value, rowIndex)}
            size='xs'
            variant='outline'
          >
            {icon}
            {label}
          </Button>
        )
      )}
  </HStack>
)
