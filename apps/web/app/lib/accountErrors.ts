// What the account page says when a change fails. better-auth answers with an
// error code, which says more than its message to someone mid-task.

// Maps, not object literals, so a code such as "constructor" finds nothing
// rather than an inherited property.
const actionMessages = new Map([
  ['INVALID_PASSWORD', 'That password is incorrect.'],
  // Disconnecting Google needs a session from the last day.
  ['SESSION_NOT_FRESH', 'For your security, sign out and sign in again first.'],
  [
    'FAILED_TO_UNLINK_LAST_ACCOUNT',
    'Keep at least one way to sign in. Add a password first.'
  ],
  ['INVALID_TOKEN', 'This link no longer works. Ask for a new one.'],
  // The session couldn't be checked, or has ended.
  ['UNAUTHORIZED', 'Sign in again, then try again.']
])

export function accountActionErrorMessage(
  error: { code?: string; message?: string; status?: number } | null
) {
  if (error?.status === 429) {
    return 'Too many attempts. Wait a minute and try again.'
  }

  return (
    (error?.code && actionMessages.get(error.code)) ||
    error?.message ||
    'Please try again.'
  )
}

// better-auth sends the browser back to /app/account?error=… when connecting
// Google or opening an email change link fails.
const redirectMessages = new Map([
  [
    "email_doesn't_match",
    'That Google account uses a different email from your GeoSwap account.'
  ],
  [
    'account_already_linked_to_different_user',
    'That Google account is already connected to another GeoSwap account.'
  ],
  // Cancelled at Google.
  ['access_denied', 'Google wasn’t connected.'],
  [
    'TOKEN_EXPIRED',
    'That link has expired. Change your email again to get a new one.'
  ],
  [
    'INVALID_TOKEN',
    'That link no longer works. Change your email again to get a new one.'
  ],
  ['INVALID_USER', 'That link is for a different account.'],
  // A spent link: its old address no longer belongs to an account.
  ['USER_NOT_FOUND', 'That link was already used.']
])

export function accountRedirectErrorMessage(code: string) {
  return redirectMessages.get(code) ?? 'Something went wrong. Please try again.'
}

// A deletion token better-auth rejected: expired, spent, or another
// account's. Anything else, such as a rate limit or a network error, can be
// tried again with the same link.
export const isRejectedDeleteToken = (
  error: { code?: string; status?: number } | null
) => error?.code === 'INVALID_TOKEN'
