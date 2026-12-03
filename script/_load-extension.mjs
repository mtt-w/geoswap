// Loads an unpacked extension into a browser started with
// --remote-debugging-port and --enable-unsafe-extension-debugging, then opens
// its popup in a tab. Chromium 137+ (and Brave) ignore --load-extension, so this
// goes through the DevTools protocol instead.
//
// Usage: node script/_load-extension.mjs <port> <extension dir>

const [port, extensionDir] = process.argv.slice(2)
const origin = `http://127.0.0.1:${port}`
const timeoutMs = 30_000

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function waitForBrowser() {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${origin}/json/version`)
      if (response.ok) return (await response.json()).webSocketDebuggerUrl
    } catch {
      // Not listening yet.
    }
    await sleep(250)
  }
  throw new Error(
    `No browser answered on ${origin} within ${timeoutMs / 1000}s`
  )
}

function send(wsUrl, method, params) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl)
    const timer = setTimeout(() => {
      ws.close()
      reject(new Error(`${method} timed out`))
    }, timeoutMs)
    ws.onopen = () => ws.send(JSON.stringify({ id: 1, method, params }))
    ws.onerror = () => {
      clearTimeout(timer)
      reject(new Error(`Could not connect to ${wsUrl}`))
    }
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data)
      if (message.id !== 1) return
      clearTimeout(timer)
      ws.close()
      if (message.error)
        reject(new Error(`${method}: ${message.error.message}`))
      else resolve(message.result)
    }
  })
}

const wsUrl = await waitForBrowser()
let id
try {
  ;({ id } = await send(wsUrl, 'Extensions.loadUnpacked', {
    path: extensionDir
  }))
} catch (error) {
  console.error(error.message)
  console.error(
    `The browser on port ${port} must be started with --enable-unsafe-extension-debugging. ` +
      'Close it and run this script again so it starts one.'
  )
  process.exit(1)
}

const popupUrl = `chrome-extension://${id}/popup.html`
await fetch(`${origin}/json/new?${popupUrl}`, { method: 'PUT' })
console.log(`Loaded extension ${id}`)
console.log(`Popup: ${popupUrl}`)
