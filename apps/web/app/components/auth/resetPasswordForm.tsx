import { useState } from 'react'
import { PasswordInput } from '@/components/ui'
import { authClient } from '@/lib/authClient'
import { authErrorMessage, validatePassword } from '@/lib/authForm'
import { Alert, Box, Button, Field, Stack } from '@chakra-ui/react'
import { useForm } from '@tanstack/react-form'
import { LuCircleAlert, LuCircleCheck } from 'react-icons/lu'
import { href, Link } from 'react-router'

interface ResetPasswordFormProps {
  token: string
  // The token was used or has expired.
  onExpired: () => void
  // The password changed, which spends the token.
  onReset: () => void
}

const ResetPasswordForm = ({
  token,
  onExpired,
  onReset
}: ResetPasswordFormProps) => {
  const [submitError, setSubmitError] = useState<string>()
  const [isReset, setIsReset] = useState(false)

  const form = useForm({
    defaultValues: { password: '' },
    onSubmit: async ({ value }) => {
      setSubmitError(undefined)

      try {
        const result = await authClient.resetPassword({
          newPassword: value.password,
          token
        })

        if (result.error?.code === 'INVALID_TOKEN') {
          onExpired()
          return
        }

        if (result.error) {
          throw new Error(result.error.message)
        }

        onReset()
        setIsReset(true)
      } catch (error) {
        setSubmitError(authErrorMessage(error))
      }
    }
  })

  if (isReset) {
    return (
      <Stack gap={4}>
        <Alert.Root status='success' variant='subtle'>
          <Alert.Indicator>
            <LuCircleCheck />
          </Alert.Indicator>
          <Alert.Content>
            <Alert.Title>Password updated</Alert.Title>
            <Alert.Description>
              You've been signed out everywhere. Sign in with your new password.
            </Alert.Description>
          </Alert.Content>
        </Alert.Root>
        <Button layerStyle='raised' asChild colorPalette='blue' rounded='md'>
          <Link to={href('/login')}>Sign in</Link>
        </Button>
      </Stack>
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
          name='password'
          validators={{ onBlur: ({ value }) => validatePassword(value) }}
        >
          {(field) => (
            <Field.Root
              invalid={field.state.meta.isTouched && !field.state.meta.isValid}
              required
            >
              <Field.Label>New password</Field.Label>
              <PasswordInput
                autoComplete='new-password'
                name={field.name}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                value={field.state.value}
              />
              <Field.HelperText>Use 8–128 characters.</Field.HelperText>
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
              <Alert.Title>Could not reset password</Alert.Title>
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
              Update password
            </Button>
          )}
        </form.Subscribe>
      </Stack>
    </Box>
  )
}

export { ResetPasswordForm }
