// Loaded in <head> before the app's stylesheet, so the first paint needs no
// Vue initialization or locale fetch. A script after the splash would wait for
// that stylesheet, and Chromium can paint the splash in its default colors
// before running it. It is a file rather than inline so that the page's
// Content-Security-Policy can allow only the app's own scripts.
(() => {
  // Electron's main process reads the settings and the library while the
  // deferred bundles load, compile and run. Starting here, rather than in the
  // renderer entry, keeps those reads from waiting for youtubei.js.
  window.ftElectron?.startStartupReads?.()
  let appearance = window.ftElectron?.startupAppearance
  let cached
  try {
    const stored = JSON.parse(localStorage.getItem('opentubex-startup-appearance'))
    // On Linux, Electron's color scheme can still be light while the system's
    // is dark, so prefer the main process's reading.
    const dark = appearance ? appearance.dark : window.matchMedia('(prefers-color-scheme: dark)').matches
    const mode = dark ? 'dark' : 'light'
    cached = stored && { ...stored[mode], hideSplash: stored.hideSplash }
  } catch {
    // Storage can be unavailable or corrupt; keep the default splash.
  }
  const root = document.documentElement
  // Electron's main process reads the background from the saved settings.
  // Mobile has only the renderer's cache.
  if (!window.ftElectron) {
    appearance = cached
    // Android keeps the progress indicator still until settings have been saved once.
    if (!cached) root.setAttribute('data-first-launch', '')
  }
  if (appearance?.background) {
    root.style.setProperty('--startup-background', appearance.background)
    root.style.setProperty('--startup-foreground', appearance.dark ? '#eeeeee' : '#212121')
  }
  if (cached?.primary) root.style.setProperty('--startup-primary', cached.primary)
  if (appearance?.hideSplash === true) {
    // The splash is parsed after this script. Keep it from painting until
    // parsing ends, then remove it before the renderer bundle runs.
    root.setAttribute('data-hide-startup-splash', '')
    document.addEventListener('readystatechange', () => {
      document.getElementById('startup-splash')?.remove()
      document.getElementById('app')?.removeAttribute('inert')
    }, { once: true })
  }
  // Electron's ready-to-show can wait for deferred scripts. Announce the
  // splash's own frame so the native window need not wait for the main bundle.
  requestAnimationFrame(() => window.ftElectron?.startupSplashReady())

  // Surface startup errors on the splash screen if the main bundle fails to boot
  // (e.g. on older iOS WebKit engines without remote inspector attached).
  const reportStartupError = (label, detail) => {
    const splash = document.getElementById('startup-splash')
    if (!splash) return
    let box = document.getElementById('startup-error-log')
    if (!box) {
      box = document.createElement('pre')
      box.id = 'startup-error-log'
      box.style.cssText = 'position:fixed;left:12px;right:12px;bottom:16px;max-height:40vh;overflow:auto;margin:0;padding:10px;border-radius:8px;background:rgba(0,0,0,0.88);color:#ff8a80;font:12px/1.4 monospace;white-space:pre-wrap;word-break:break-word;z-index:2147483647;'
      splash.appendChild(box)
    }
    box.textContent += `[${label}] ${detail}\n`
  }
  window.addEventListener('error', (event) => {
    const loc = event.filename ? ` (${event.filename.split('/').pop()}:${event.lineno}:${event.colno})` : ''
    reportStartupError('error', `${event.message || event.error || 'Unknown error'}${loc}`)
  })
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason
    reportStartupError('rejection', reason?.stack || reason?.message || String(reason))
  })
})()
