import { useId, useRef, useState, type RefObject } from 'react'
import { useSignOut } from '@/components/app'
import { PasswordInput, toaster } from '@/components/ui'
import {
  accountActionErrorMessage,
  isRejectedDeleteToken
} from '@/lib/accountErrors'
import { authClient } from '@/lib/authClient'
import { Button, Dialog, Field, Link, Stack, Text } from '@chakra-ui/react'
import { useForm } from '@tanstack/react-form'
import { href, useNavigate } from 'react-router'

import { AccountDialog, ErrorNotice, SentNotice } from './accountDialog'

const DeletedData = () => (
  <Text color='fg.muted' fontSize='sm'>
    Your account and its data will be deleted for good, and you’ll be signed out
    everywhere. This can’t be undone.
  </Text>
)

// First step: confirm it's the user (their password, if the account has one),
// then email them a link.
const RequestDeletionForm = ({
  email,
  hasPassword
}: {
  email: string
  hasPassword: boolean
}) => {
  const formId = useId()
  const [submitError, setSubmitError] = useState<string>()
  const [isSent, setIsSent] = useState(false)

  const form = useForm({
    defaultValues: { password: '' },
    onSubmit: async ({ value }) => {
      setSubmitError(undefined)

      try {
        const { error } = await authClient.deleteUser(
          hasPassword ? { password: value.password } : {}
        )

        if (error) {
          setSubmitError(accountActionErrorMessage(error))
          return
        }

        setIsSent(true)
      } catch {
        setSubmitError(accountActionErrorMessage(null))
      }
    }
  })

  if (isSent) {
    return (
      <>
        <Dialog.Body>
          <SentNotice title='Check your inbox'>
            Open the link we sent to {email} to finish deleting your account.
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
          <DeletedData />
          <Text color='fg.muted' fontSize='sm'>
            {hasPassword
              ? 'Enter your password and we’ll email you a link to confirm.'
              : 'We’ll email you a link to confirm.'}
          </Text>
          {hasPassword ? (
            <form.Field
              name='password'
              validators={{
                onBlur: ({ value }) =>
                  value ? undefined : 'Enter your password.'
              }}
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
          ) : null}
          {submitError ? (
            <ErrorNotice title='Could not send the link'>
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
              colorPalette='red'
              disabled={!canSubmit}
              form={formId}
              loading={isSubmitting}
              size='sm'
              type='submit'
            >
              Email me a link
            </Button>
          )}
        </form.Subscribe>
      </Dialog.Footer>
    </>
  )
}

// Second step, from the emailed link: one last confirmation, then delete.
// better-auth spends the token before it checks whose it is, so the dialog
// names the signed-in account first: deleting from the wrong one burns the
// link.
const ConfirmDeletion = ({
  cancelRef,
  email,
  onCancel,
  onRejected,
  onRestart,
  token
}: {
  // Focus starts on Cancel, away from the sign-out link and the deletion.
  cancelRef: RefObject<HTMLButtonElement | null>
  email: string
  // The user closed the dialog: forget the link.
  onCancel: () => void
  // better-auth refused the token: forget the link, keep the error shown.
  onRejected: () => void
  // Back to the first step, for a new link.
  onRestart: () => void
  token: string
}) => {
  const navigate = useNavigate()
  const { refetch: refetchSession } = authClient.useSession()
  const { isSigningOut, signOut } = useSignOut()
  const [isPending, setIsPending] = useState(false)
  const [submitError, setSubmitError] = useState<string>()
  const [isRejected, setIsRejected] = useState(false)

  const confirm = async () => {
    setSubmitError(undefined)
    setIsPending(true)

    try {
      const { error } = await authClient.deleteUser({ token })

      if (error) {
        setSubmitError(accountActionErrorMessage(error))
        setIsPending(false)

        // Expired, spent or another account's: the link is done. Anything
        // else, such as a rate limit, can be tried again.
        if (isRejectedDeleteToken(error)) {
          setIsRejected(true)
          onRejected()
        }
        return
      }

      // Deleting by token leaves a cookie for the deleted session. Signing
      // out clears it.
      await authClient.signOut().catch(() => undefined)
      await refetchSession()
      toaster.create({ type: 'success', title: 'Your account was deleted' })
      navigate(href('/'), { replace: true })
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
            Signed in as{' '}
            <Text
              as='span'
              color='fg'
              fontWeight='medium'
              overflowWrap='anywhere'
            >
              {email}
            </Text>
            . Wrong account?{' '}
            <Link
              as='button'
              color='blue.fg'
              fontWeight='medium'
              aria-disabled={isSigningOut || isPending}
              onClick={isPending ? undefined : signOut}
            >
              Sign out
            </Link>
          </Text>
          <DeletedData />
          {submitError ? (
            <ErrorNotice title='Could not delete your account'>
              {submitError}
            </ErrorNotice>
          ) : null}
        </Stack>
      </Dialog.Body>
      <Dialog.Footer>
        {isRejected ? (
          <Button
            ref={cancelRef}
            onClick={onRestart}
            size='sm'
            variant='outline'
          >
            Ask for a new link
          </Button>
        ) : (
          <Button
            ref={cancelRef}
            disabled={isPending}
            onClick={onCancel}
            size='sm'
            variant='outline'
          >
            Cancel
          </Button>
        )}
        <Button
          layerStyle='raised'
          colorPalette='red'
          disabled={isRejected}
          loading={isPending}
          onClick={confirm}
          size='sm'
        >
          {submitError && !isRejected ? 'Try again' : 'Delete account'}
        </Button>
      </Dialog.Footer>
    </>
  )
}

interface DeleteAccountDialogProps {
  // From the emailed link, which opens the dialog on its last step.
  confirmToken: string | null
  email: string
  hasPassword: boolean
  // Drops that link's token from the address bar and, unless keepShown, from
  // the page.
  onForgetToken: (token: string, options?: { keepShown?: boolean }) => void
}

export const DeleteAccountDialog = ({
  confirmToken,
  email,
  hasPassword,
  onForgetToken
}: DeleteAccountDialogProps) => {
  const [open, setOpen] = useState(false)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const isConfirming = Boolean(confirmToken)

  return (
    <AccountDialog
      initialFocusEl={isConfirming ? () => cancelRef.current : undefined}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next && confirmToken) onForgetToken(confirmToken)
      }}
      open={open || isConfirming}
      title={isConfirming ? 'Delete your account?' : 'Delete your account'}
      trigger={
        <Button colorPalette='red' size='xs' variant='outline'>
          Delete account
        </Button>
      }
    >
      {confirmToken ? (
        // Keyed by token, so a second link starts without the first's error.
        <ConfirmDeletion
          key={confirmToken}
          cancelRef={cancelRef}
          email={email}
          onCancel={() => onForgetToken(confirmToken)}
          onRejected={() => onForgetToken(confirmToken, { keepShown: true })}
          onRestart={() => {
            setOpen(true)
            onForgetToken(confirmToken)
          }}
          token={confirmToken}
        />
      ) : (
        <RequestDeletionForm email={email} hasPassword={hasPassword} />
      )}
    </AccountDialog>
  )
}
