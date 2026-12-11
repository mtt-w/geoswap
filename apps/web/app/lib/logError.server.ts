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

// An error as text: its stack, and each cause's under it.
const describeError = (error: unknown) => {
  if (!(error instanceof Error)) {
    return String(error)
  }

  return causeChain(error)
    .map(
      (link, index) =>
        `${index ? 'Caused by: ' : ''}${link.stack ?? `${link.name}: ${link.message}`}`
    )
    .join('\n')
}

export interface ServerErrorContext {
  // What failed, such as 'Request failed'. Searchable as message.
  event?: string
}

// One log entry as a JSON object, which Workers Logs indexes field by field,
// so the dashboard can filter by event or error code. The request's path,
// method and status come with every entry from Cloudflare itself.
export function serverErrorLog(
  error: unknown,
  { event = 'Server error' }: ServerErrorContext = {}
) {
  const code = causeChain(error).map(validCode).find(Boolean)

  return {
    message: event,
    ...(code ? { code } : {}),
    error: describeError(error)
  }
}

export function logServerError(error: unknown, context?: ServerErrorContext) {
  console.error(serverErrorLog(error, context))
}
