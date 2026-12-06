import { useState } from 'react'
import { authClient } from '@/lib/authClient'
import { authErrorMessage, validateEmail } from '@/lib/authForm'
import { Alert, Box, Button, Field, Input, Stack } from '@chakra-ui/react'
import { useForm } from '@tanstack/react-form'
import { LuCircleAlert, LuMailCheck } from 'react-icons/lu'
import { href } from 'react-router'

const ForgotPasswordForm = () => {
  const [submitError, setSubmitError] = useState<string>()
  const [sentTo, setSentTo] = useState<string>()

  const form = useForm({
    defaultValues: { email: '' },
    onSubmit: async ({ value }) => {
      setSubmitError(undefined)
      const email = value.email.trim()

      try {
        const result = await authClient.requestPasswordReset({
          email,
          redirectTo: href('/reset-password')
        })

        if (result.error) {
          throw new Error(result.error.message)
        }

        setSentTo(email)
      } catch (error) {
        setSubmitError(authErrorMessage(error))
      }
    }
  })

  // The server answers the same way whether or not the account exists, so
  // this message must not claim that it does.
  if (sentTo) {
    return (
      <Alert.Root status='info' variant='subtle'>
        <Alert.Indicator>
          <LuMailCheck />
        </Alert.Indicator>
        <Alert.Content>
          <Alert.Title>Check your inbox</Alert.Title>
          <Alert.Description>
            If there's a GeoSwap account for {sentTo}, we sent it a link to
            reset the password. The link expires in 1 hour.
          </Alert.Description>
        </Alert.Content>
      </Alert.Root>
    )
  }

  return (
    <Box
      as='form'
      onSubmit={(event) => {
        event.preventDefault()
        form.handleSubmit()
      }}
    >
      <Stack gap={4}>
        <form.Field
          name='email'
          validators={{ onBlur: ({ value }) => validateEmail(value) }}
        >
          {(field) => (
            <Field.Root
              invalid={field.state.meta.isTouched && !field.state.meta.isValid}
              required
            >
              <Field.Label>Email address</Field.Label>
              <Input
                autoComplete='email'
                name={field.name}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                placeholder='you@example.com'
                type='email'
                value={field.state.value}
              />
              <Field.ErrorText>
                {field.state.meta.errors.join(', ')}
              </Field.ErrorText>
            </Field.Root>
          )}
        </form.Field>

        {submitError ? (
          <Alert.Root status='error' variant='subtle'>
            <Alert.Indicator>
              <LuCircleAlert />
            </Alert.Indicator>
            <Alert.Content>
              <Alert.Title>Could not send reset link</Alert.Title>
              <Alert.Description>{submitError}</Alert.Description>
            </Alert.Content>
          </Alert.Root>
        ) : null}

        <form.Subscribe
          selector={(state) => [state.canSubmit, state.isSubmitting] as const}
        >
          {([canSubmit, isSubmitting]) => (
            <Button
              layerStyle='raised'
              colorPalette='blue'
              disabled={!canSubmit}
              loading={isSubmitting}
              rounded='md'
              type='submit'
            >
              Send reset link
            </Button>
          )}
        </form.Subscribe>
      </Stack>
    </Box>
  )
}

export { ForgotPasswordForm }
