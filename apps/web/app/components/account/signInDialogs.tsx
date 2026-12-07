import { useId, useState } from 'react'
import { PasswordInput, toaster } from '@/components/ui'
import { accountActionErrorMessage } from '@/lib/accountErrors'
import { authClient } from '@/lib/authClient'
import { validatePassword } from '@/lib/authForm'
import {
  Button,
  Checkbox,
  Dialog,
  Field,
  Icon,
  Stack,
  Text
} from '@chakra-ui/react'
import { useForm } from '@tanstack/react-form'
import { FaGoogle } from 'react-icons/fa'
import { href, useRevalidator } from 'react-router'

import { AccountDialog, ErrorNotice } from './accountDialog'

const ChangePasswordForm = ({ onDone }: { onDone: () => void }) => {
  const formId = useId()
  const [submitError, setSubmitError] = useState<string>()

  const form = useForm({
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      revokeOtherSessions: true
    },
    onSubmit: async ({ value }) => {
      setSubmitError(undefined)

      try {
        const { error } = await authClient.changePassword(value)

        if (error) {
          setSubmitError(accountActionErrorMessage(error))
          return
        }

        toaster.create({
          type: 'success',
          title: 'Password changed',
          description: value.revokeOtherSessions
            ? 'Your other devices are signed out.'
            : undefined
        })
        onDone()
      } catch {
        setSubmitError(accountActionErrorMessage(null))
      }
    }
  })

  return (
    <>
      <Dialog.Body>
        <Stack
          as='form'
          gap={4}
          id={formId}
          onSubmit={(event) => {
            event.preventDefault()
            form.handleSubmit()
          }}
        >
          <form.Field
            name='currentPassword'
            validators={{
              onBlur: ({ value }) =>
                value ? undefined : 'Enter your current password.'
            }}
          >
            {(field) => (
              <Field.Root
                invalid={
                  field.state.meta.isTouched && !field.state.meta.isValid
                }
                required
              >
                <Field.Label>Current password</Field.Label>
                <PasswordInput
                  autoComplete='current-password'
                  name={field.name}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  value={field.state.value}
                />
                <Field.ErrorText>
                  {field.state.meta.errors.join(', ')}
                </Field.ErrorText>
              </Field.Root>
            )}
          </form.Field>
          <form.Field
            name='newPassword'
            validators={{ onBlur: ({ value }) => validatePassword(value) }}
          >
            {(field) => (
              <Field.Root
                invalid={
                  field.state.meta.isTouched && !field.state.meta.isValid
                }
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
          <form.Field name='revokeOtherSessions'>
            {(field) => (
              <Checkbox.Root
                checked={field.state.value}
                colorPalette='blue'
                onCheckedChange={(details) =>
                  field.handleChange(details.checked === true)
                }
                size='sm'
              >
                <Checkbox.HiddenInput />
                <Checkbox.Control />
                <Checkbox.Label>Sign out of other devices</Checkbox.Label>
              </Checkbox.Root>
            )}
          </form.Field>
          {submitError ? (
            <ErrorNotice title='Could not change your password'>
              {submitError}
            </ErrorNotice>
          ) : null}
        </Stack>
      </Dialog.Body>
      <Dialog.Footer>
        <Dialog.ActionTrigger asChild>
          <Button size='sm' variant='outline'>
            Cancel
          </Button>
        </Dialog.ActionTrigger>
        <form.Subscribe
          selector={(state) => [state.canSubmit, state.isSubmitting] as const}
        >
          {([canSubmit, isSubmitting]) => (
            <Button
              layerStyle='raised'
              colorPalette='blue'
              disabled={!canSubmit}
              form={formId}
              loading={isSubmitting}
              size='sm'
              type='submit'
            >
              Change password
            </Button>
          )}
        </form.Subscribe>
      </Dialog.Footer>
    </>
  )
}

export const ChangePasswordDialog = () => {
  const [open, setOpen] = useState(false)

  return (
    <AccountDialog
      onOpenChange={setOpen}
      open={open}
      title='Change your password'
      trigger={
        <Button size='xs' variant='outline'>
          Change
        </Button>
      }
    >
      <ChangePasswordForm onDone={() => setOpen(false)} />
    </AccountDialog>
  )
}

// Connecting leaves for Google and comes back to /app/account, with ?error=… if
// it failed.
export const ConnectGoogleButton = () => {
  const [isPending, setIsPending] = useState(false)

  const fail = (description: string) => {
    toaster.create({
      type: 'error',
      title: 'Could not connect Google',
      description
    })
    setIsPending(false)
  }

  const connect = async () => {
    setIsPending(true)

    try {
      const { error } = await authClient.linkSocial({
        provider: 'google',
        callbackURL: href('/app/account'),
        errorCallbackURL: href('/app/account')
      })

      if (error) {
        fail(accountActionErrorMessage(error))
      }
    } catch {
      fail(accountActionErrorMessage(null))
    }
  }

  return (
    <Button loading={isPending} onClick={connect} size='xs' variant='outline'>
      <Icon>
        <FaGoogle />
      </Icon>
      Connect
    </Button>
  )
}

const DisconnectGoogleBody = ({ onDone }: { onDone: () => void }) => {
  const revalidator = useRevalidator()
  const [isPending, setIsPending] = useState(false)
  const [submitError, setSubmitError] = useState<string>()

  const disconnect = async () => {
    setSubmitError(undefined)
    setIsPending(true)

    try {
      const { error } = await authClient.unlinkAccount({ providerId: 'google' })

      if (error) {
        setSubmitError(accountActionErrorMessage(error))
        setIsPending(false)
        return
      }

      await revalidator.revalidate()
      toaster.create({ type: 'success', title: 'Google disconnected' })
      onDone()
    } catch {
      setSubmitError(accountActionErrorMessage(null))
      setIsPending(false)
    }
  }

  return (
    <>
      <Dialog.Body>
        <Stack gap={4}>
          <Text color='fg.muted' fontSize='sm'>
            You’ll sign in with your email and password instead. You can
            reconnect Google any time.
          </Text>
          {submitError ? (
            <ErrorNotice title='Could not disconnect Google'>
              {submitError}
            </ErrorNotice>
          ) : null}
        </Stack>
      </Dialog.Body>
      <Dialog.Footer>
        <Dialog.ActionTrigger asChild>
          <Button size='sm' variant='outline'>
            Cancel
          </Button>
        </Dialog.ActionTrigger>
        <Button
          layerStyle='raised'
          colorPalette='red'
          loading={isPending}
          onClick={disconnect}
          size='sm'
        >
          Disconnect
        </Button>
      </Dialog.Footer>
    </>
  )
}

export const DisconnectGoogleDialog = () => {
  const [open, setOpen] = useState(false)

  return (
    <AccountDialog
      onOpenChange={setOpen}
      open={open}
      title='Disconnect Google?'
      trigger={
        <Button size='xs' variant='outline'>
          Disconnect
        </Button>
      }
    >
      <DisconnectGoogleBody onDone={() => setOpen(false)} />
    </AccountDialog>
  )
}
