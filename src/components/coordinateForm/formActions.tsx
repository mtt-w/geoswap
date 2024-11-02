import { Button, Group } from '@chakra-ui/react'
import React from 'react'
import type { FieldValues, UseFormReset } from 'react-hook-form'
import { LuUndo2 } from 'react-icons/lu'

type FormActionsProps = {
  inline: boolean
  isDirty: boolean
  isValid: boolean
  reset: UseFormReset<FieldValues>
  coordinateInputValue: any
}

export const FormActions = React.memo((props: FormActionsProps) => {
  return (
    <Group
      position={'absolute'}
      right={props.inline ? 1.5 : 2}
      bottom={props.inline ? 1.5 : 2}
      gap={1}
    >
      {props.isDirty && props.inline && (
        <Button
          className='light'
          colorPalette={'blue'}
          aria-label='Reset'
          variant='subtle'
          borderRadius={'md'}
          size={'2xs'}
          onClick={() => props.reset()}
        >
          <LuUndo2 />
        </Button>
      )}
      <Button
        colorPalette={'blue'}
        size={'2xs'}
        borderRadius={'md'}
        disabled={!props.isValid}
        hidden={props.coordinateInputValue.length === 0}
        type='submit'
      >
        Submit
      </Button>
    </Group>
  )
})
