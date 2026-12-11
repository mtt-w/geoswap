// Captures the store listing images. It loads the built extension
// (.output/chrome-mv3) into a headless Chromium browser, screenshots the real
// popup in a few states, then renders each frame of screens.html around those
// captures at the store's sizes. It drives the browser over the DevTools
// protocol with Node's built-in WebSocket, so it needs no dependencies.
//
//   npm run build:extension
//   node apps/extension/store/capture.mjs
//
// Set CHROME_PATH to use a browser other than the ones it looks for.

import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const storeDir = path.dirname(fileURLToPath(import.meta.url))
const extensionDir = path.resolve(storeDir, '../.output/chrome-mv3')
// Both gitignored: run this script to make them.
const outDir = path.join(storeDir, 'out')
const capturesDir = path.join(outDir, 'popup')

const browserCandidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/brave-browser',
  '/usr/bin/chromium',
  '/usr/bin/google-chrome'
].filter(Boolean)

// The popup's states, each set up by driving the real UI.
const popupShots = [
  { name: 'dms', steps: [{ type: `40°26'46"N 79°58'56"W` }] },
  { name: 'dms-dark', dark: true, steps: [{ type: `40°26'46"N 79°58'56"W` }] },
  { name: 'ambiguous', steps: [{ type: '31.1342, 29.9794' }] },
  { name: 'ambiguous-dark', dark: true, steps: [{ type: '31.1342, 29.9794' }] },
  // The rail scrolled down to the grid formats.
  { name: 'mgrs', steps: [{ type: '36R UU 19994 17967' }, { scroll: 430 }] },
  { name: 'labeled', steps: [{ type: '{"lat": 29.9794, "lng": 31.1342}' }] },
  { name: 'settings', steps: [{ click: 'a[aria-label="Settings"]' }] }
]

// The listing images: the frame id in screens.html, its size and file name.
// Firefox Add-ons supports up to 2400x1800, so the 16:10 screenshots also
// render at 1.875x (2400x1500) without upscaling the 2x popup captures.
const firefoxScale = 1.875

const frames = [
  { id: 'hero', width: 1280, height: 800, firefox: true },
  { id: 'swap', width: 1280, height: 800, firefox: true },
  { id: 'formats', width: 1280, height: 800, firefox: true },
  { id: 'paste', width: 1280, height: 800, firefox: true },
  { id: 'private', width: 1280, height: 800, firefox: true },
  { id: 'tile', width: 440, height: 280 },
  {
    id: 'tile-firefox',
    width: 1280,
    height: 800,
    scale: firefoxScale,
    file: 'firefox/tile.png'
  },
  { id: 'marquee', width: 1400, height: 560 }
]

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const launchBrowser = async () => {
  const executable = browserCandidates.find((candidate) =>
    existsSync(candidate)
  )
  if (!executable) {
    throw new Error('No Chromium browser found. Set CHROME_PATH.')
  }
  if (!existsSync(path.join(extensionDir, 'manifest.json'))) {
    throw new Error('No build found. Run npm run build:extension first.')
  }

  const profileDir = await mkdtemp(path.join(tmpdir(), 'geoswap-store-'))
  const child = spawn(
    executable,
    [
      '--headless=new',
      `--user-data-dir=${profileDir}`,
      '--remote-debugging-port=0',
      `--disable-extensions-except=${extensionDir}`,
      `--load-extension=${extensionDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      '--force-color-profile=srgb',
      '--lang=en-US'
    ],
    { stdio: 'ignore' }
  )

  const portFile = path.join(profileDir, 'DevToolsActivePort')
  for (let attempt = 0; !existsSync(portFile); attempt++) {
    if (attempt > 100) throw new Error('The browser did not start.')
    await sleep(100)
  }
  const [port, wsPath] = (await readFile(portFile, 'utf8')).trim().split('\n')

  return {
    endpoint: `ws://127.0.0.1:${port}${wsPath}`,
    close: async () => {
      child.kill()
      await sleep(500)
      await rm(profileDir, { recursive: true, force: true }).catch(() => {})
    }
  }
}

// A minimal DevTools protocol client: commands by id, events by name.
const connect = async (endpoint) => {
  const socket = new WebSocket(endpoint)
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true })
    socket.addEventListener('error', reject, { once: true })
  })

  let nextId = 1
  const pending = new Map()
  const listeners = new Set()

  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data)
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) reject(new Error(message.error.message))
      else resolve(message.result)
    } else if (message.method) {
      for (const listener of listeners) listener(message)
    }
  })

  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = nextId++
      pending.set(id, { resolve, reject })
      socket.send(JSON.stringify({ id, method, params, sessionId }))
    })

  const waitFor = (method, sessionId, timeout = 15000) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        listeners.delete(listener)
        reject(new Error(`Timed out waiting for ${method}`))
      }, timeout)
      const listener = (message) => {
        if (message.method === method && message.sessionId === sessionId) {
          clearTimeout(timer)
          listeners.delete(listener)
          resolve(message.params)
        }
      }
      listeners.add(listener)
    })

  return { send, waitFor, close: () => socket.close() }
}

