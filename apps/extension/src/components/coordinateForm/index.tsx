import { useEffect, useState } from 'react'
import { useStorage } from '@/hooks/useStorage'
import {
  storeSelectedFormat,
  storeSubmitted,
  storeSubmittedValue
} from '@/utils/storage'
import {
  chakra,
  Icon,
  Input,
  InputGroup,
  Kbd,
  type HTMLChakraProps
} from '@chakra-ui/react'
import type { CoordinateFormat } from '@geoswap/core'
import {
  formatHintFor,
  readingsErrorId,
  surfaceColor
} from '@geoswap/ui/converter'
import { useForm } from '@tanstack/react-form'
import { LuSearch } from 'react-icons/lu'

import { FormActions } from './formActions'
import { useSubmitCoordinates } from './useSubmitCoordinates'

export { useSubmitCoordinates }

// The top bar's coordinate input, as in the web app's top bar, with the
// format select beside it.
const CoordinateForm = (props: HTMLChakraProps<'form'>) => {
  const submit = useSubmitCoordinates()
  const { value: submittedValue } = useStorage(storeSubmittedValue)
  const { value: storedSelectedFormat } = useStorage(storeSelectedFormat)
  const { value: submitted } = useStorage(storeSubmitted)
  const [selectedFormat, setSelectedFormat] =
    useState<CoordinateFormat>('Unknown')

  const form = useForm({
    defaultValues: { coordinateInput: '' },
    onSubmit: ({ value }) => submit(value.coordinateInput, selectedFormat)
  })

  // Follow the stored input when it changes underneath: on open, and when an
  // example or a map point is converted.
  useEffect(() => {
    if (submittedValue !== null) {
      form.setFieldValue('coordinateInput', submittedValue)
    }
  }, [form, submittedValue])

  useEffect(() => {
    setSelectedFormat((storedSelectedFormat as CoordinateFormat) || 'Unknown')
  }, [storedSelectedFormat])

  return (
    <chakra.form
      alignItems='center'
      gap={1.5}
      display='flex'
      role='search'
      aria-label='Convert a coordinate'
      onSubmit={(event) => {
        event.preventDefault()
        form.handleSubmit()
      }}
      {...props}
    >
      <form.Field name='coordinateInput'>
        {(field) => {
          // The converted input couldn't be read: the readings card says why.
          const invalid =
            !!submitted &&
            'error' in submitted &&
            field.state.value.trim() === submittedValue
          return (
            <InputGroup
              flex={1}
              endElement={
                field.state.value.trim() ? (
                  // The Enter hint doubles as the submit button.
                  <Kbd
                    color='fg.subtle'
                    _hover={{ color: 'fg' }}
                    cursor='pointer'
                    asChild
                    focusVisibleRing='outside'
                    size='sm'
                    variant='outline'
                  >
                    <chakra.button aria-label='Convert' type='submit'>
                      ↵
                    </chakra.button>
                  </Kbd>
                ) : null
              }
              startElement={
                <Icon boxSize={4} color='fg.subtle'>
                  <LuSearch />
                </Icon>
              }
            >
              <Input
                fontFamily='mono'
                fontSize='13px'
                background={surfaceColor}
                borderColor='border'
                _placeholder={{ fontFamily: 'body', color: 'fg.subtle' }}
                aria-describedby={invalid ? readingsErrorId : undefined}
                aria-invalid={invalid || undefined}
                aria-label='Coordinate to convert'
                autoComplete='off'
                autoFocus
                enterKeyHint='go'
                onBlur={field.handleBlur}
                // The format select follows the input while typing. Display
                // only: parsing waits for submit.
                onChange={(event) => {
                  field.handleChange(event.target.value)
                  setSelectedFormat(formatHintFor(event.target.value))
                }}
                placeholder='Enter a coordinate…'
                rounded='md'
                size='sm'
                spellCheck={false}
                value={field.state.value}
              />
            </InputGroup>
          )
        }}
      </form.Field>
      <FormActions
        selectedFormat={selectedFormat}
        onFormatChange={setSelectedFormat}
      />
    </chakra.form>
  )
}

CoordinateForm.displayName = 'CoordinateForm'

export { CoordinateForm }
