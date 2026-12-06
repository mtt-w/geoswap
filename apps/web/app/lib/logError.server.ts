// An error that carries a query's parameters, such as Drizzle's
// DrizzleQueryError ("Failed query: …\nparams: …"), names user ids, email
// addresses and tokens, and so can any error wrapping it, in its own message.
// When a query error appears anywhere in the cause chain, only the query's
// first line (its SQL, without the values), a code and the stack's frames
// (where in our code it failed, never a message) are logged. Every other error
// is logged whole, stack included, so debugging still works.
const isQueryError = (error: Error) =>
  'params' in error || error.message.includes('\nparams:')

// The chain from the error through its causes, stopping at a cycle.
const causeChain = (error: unknown) => {
  const chain: Error[] = []

  for (
    let link = error;
    link instanceof Error && !chain.includes(link);
    link = link.cause
  ) {
    chain.push(link)
  }

  return chain
}

const validCode = (error: Error) =>
  'code' in error &&
  typeof error.code === 'string' &&
  /^[A-Za-z0-9_]{1,40}$/.test(error.code)
    ? error.code
    : undefined

export function redactError(error: unknown): unknown {
  const chain = causeChain(error)
  const query = chain.find(isQueryError)

  if (!query) {
    return error
  }

  const sql = query.message.split('\n')[0]
  const code = chain.map(validCode).find(Boolean)
  // Frames only: a stack starts with the message, which can span lines.
  const frames = (chain[0].stack ?? '')
    .split('\n')
    .filter((line) => /^\s+at /.test(line))

  return [
    [
      `Database query failed${sql.startsWith('Failed query: ') ? `: ${sql.slice(14)}` : ''}`,
      code ? `(${code})` : ''
    ]
      .join(' ')
      .trim(),
    ...frames
  ].join('\n')
}

// An error as text: its stack, and each cause's under it.
const describeError = (error: unknown) => {
  const redacted = redactError(error)

  if (!(redacted instanceof Error)) {
    return String(redacted)
  }

  return causeChain(redacted)
    .map(
      (link, index) =>
        `${index ? 'Caused by: ' : ''}${link.stack ?? `${link.name}: ${link.message}`}`
    )
    .join('\n')
}

export interface ServerErrorContext {
  // What failed, such as 'Saving preferences failed'. Searchable as message.
  event?: string
  // The signed-in user's account id, an opaque id to find their requests by.
  // Never their email or anything else that names them.
  userId?: string
}

// One log entry as a JSON object, which Workers Logs indexes field by field,
// so the dashboard can filter by event, user or error code. The request's
// path, method and status come with every entry from Cloudflare itself.
export function serverErrorLog(
  error: unknown,
  { event = 'Server error', userId }: ServerErrorContext = {}
) {
  const code = causeChain(error).map(validCode).find(Boolean)

  return {
    message: event,
    ...(userId ? { userId } : {}),
    ...(code ? { code } : {}),
    error: describeError(error)
  }
}

export function logServerError(error: unknown, context?: ServerErrorContext) {
  console.error(serverErrorLog(error, context))
}
