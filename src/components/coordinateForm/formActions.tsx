import React from 'react'
import { Button, Group } from '@chakra-ui/react'
import { FormState } from '@tanstack/react-form'
import { LuUndo2 } from 'react-icons/lu'

interface FormActionsProps
  extends FormState<{
    coordinateInput: string
  }> {
  inline?: boolean
  resetHandler: (
    values?: { coordinateInput: string },
    opts?: { keepDefaultValues: boolean | undefined }
  ) => void
}

export const FormActions = React.memo((props: FormActionsProps) => {
  const { fieldMeta } = props
  return (
    <Group
      position={'absolute'}
      right={props.inline ? 1.5 : 2}
      bottom={props.inline ? 1.5 : 2}
      gap={1}
    >
      {fieldMeta.coordinateInput?.isDirty && props.inline && (
        <Button
          className='light'
          colorPalette={'blue'}
          aria-label='Reset'
          variant='subtle'
          borderRadius={'md'}
          size={'2xs'}
          onClick={() => props.resetHandler}
        >
          <LuUndo2 />
        </Button>
      )}
      <Button
        colorPalette={'blue'}
        size={'2xs'}
        borderRadius={'md'}
        disabled={!props.isValid}
        // hidden={props.coordinateInputValue.length === 0}
        type='submit'
      >
        Submit
      </Button>
    </Group>
  )
})
