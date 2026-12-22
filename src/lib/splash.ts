/**
 * The first-load loading screen. Its markup, styles and an 8 s safety timer live inline in index.html so it paints
 * before any JS; this module decides when the app is ready and plays its exit. While `html.splash-active` is set,
 * index.css holds the entrance animations, so removing the class starts them as the screen fades out.
 */

/** The screen stays at least this long (ms since navigation start), so it never just flashes. */
export const SPLASH_MIN_MS = 600
/** ...and leaves by this time even if something is still loading. */
export const SPLASH_MAX_MS = 4000
/** Fired on window when the exit starts (also by the safety timer in index.html). */
export const SPLASH_LEAVE_EVENT = 'splash:leave'

/**
 * How long to wait before the exit starts. `readyAt` is when everything was ready (ms since navigation start),
 * or null if it is not ready yet, in which case the screen waits for the cap.
 */
export function splashExitDelay({
  now,
  readyAt,
  min = SPLASH_MIN_MS,
  max = SPLASH_MAX_MS,
}: {
  now: number
  readyAt: number | null
  min?: number
  max?: number
}) {
  const exitAt = Math.min(Math.max(readyAt ?? Infinity, min), max)
  return Math.max(0, exitAt - now)
}

type RouteImport = () => Promise<unknown>

/** Every page and layout import in a ts-file-router routes object, in document order. */
export function collectRouteImports(tree: object): RouteImport[] {
  const out: RouteImport[] = []
  for (const node of Object.values(tree) as unknown[]) {
    if (!node || typeof node !== 'object') continue
    const load = (node as { import?: unknown }).import
    if (typeof load === 'function') out.push(load as RouteImport)
    else out.push(...collectRouteImports(node))
  }
  return out
}

// --- DOM glue (not unit-tested: Vitest runs without a DOM) ---

let pendingRoutes = 0
const idleWaiters = new Set<() => void>()

/** A route is waiting for its code (called by the router fallback); returns the function that ends the wait. */
export function routeLoading() {
  pendingRoutes++
  let ended = false
  return () => {
    if (ended) return
    ended = true
    pendingRoutes--
    if (pendingRoutes > 0) return
    for (const resolve of idleWaiters) resolve()
    idleWaiters.clear()
  }
}

const routesIdle = () => (pendingRoutes === 0 ? Promise.resolve() : new Promise<void>((r) => idleWaiters.add(r)))
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
const base = () => import.meta.env.BASE_URL
const isHome = () => location.pathname.replace(/\/$/, '') === base().replace(/\/$/, '')

function decodeAvatarStill() {
  const img = new Image()
  img.src = `${base()}avatar.png`
  return img.decode()
}

const isActive = () => typeof document !== 'undefined' && document.documentElement.classList.contains('splash-active')

/** Resolves when the screen starts leaving (at once if it is not up). */
export function whenSplashGone(): Promise<void> {
  if (!isActive()) return Promise.resolve()
  return new Promise((resolve) => addEventListener(SPLASH_LEAVE_EVENT, () => resolve(), { once: true }))
}

function leave() {
  document.documentElement.classList.remove('splash-active')
  const splash = document.getElementById('splash')
  if (splash && !splash.classList.contains('leaving')) {
    splash.classList.add('leaving')
    splash.setAttribute('aria-hidden', 'true')
    const remove = () => splash.remove()
    splash.addEventListener('transitionend', (e) => e.target === splash && e.propertyName === 'opacity' && remove())
    setTimeout(remove, 1000)
  }
  dispatchEvent(new Event(SPLASH_LEAVE_EVENT))
}

let dismissing: Promise<void> | null = null

/**
 * Plays the exit once the rendered routes have their code, the fonts are loaded and, on the home page, the avatar
 * still is decoded; never before SPLASH_MIN_MS nor after SPLASH_MAX_MS. Safe to call more than once and from anywhere.
 */
export function dismissSplash(): Promise<void> {
  if (!isActive()) return Promise.resolve()
  dismissing ??= (async () => {
    const ready = (async () => {
      await routesIdle()
      await document.fonts?.ready
      if (isHome()) await decodeAvatarStill()
    })()
      .catch(() => {}) // a failed image or font still lets the page in
      .then(() => performance.now())
    const cap = sleep(Math.max(0, SPLASH_MAX_MS - performance.now())).then(() => null)
    const readyAt = await Promise.race([ready, cap])
    await sleep(splashExitDelay({ now: performance.now(), readyAt }))
    if (isActive()) leave()
  })()
  return dismissing
}

/**
 * Once the screen has left, downloads the other pages' code one chunk at a time while the browser is idle, so later
 * navigations rarely wait. Skipped when the visitor asked to save data.
 */
export function prefetchRoutes(tree: object) {
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return
  const queue = collectRouteImports(tree)
  const idle = (cb: () => void) =>
    'requestIdleCallback' in window ? requestIdleCallback(cb, { timeout: 3000 }) : setTimeout(cb, 300)
  const next = () => {
    const load = queue.shift()
    if (load) idle(() => void load().catch(() => {}).finally(next))
  }
  void whenSplashGone().then(next)
}
