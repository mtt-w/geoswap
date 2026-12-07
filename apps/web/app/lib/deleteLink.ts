// The deletion token in an emailed link (/app/account#delete-token=…). It stays
// in the fragment, which never reaches the server, until the deletion is done,
// the token is rejected or the user cancels, so a refresh still has it.
export function deleteTokenFromHash(hash: string) {
  return (
    new URLSearchParams(hash.replace(/^#/, '')).get('delete-token')?.trim() ||
    null
  )
}

// Whether the address bar still holds this token. A request for an older link
// can finish after a newer one opened in the same tab, and must leave the
// newer one alone.
export function holdsDeleteToken(hash: string, token: string) {
  return deleteTokenFromHash(hash) === token
}
