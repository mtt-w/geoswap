import 'maplibre-gl/dist/maplibre-gl.css'

import { ResultColumn } from '@/components/results'
import { Alert } from '@/components/ui'
import type { ValidationResult } from '@/utils/validateCoordinates'
import { Flex } from '@chakra-ui/react'
import React, { useMemo } from 'react'

import { useStorage } from '@plasmohq/storage/hook'

export const Results = () => {
  const [submitted, _setSubmitted, { isLoading: submittedLoading }] =
    useStorage<ValidationResult>('submitted')
  const trimValue =
    !submittedLoading && submitted ? submitted.submittedTrim : ''
  const coordinatePair =
    !submittedLoading && submitted ? submitted.coordinates : {}
  console.log({ submitted })
  const lngLat = useMemo(() => coordinatePair?.lngLat, [coordinatePair])
  const latLng = useMemo(() => coordinatePair?.latLng, [coordinatePair])
  return (
    <>
      {submittedLoading && 'Loading...'}
      {!submittedLoading && Object.keys(coordinatePair).length > 0 && (
        <Flex gap={3}>
          <Flex flex={1} direction={'column'} gap={2}>
            {lngLat ? (
              <ResultColumn
                trimValue={trimValue}
                format={'xy'}
                coordinates={lngLat}
                color='blue'
              />
            ) : (
              <Alert
                title={`${trimValue} as Longitude, Latitude is invalid`}
                closable
              >
                Latitude ranges between -90° and 90°. Longitude between -180°
                and 180°.
              </Alert>
            )}
          </Flex>
          <Flex flex={1} direction={'column'} gap={2}>
            {latLng ? (
              <ResultColumn
                trimValue={trimValue}
                format={'yx'}
                coordinates={latLng}
                color='lime'
              />
            ) : (
              <Alert
                title={`${trimValue} as Latitude, Longitude is invalid`}
                status={'warning'}
                variant='surface'
              >
                Latitude ranges between -90° and 90°. Longitude between -180°
                and 180°.
              </Alert>
            )}
          </Flex>
        </Flex>
      )}
    </>
  )
}
