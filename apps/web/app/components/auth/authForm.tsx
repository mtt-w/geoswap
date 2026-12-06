import { useState } from 'react'
import { PasswordInput } from '@/components/ui'
import { appEntryPath } from '@/lib/appEntry'
import { authClient } from '@/lib/authClient'
import {
  authErrorMessage,
  validateEmail,
  validateName,
  validatePassword
} from '@/lib/authForm'
import {
  Alert,
  Box,
  Button,
  Link as ChakraLink,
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
import { LuCircleAlert, LuMailCheck } from 'react-icons/lu'
import { href, Link, useNavigate } from 'react-router'

interface AuthFormProps {
  mode: 'login' | 'signup'
}

const AuthForm = ({ mode }: AuthFormProps) => {
  const navigate = useNavigate()
  const [submitError, setSubmitError] = useState<string>()
  const [isGooglePending, setIsGooglePending] = useState(false)
  // The address a verification link went to, while it waits to be opened.
  const [verificationSentTo, setVerificationSentTo] = useState<string>()
  const isSignup = mode === 'signup'

  const form = useForm({
    defaultValues: {
      name: '',
      email: '',
      password: ''
    },
    onSubmit: async ({ value }) => {
      setSubmitError(undefined)
      const email = value.email.trim()

      // Where the emailed verification link lands. /login sends a now
      // signed-in user on into the app, and shows the error when the link has
      // expired. A protected page would bounce to /login and drop the error.
      const callbackURL = href('/login')

      try {
        const result = isSignup
          ? await authClient.signUp.email({
              name: value.name.trim(),
              email,
              password: value.password,
              callbackURL
            })
          : await authClient.signIn.email({
              email,
              password: value.password,
              callbackURL
            })

        // An unverified sign-in is refused, and the server sends a new link.
        if (result.error?.code === 'EMAIL_NOT_VERIFIED') {
          setVerificationSentTo(email)
          return
        }

        if (result.error) {
          throw new Error(result.error.message)
        }

        // Sign-up starts no session until the email is verified. Signing up
        // with an address that already has an account looks the same, so the
        // copy below can't promise an email went out.
        if (!result.data.token) {
          setVerificationSentTo(email)
          return
        }

        navigate(appEntryPath)
      } catch (error) {
        setSubmitError(authErrorMessage(error))
      }
    }
  })

  const signInWithGoogle = async () => {
    setSubmitError(undefined)
    setIsGooglePending(true)

    try {
      // A failure, such as an email that already has an account Google
      // isn't linked to, comes back to /login with ?error=.
      const result = await authClient.signIn.social({
        provider: 'google',
        callbackURL: appEntryPath,
        errorCallbackURL: href('/login')
      })

      if (result.error) {
        throw new Error(result.error.message)
      }
    } catch (error) {
      setSubmitError(authErrorMessage(error))
      setIsGooglePending(false)
    }
  }

  if (verificationSentTo) {
    return (
      <Alert.Root status='info' variant='subtle'>
        <Alert.Indicator>
          <LuMailCheck />
        </Alert.Indicator>
        <Alert.Content>
          <Alert.Title>Check your inbox</Alert.Title>
          <Alert.Description>
            {isSignup ? (
              <>
                If {verificationSentTo} is new to GeoSwap, we sent it a link to
                finish creating your account. The link expires in 1 hour.
                Already have an account?{' '}
                <ChakraLink fontWeight='semibold' asChild>
                  <Link to={href('/login')}>Sign in</Link>
                </ChakraLink>{' '}
                or{' '}
                <ChakraLink fontWeight='semibold' asChild>
                  <Link to={href('/forgot-password')}>reset your password</Link>
                </ChakraLink>
                .
              </>
            ) : (
              `Verify your email before signing in. We sent a new link to ${verificationSentTo}. The link expires in 1 hour.`
            )}
          </Alert.Description>
        </Alert.Content>
      </Alert.Root>
    )
  }

  return (
    <Stack gap={5}>
      <Button
        borderColor='border'
        loading={isGooglePending}
        onClick={signInWithGoogle}
        rounded='md'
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
                <Flex
                  alignItems='baseline'
                  justifyContent='space-between'
                  width='full'
                >
                  <Field.Label>Password</Field.Label>
                  {isSignup ? null : (
                    <ChakraLink color='blue.fg' fontSize='sm' asChild>
                      <Link to={href('/forgot-password')}>
                        Forgot password?
                      </Link>
                    </ChakraLink>
                  )}
                </Flex>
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
                layerStyle='raised'
                colorPalette='blue'
                disabled={!canSubmit}
                loading={isSubmitting}
                rounded='md'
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
