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
      alignItems='center'
      gridGap={{ base: 8, lg: 14 }}
      gridTemplateColumns={{ base: '1fr', lg: 'minmax(0,1fr) minmax(0,1.1fr)' }}
    >
      <Box>
        <SectionTag>Accuracy</SectionTag>
        <Heading
          as='h2'
          marginTop={4}
          fontSize={{ base: '32px', md: '44px', lg: '52px' }}
          fontWeight='bold'
          lineHeight='1.02'
        >
          Clear format and <GradientText>coordinate-order details</GradientText>
        </Heading>
        <Text
          marginTop={4}
          color='fg.muted'
          fontSize={{ base: 'md', md: 'lg' }}
          lineHeight='1.55'
        >
          GeoSwap shows the detected format, the coordinate order used, and any
          ambiguity. When a coordinate is invalid, the error explains what needs
          attention.
        </Text>
        <Flex
          alignItems='center'
          gap={2.5}
          display='inline-flex'
          marginTop={6}
          background={nestedColor}
          border='1px dashed'
          borderColor={lineStrongColor}
          paddingX={4}
          paddingY={3}
          rounded='md'
        >
          <Icon boxSize={4} color='blue.solid'>
            <LuSparkles />
          </Icon>
          <Text color='fg.muted' fontSize='sm'>
            <Span color='fg' fontFamily='mono' fontSize='xs' fontWeight='bold'>
              NULL ISLAND
            </Span>{' '}
            — (0, 0) an imaginary island in the Atlantic off West Africa.
          </Text>
        </Flex>
      </Box>
      <SimpleGrid gap={3.5} columns={{ base: 1, sm: 2 }}>
        {trustItems.map((item) => (
          <Box
            key={item.title}
            padding={5}
            background={raisedColor}
            border='1px solid'
            borderColor='border'
            boxShadow='xs'
            rounded='lg'
          >
            <Icon boxSize={5} color='blue.solid'>
              <LuShieldCheck />
            </Icon>
            <Text marginTop={3} fontSize='md' fontWeight='bold'>
              {item.title}
            </Text>
            <Text
              marginTop={1.5}
              color='fg.muted'
              fontSize='sm'
              lineHeight='1.5'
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
