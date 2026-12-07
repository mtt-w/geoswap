import { useId, useState } from 'react'
import { toaster } from '@/components/ui'
import { accountActionErrorMessage } from '@/lib/accountErrors'
import { authClient } from '@/lib/authClient'
import { validateEmail, validateName } from '@/lib/authForm'
import { Button, Dialog, Field, Input, Stack } from '@chakra-ui/react'
import { useForm } from '@tanstack/react-form'
import { href, useRevalidator } from 'react-router'

import { AccountDialog, ErrorNotice, SentNotice } from './accountDialog'

const EditNameForm = ({
  name,
  onDone
}: {
  name: string
  onDone: () => void
}) => {
  const formId = useId()
  const revalidator = useRevalidator()
  const [submitError, setSubmitError] = useState<string>()

  const form = useForm({
    defaultValues: { name },
    onSubmit: async ({ value }) => {
      setSubmitError(undefined)

      try {
        const { error } = await authClient.updateUser({
          name: value.name.trim()
        })

        if (error) {
          setSubmitError(accountActionErrorMessage(error))
          return
        }

        // The app shell shows the name too.
        await revalidator.revalidate()
        toaster.create({ type: 'success', title: 'Name updated' })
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
                  value={field.state.value}
                />
                <Field.ErrorText>
                  {field.state.meta.errors.join(', ')}
                </Field.ErrorText>
              </Field.Root>
            )}
          </form.Field>
          {submitError ? (
            <ErrorNotice title='Could not update your name'>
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
              Save
            </Button>
          )}
        </form.Subscribe>
      </Dialog.Footer>
    </>
  )
}

export const EditNameDialog = ({ name }: { name: string }) => {
  const [open, setOpen] = useState(false)

  return (
    <AccountDialog
      onOpenChange={setOpen}
      open={open}
      title='Edit your name'
      trigger={
        <Button size='xs' variant='outline'>
          Edit
        </Button>
      }
    >
      <EditNameForm name={name} onDone={() => setOpen(false)} />
    </AccountDialog>
  )
}

const ChangeEmailForm = ({ email }: { email: string }) => {
  const formId = useId()
  const [submitError, setSubmitError] = useState<string>()
  const [sentFor, setSentFor] = useState<string>()

  const form = useForm({
    defaultValues: { newEmail: '' },
    onSubmit: async ({ value }) => {
      setSubmitError(undefined)
      const newEmail = value.newEmail.trim()

      try {
        // Both emailed links come back here.
        const { error } = await authClient.changeEmail({
          newEmail,
          callbackURL: href('/app/account')
        })

        if (error) {
          setSubmitError(accountActionErrorMessage(error))
          return
        }

        setSentFor(newEmail)
      } catch {
        setSubmitError(accountActionErrorMessage(null))
      }
    }
  })

  // The server answers the same way whether or not the new address already
  // has an account, so this mustn't promise that the change will go through.
  if (sentFor) {
    return (
      <>
        <Dialog.Body>
          <SentNotice title='Check your inbox'>
            If {sentFor} is available, we sent a link to {email} to approve the
            change.
          </SentNotice>
        </Dialog.Body>
        <Dialog.Footer>
          <Dialog.ActionTrigger asChild>
            <Button size='sm' variant='outline'>
              Done
            </Button>
          </Dialog.ActionTrigger>
        </Dialog.Footer>
      </>
    )
  }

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
            name='newEmail'
            validators={{
              onBlur: ({ value }) =>
                validateEmail(value) ??
                (value.trim().toLowerCase() === email.toLowerCase()
                  ? 'That’s already your email.'
                  : undefined)
            }}
          >
            {(field) => (
              <Field.Root
                invalid={
                  field.state.meta.isTouched && !field.state.meta.isValid
                }
                required
              >
                <Field.Label>New email address</Field.Label>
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
            <ErrorNotice title='Could not change your email'>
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
              Change email
            </Button>
          )}
        </form.Subscribe>
      </Dialog.Footer>
    </>
  )
}

export const ChangeEmailDialog = ({ email }: { email: string }) => {
  const [open, setOpen] = useState(false)

  return (
    <AccountDialog
      onOpenChange={setOpen}
      open={open}
      title='Change your email'
      trigger={
        <Button size='xs' variant='outline'>
          Change
        </Button>
      }
    >
      <ChangeEmailForm email={email} />
    </AccountDialog>
  )
}
