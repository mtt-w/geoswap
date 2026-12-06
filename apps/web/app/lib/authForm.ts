const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateName(value: string) {
  return value.trim() ? undefined : 'Enter your name.'
}

export function validateEmail(value: string) {
  if (!value.trim()) {
    return 'Enter your email address.'
  }

  return emailPattern.test(value.trim())
    ? undefined
    : 'Enter a valid email address.'
}

export function validatePassword(value: string) {
  if (!value) {
    return 'Enter your password.'
  }

  if (value.length < 8) {
    return 'Password must be at least 8 characters.'
  }

  return value.length <= 128
    ? undefined
    : 'Password must be 128 characters or fewer.'
}

export function authErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message
  }

  return 'Please try again.'
}
