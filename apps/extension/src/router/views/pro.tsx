import { PageWrapper } from '@/components/layout'
import { Box, Heading, Stack, Text } from '@chakra-ui/react'

export const Pro = () => {
  return (
    <PageWrapper alignItems={'stretch'} justifyContent={'center'}>
      <Box width={'100%'} maxWidth={'520px'} marginX={'auto'}>
        <Stack gap={3}>
          <Heading textStyle={'2xl'}>GeoSwap Pro</Heading>
          <Text color={'fg.muted'}>
            Pro features are coming soon. This page will include account
            upgrades and access to advanced coordinate tools when they are
            ready.
          </Text>
        </Stack>
      </Box>
    </PageWrapper>
  )
}