const openPage = async (cdp, { width, height, scale, dark = false }) => {
  const { targetId } = await cdp.send('Target.createTarget', {
    url: 'about:blank'
  })
  const { sessionId } = await cdp.send('Target.attachToTarget', {
    targetId,
    flatten: true
  })
  const send = (method, params) => cdp.send(method, params, sessionId)

  await send('Page.enable')
  await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: scale,
    mobile: false
  })
  await send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' },
      { name: 'prefers-reduced-motion', value: 'reduce' }
    ]
  })

  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true
    })
    if (exceptionDetails) {
      throw new Error(exceptionDetails.exception?.description ?? expression)
    }
    return result.value
  }

  return {
    send,
    evaluate,
    navigate: async (url) => {
      const loaded = cdp.waitFor('Page.loadEventFired', sessionId)
      await send('Page.navigate', { url })
      await loaded
    },
    screenshot: async (file) => {
      const { data } = await send('Page.captureScreenshot', { format: 'png' })
      await writeFile(file, Buffer.from(data, 'base64'))
    },
    close: () => cdp.send('Target.closeTarget', { targetId })
  }
}

const findExtensionId = async (cdp) => {
  for (let attempt = 0; attempt < 50; attempt++) {
    const { targetInfos } = await cdp.send('Target.getTargets')
    const worker = targetInfos.find(
      (target) =>
        target.type === 'service_worker' &&
        target.url.startsWith('chrome-extension://')
    )
    if (worker) return new URL(worker.url).host
    await sleep(200)
  }
  throw new Error('The extension did not load.')
}

// Waits until the map (when there is one) has drawn its tiles, then a beat
// more for its markers and the rail to settle.
const settle = (page) =>
  page.evaluate(`new Promise((resolve) => {
    const started = Date.now()
    const check = () => {
      const canvas = document.querySelector('.maplibregl-canvas')
      const loading = document.querySelector('.maplibregl-map:not(.maplibregl-loaded)')
      if ((canvas && !loading) || Date.now() - started > 8000) setTimeout(resolve, 1500)
      else setTimeout(check, 100)
    }
    document.fonts.ready.then(check)
  })`)

const runStep = async (page, step) => {
  if (step.type) {
    await page.evaluate(`(() => {
      const input = document.querySelector('header input')
      input.focus()
      input.select()
    })()`)
    await page.send('Input.insertText', { text: step.type })
    await page.evaluate(`(() => {
      const input = document.querySelector('header input')
      input.form.requestSubmit()
      input.blur()
    })()`)
  }
  if (step.scroll) {
    // The rail: the page's tallest scrolling area.
    await page.evaluate(`(() => {
      const scrollers = [...document.querySelectorAll('*')].filter((element) =>
        /auto|scroll/.test(getComputedStyle(element).overflowY) &&
        element.scrollHeight > element.clientHeight
      )
      scrollers.sort((a, b) => b.scrollHeight - a.scrollHeight)
      scrollers[0].scrollTop = ${step.scroll}
    })()`)
  }
  if (step.click) {
    await page.evaluate(
      `document.querySelector(${JSON.stringify(step.click)}).click()`
    )
  }
  await sleep(300)
}

