import { Flex, type FlexProps } from '@chakra-ui/react'

const PageWrapper = (props: FlexProps) => {
  return (
    <Flex
      alignItems={'center'}
      justifyContent={'center'}
      flexDirection={'column'}
      flex={1}
      gap={4}
      padding={4}
      {...props}
    >
      {props.children}
    </Flex>
  )
}

export { PageWrapper }
