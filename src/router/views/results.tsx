import 'maplibre-gl/dist/maplibre-gl.css'

import { ResultColumn } from '@/components/results'
import { Alert } from '@/components/ui'
import { useStorage } from '@/hooks/useStorage'
import { storeSubmitted, storeSubmittedValue } from '@/utils/storage'
import { Flex, Text } from '@chakra-ui/react'
import { useEffect } from 'react'

export const Results = () => {
  const { value: submitted, isLoading: submittedLoading } = useStorage(storeSubmitted)
  const { value: inputValue } = useStorage(storeSubmittedValue)
    
  useEffect(() => {
    !submittedLoading && console.log(submittedLoading, submitted)
  }, [submitted, submittedLoading])

  if (submittedLoading) {
    return <Text>Loading...</Text>
  }
  
  if (!submitted) {
    return <Alert title="No coordinates submitted" status="info">Please enter coordinates to see results.</Alert>
  }
  
  // Handle error case
  if ('error' in submitted) {
    return (
      <Alert title="Invalid Input" status="error">
        {submitted.error.message}
      </Alert>
    )
  }
  
  // Handle ambiguous coordinates (both interpretations)
  if ('interpretations' in submitted) {
    const [latLngInterp, lngLatInterp] = submitted.interpretations
    
    return (
      <Flex gap={3}>
        <Flex flex={1} direction={'column'} gap={2}>
          <ResultColumn
            inputValue={inputValue || ''}
            interpretation={lngLatInterp}
            format={'xy'}
            color='blue'
          />
        </Flex>
        <Flex flex={1} direction={'column'} gap={2}>
          <ResultColumn
            inputValue={inputValue || ''}
            interpretation={latLngInterp}
            format={'yx'}
            color='lime'
          />
        </Flex>
      </Flex>
    )
  }
  
  // Handle single unambiguous result - show only one column
  // Use the order from the parsed result to determine format and color
  const format = submitted.order === 'lng,lat' ? 'xy' : 'yx'
  const color = format === 'xy' ? 'blue' : 'lime'
  
  return (
    <Flex justify="center">
      <Flex maxW="600px" flex={1} direction={'column'} gap={2}>
        <ResultColumn
          inputValue={inputValue || ''}
          interpretation={submitted}
          format={format}
          color={color}
        />
      </Flex>
    </Flex>
  )
}
