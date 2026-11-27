import { useState } from 'react'
import { PasswordInput } from '@/components/ui'
import { appEntryPath } from '@/lib/appEntry'
import { authClient } from '@/lib/authClient'
import { validateEmail, validateName, validatePassword } from '@/lib/authForm'
import {
  Alert,
  Box,
  Button,
  Field,
  Flex,
  Icon,
  Input,
  Separator,
  Stack,
  Text
} from '@chakra-ui/react'
import { useForm } from '@tanstack/react-form'
import { FaGoogle } from 'react-icons/fa'
import { LuCircleAlert } from 'react-icons/lu'
import { useNavigate } from 'react-router'

interface AuthFormProps {
  mode: 'login' | 'signup'
}

function errorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message
  }

  return 'Please try again.'
}

const AuthForm = ({ mode }: AuthFormProps) => {
  const navigate = useNavigate()
  const [submitError, setSubmitError] = useState<string>()
  const [isGooglePending, setIsGooglePending] = useState(false)
  const isSignup = mode === 'signup'

  const form = useForm({
    defaultValues: {
      name: '',
      email: '',
      password: ''
    },
    onSubmit: async ({ value }) => {
      setSubmitError(undefined)

      try {
        const result = isSignup
          ? await authClient.signUp.email({
              name: value.name.trim(),
              email: value.email.trim(),
              password: value.password,
              callbackURL: appEntryPath
            })
          : await authClient.signIn.email({
              email: value.email.trim(),
              password: value.password,
              callbackURL: appEntryPath
            })

        if (result.error) {
          throw new Error(result.error.message)
        }

        navigate(appEntryPath)
      } catch (error) {
        setSubmitError(errorMessage(error))
      }
    }
  })

  const signInWithGoogle = async () => {
    setSubmitError(undefined)
    setIsGooglePending(true)

    try {
      const result = await authClient.signIn.social({
        provider: 'google',
        callbackURL: appEntryPath
      })

      if (result.error) {
        throw new Error(result.error.message)
      }
    } catch (error) {
      setSubmitError(errorMessage(error))
      setIsGooglePending(false)
    }
  }

  return (
    <Stack gap={5}>
      <Button
        loading={isGooglePending}
        onClick={signInWithGoogle}
        type='button'
        variant='outline'
      >
        <Icon>
          <FaGoogle />
        </Icon>
        Continue with Google
      </Button>

      <Flex alignItems='center' gap={3}>
        <Separator flex={1} />
        <Text color='fg.muted' fontSize='sm'>
          or continue with email
        </Text>
        <Separator flex={1} />
      </Flex>

      <Box
        as='form'
        onSubmit={(event) => {
          event.preventDefault()
          form.handleSubmit()
        }}
      >
        <Stack gap={4}>
          {isSignup ? (
            <form.Field
              name='name'
              validators={{ onBlur: ({ value }) => validateName(value) }}
            >
              {(field) => (
                <Field.Root
                  invalid={
                    field.state.meta.isTouched && !field.state.meta.isValid
                  }
                  required
                >
                  <Field.Label>Name</Field.Label>
                  <Input
                    autoComplete='name'
                    name={field.name}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder='Your name'
                    value={field.state.value}
                  />
                  <Field.ErrorText>
                    {field.state.meta.errors.join(', ')}
                  </Field.ErrorText>
                </Field.Root>
              )}
            </form.Field>
          ) : null}

          <form.Field
            name='email'
            validators={{ onBlur: ({ value }) => validateEmail(value) }}
          >
            {(field) => (
              <Field.Root
                invalid={
                  field.state.meta.isTouched && !field.state.meta.isValid
                }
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

          <form.Field
            name='password'
            validators={{ onBlur: ({ value }) => validatePassword(value) }}
          >
            {(field) => (
              <Field.Root
                invalid={
                  field.state.meta.isTouched && !field.state.meta.isValid
                }
                required
              >
                <Field.Label>Password</Field.Label>
                <PasswordInput
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  name={field.name}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  value={field.state.value}
                />
                {isSignup ? (
                  <Field.HelperText>Use 8–128 characters.</Field.HelperText>
                ) : null}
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
                <Alert.Title>
                  {isSignup ? 'Could not create account' : 'Could not sign in'}
                </Alert.Title>
                <Alert.Description>{submitError}</Alert.Description>
              </Alert.Content>
            </Alert.Root>
          ) : null}

          <form.Subscribe
            selector={(state) => [state.canSubmit, state.isSubmitting] as const}
          >
            {([canSubmit, isSubmitting]) => (
              <Button
                colorPalette='blue'
                disabled={!canSubmit}
                loading={isSubmitting}
                type='submit'
              >
                {isSignup ? 'Create account' : 'Sign in'}
              </Button>
            )}
          </form.Subscribe>
        </Stack>
      </Box>
    </Stack>
  )
}

export { AuthForm }
