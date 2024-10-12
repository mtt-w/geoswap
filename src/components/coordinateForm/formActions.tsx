import { Button, Group } from '@chakra-ui/react'
import React from 'react'
import type { FieldValues, UseFormReset } from 'react-hook-form'
import { LuUndo2 } from 'react-icons/lu'

type FormActionsProps = {
  inline: boolean
  isDirty: boolean
  isValid: boolean
  reset: UseFormReset<FieldValues>
  coordinateInput: any
}

export const FormActions = React.memo((props: FormActionsProps) => {
  return (
    <Group
      position={'absolute'}
      right={props.inline ? 2 : 3}
      bottom={props.inline ? 1 : 2}
      gap={1}
    >
      {props.isDirty && props.inline && (
        <Button
          colorPalette={'blue'}
          aria-label='Reset'
          variant='ghost'
          size={'xs'}
          onClick={() => props.reset()}
        >
          <LuUndo2 />
        </Button>
      )}
      <Button
        colorPalette={'blue'}
        size={'xs'}
        disabled={!props.isValid}
        hidden={props.coordinateInput.length === 0}
        type='submit'
      >
        Submit
      </Button>
    </Group>
  )
})