const capturePopup = async (cdp, extensionId) => {
  await mkdir(capturesDir, { recursive: true })
  const popupUrl = `chrome-extension://${extensionId}/popup.html`

  for (const shot of popupShots) {
    const page = await openPage(cdp, {
      width: 800,
      height: 600,
      scale: 2,
      dark: shot.dark
    })
    await page.navigate(popupUrl)
    // Every shot starts from a clean popup.
    await page.evaluate(
      `Promise.all([chrome.storage.sync.clear(), chrome.storage.local.clear()])`
    )
    await page.evaluate(
      `localStorage.setItem('theme', ${JSON.stringify(shot.dark ? 'dark' : 'light')})`
    )
    await page.navigate(popupUrl)
    await settle(page)
    for (const step of shot.steps) await runStep(page, step)
    await page.evaluate(`document.activeElement?.blur()`)
    await settle(page)
    await page.screenshot(path.join(capturesDir, `${shot.name}.png`))
    await page.close()
    console.log(`captured popup: ${shot.name}`)
  }
}

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
}

// Serves the extension folder, so screens.html can fetch the logo from
// public/ as well as its captures. Read-only, on loopback, while it runs.
const serveExtensionFolder = async () => {
  const root = path.resolve(storeDir, '..')
  const server = createServer(async (request, response) => {
    const file = path.join(
      root,
      decodeURIComponent(new URL(request.url, 'http://x').pathname)
    )
    if (!file.startsWith(root + path.sep)) {
      response.writeHead(403).end()
      return
    }
    try {
      const body = await readFile(file)
      response.writeHead(200, {
        'Content-Type':
          contentTypes[path.extname(file)] ?? 'application/octet-stream'
      })
      response.end(body)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return {
    origin: `http://127.0.0.1:${server.address().port}`,
    close: () => server.close()
  }
}

const renderFrame = async (cdp, server, frame, scale, file) => {
  const page = await openPage(cdp, { ...frame, scale })
  await page.navigate(`${server.origin}/store/screens.html?frame=${frame.id}`)
  await page.evaluate(`new Promise((resolve) => {
    const check = () => document.body.dataset.ready ? resolve() : setTimeout(check, 50)
    check()
  })`)
  await page.screenshot(file)
  await page.close()
}

const renderFrames = async (cdp) => {
  const firefoxDir = path.join(outDir, 'firefox')
  await mkdir(outDir, { recursive: true })
  await mkdir(firefoxDir, { recursive: true })
  const server = await serveExtensionFolder()

  try {
    for (const frame of frames) {
      if (frame.file) {
        await renderFrame(
          cdp,
          server,
          frame,
          frame.scale ?? 1,
          path.join(outDir, frame.file)
        )
        console.log(`rendered frame: ${frame.file}`)
        continue
      }

      await renderFrame(
        cdp,
        server,
        frame,
        1,
        path.join(outDir, `${frame.id}.png`)
      )
      console.log(`rendered frame: ${frame.id}`)

      if (frame.firefox) {
        await renderFrame(
          cdp,
          server,
          frame,
          firefoxScale,
          path.join(firefoxDir, `${frame.id}.png`)
        )
        console.log(`rendered firefox frame: ${frame.id}`)
      }
    }
  } finally {
    server.close()
  }
}

const only = process.argv[2] // 'popup' or 'frames' to run one half
const browser = await launchBrowser()
const cdp = await connect(browser.endpoint)
try {
  if (only !== 'frames') await capturePopup(cdp, await findExtensionId(cdp))
  if (only !== 'popup') await renderFrames(cdp)
} finally {
  cdp.close()
  await browser.close()
}
