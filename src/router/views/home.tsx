import { useEffect, useState } from 'react'
import { PageWrapper } from '@/components'
import { CoordinateForm } from '@/components/coordinateForm'
import { Alert } from '@/components/ui'
import { useStorage } from '@/hooks/useStorage'
import { storeSubmitted } from '@/utils/storage'
import type { ValidationResult } from '@/utils/validateCoordinates'
import { Box, Flex, Tag, Text } from '@chakra-ui/react'
import { LuSparkles } from 'react-icons/lu'
import { Navigate } from 'react-router'

export const Home = () => {
  const { value: submitted } = useStorage(storeSubmitted)

  if (submitted && !('error' in submitted)) {
    return <Navigate to='/results' replace />
  }

  return (
    <PageWrapper gap={2}>
      <Box marginTop='auto' />
      <CoordinateForm />

      {submitted && 'error' in submitted && (
        <Alert
          maxW={'500px'}
          title={submitted.error.code.replaceAll('_', ' ').toLocaleLowerCase()}
          status='info'
          variant='surface'
          colorPalette='orange'
        >
          {submitted.error.message}
        </Alert>
      )}
      <Flex
        paddingX={2}
        paddingY={2}
        bg='blue.subtle'
        borderRadius={'sm'}
        border='1px solid'
        borderColor='blue.muted'
        color='fg.info'
        gap={2}
        mt={'auto'}
      >
        <Tag.Root colorPalette={'blue'} variant='solid'>
          <Tag.StartElement>
            <LuSparkles />
          </Tag.StartElement>
          <Tag.Label>Did you know</Tag.Label>
        </Tag.Root>
        <Text fontSize={'sm'}>
          Latitude ranges between -90° and 90°. Longitude between -180° and 180°
        </Text>
      </Flex>
    </PageWrapper>
  )
}
