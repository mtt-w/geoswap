import {
  Box,
  Flex,
  Grid,
  Heading,
  Icon,
  SimpleGrid,
  Span,
  Text
} from '@chakra-ui/react'
import { LuShieldCheck, LuSparkles } from 'react-icons/lu'

import { trustItems } from './data'
import {
  GradientText,
  lineStrongColor,
  nestedColor,
  raisedColor,
  SectionTag
} from './primitives'
import { Section } from './section'

const Accuracy = () => (
  <Section>
    <Grid
      templateColumns={{ base: '1fr', lg: 'minmax(0,1fr) minmax(0,1.1fr)' }}
      gap={{ base: 8, lg: 14 }}
      alignItems='center'
    >
      <Box>
        <SectionTag>Accuracy</SectionTag>
        <Heading
          as='h2'
          marginTop={4}
          fontWeight='bold'
          lineHeight='1.02'
          fontSize={{ base: '32px', md: '44px', lg: '52px' }}
        >
          Clear format and <GradientText>coordinate-order details</GradientText>
        </Heading>
        <Text
          marginTop={4}
          fontSize={{ base: 'md', md: 'lg' }}
          lineHeight='1.55'
          color='fg.muted'
        >
          GeoSwap shows the detected format, the coordinate order used, and any
          ambiguity. When a coordinate is invalid, the error explains what needs
          attention.
        </Text>
        <Flex
          display='inline-flex'
          alignItems='center'
          gap={2.5}
          marginTop={6}
          paddingX={4}
          paddingY={3}
          rounded='md'
          background={nestedColor}
          border='1px dashed'
          borderColor={lineStrongColor}
        >
          <Icon color='blue.solid' boxSize={4}>
            <LuSparkles />
          </Icon>
          <Text fontSize='sm' color='fg.muted'>
            <Span fontFamily='mono' fontWeight='bold' fontSize='xs' color='fg'>
              NULL ISLAND
            </Span>{' '}
            — (0, 0) sits in the Atlantic off West Africa.
          </Text>
        </Flex>
      </Box>
      <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3.5}>
        {trustItems.map((item) => (
          <Box
            key={item.title}
            padding={5}
            background={raisedColor}
            border='1px solid'
            borderColor='border'
            rounded='lg'
            boxShadow='xs'
          >
            <Icon color='blue.solid' boxSize={5}>
              <LuShieldCheck />
            </Icon>
            <Text fontWeight='bold' fontSize='md' marginTop={3}>
              {item.title}
            </Text>
            <Text
              fontSize='sm'
              lineHeight='1.5'
              color='fg.muted'
              marginTop={1.5}
            >
              {item.description}
            </Text>
          </Box>
        ))}
      </SimpleGrid>
    </Grid>
  </Section>
)

export { Accuracy }
