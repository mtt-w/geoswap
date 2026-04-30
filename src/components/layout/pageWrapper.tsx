import { Flex, FlexProps } from '@chakra-ui/react'

const PageWrapper = (props: FlexProps) => {
  return (
    <Flex
      padding={4}
      alignItems={'center'}
      justifyContent={'center'}
      flexDirection={'column'}
      flex={1}
      gap={4}
      {...props}
    >
      {props.children}
    </Flex>
  )
}

export { PageWrapper }
