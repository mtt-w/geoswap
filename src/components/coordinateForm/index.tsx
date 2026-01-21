import React, { useEffect } from 'react'
import { Field } from '@/components/ui'
import { useStorage } from '@/hooks/useStorage'
import { parseUniversal } from '@/utils/parseUniversal'
import { storeSubmitted, storeSubmittedValue } from '@/utils/storage'
import { Box, Input } from '@chakra-ui/react'
import { useForm } from '@tanstack/react-form'
import { useNavigate } from 'react-router'

import { FormActions } from './formActions'
import { FormAlert } from './formAlert'
import { HelperText } from './helperText'

interface FormValues {
  coordinateInput: string
}

const CoordinateForm = ({ inline }: { inline?: boolean }) => {
  const navigation = useNavigate()
  const {
    value: submitted,
    setValue: setSubmitted,
    fallback,
    isLoading
  } = useStorage(storeSubmittedValue)

  useEffect(() => {
    console.log(submitted, fallback)
  }, [submitted, fallback])

  const form = useForm({
    defaultValues: {
      coordinateInput: submitted || ''
    },
    onSubmit: async ({ value }) => {
      const input = value.coordinateInput.trim()

      // Clear any old results first
      await storeSubmitted.setValue(undefined as any)

      // Store the new input
      setSubmitted(input)

      // Parse coordinates with parseUniversal
      const parseResult = parseUniversal(input)
      await storeSubmitted.setValue(parseResult)

      console.log('Parsed result:', parseResult)

      // Always navigate to results (even for errors)
      navigation('/results')
    }
  })

  return (
    <>
      <Box
        as='form'
        minWidth={'350px'}
        position={'relative'}
        zIndex={1}
        onSubmit={(e) => {
          e.preventDefault()
          form.handleSubmit()
        }}
      >
        <form.Field name='coordinateInput'>
          {(field) => (
            <Field
              label={!inline && 'Coordinates'}
              helperText={!inline && <HelperText />}
              gap={1}
            >
              <Input
                placeholder={inline ? 'Coordinates' : undefined}
                borderRadius={'lg'}
                borderBottomRadius={!inline ? 0 : undefined}
                color={'fg'}
                background={'bg'}
                borderBottom={!inline ? 'none' : undefined}
                paddingRight={20}
                size={inline ? 'sm' : 'md'}
                className='light'
                focusRingColor={'blue.500/50'}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </Field>
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state}>
          {(state) => {
            console.log('Form state:', state)
            return (
              <>
                <FormActions
                  inline
                  isValid={state.isValid}
                  isDirty={state.fieldMeta.coordinateInput?.isDirty || false}
                  resetHandler={form.reset}
                />
              </>
            )
          }}
        </form.Subscribe>
        {/* <FormAlert validation={{ ...validation, isValid }} inline={inline} /> */}
      </Box>
    </>
  )

  // const {
  //   value: submitted,
  //   setValue: setSubmitted,
  //   key,
  //   isLoading: submittedLoading,
  //   error,
  //   removeValue
  // } = useStorage(storeSubmitted)

  // const {
  //   register,
  //   handleSubmit,
  //   watch,
  //   reset,
  //   formState: { isDirty }
  // } = useForm<FormValues>({
  //   values: {
  //     coordinateInput:
  //       !submittedLoading && submitted ? submitted.submittedRaw : ''
  //   }
  // })
  // const watchInput = watch('coordinateInput')
  // const validation = validateCoordinates(watchInput)

  // const isValid = !isDirty || validation.isValid

  // const onSubmit = (data: { coordinateInput: string }) => {
  //   setSubmitted(validation)
  //   navigation('/results')
  // }

  // return (
  //   <Box
  //     position={'relative'}
  //     background={!isValid && inline && 'orange.100'}
  //     borderTopRadius={'xl'}
  //     width={'100%'}
  //     maxWidth={500}
  //     top={!inline && -4}
  //     margin={inline ? 'unset' : 'auto'}
  //   >
  //     <Box
  //       as='form'
  //       minWidth={'350px'}
  //       position={'relative'}
  //       zIndex={1}
  //       onSubmit={handleSubmit(onSubmit)}
  //     >
  //       <Field
  //         label={!inline && 'Coordinates'}
  //         helperText={!inline && <HelperText />}
  //         gap={1}
  //       >
  //         <Input
  //           {...register('coordinateInput')}
  //           placeholder={inline && 'Coordinates'}
  //           borderRadius={'lg'}
  //           borderBottomRadius={!inline && 0}
  //           color={'fg'}
  //           background={'bg'}
  //           borderBottom={!inline && 'none'}
  //           paddingRight={20}
  //           size={inline ? 'sm' : 'md'}
  //           className='light'
  //           focusRingColor={'blue.500/50'}
  //         />
  //       </Field>
  //       <FormActions
  //         inline={inline}
  //         isDirty={isDirty}
  //         isValid={isValid}
  //         reset={reset}
  //         coordinateInputValue={watchInput}
  //       />
  //     </Box>
  //     <FormAlert validation={{ ...validation, isValid }} inline={inline} />
  //   </Box>
  // )
}

CoordinateForm.displayName = 'CoordinateForm'

export { CoordinateForm }
