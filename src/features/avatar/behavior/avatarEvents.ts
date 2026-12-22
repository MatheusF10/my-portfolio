/**
 * Tiny channel from the page to the avatar's canvas (which lives in a lazy chunk with its own
 * React renderer, so no context reaches it). The page emits; the avatar listens while animated.
 */

/** `smile`: the visitor activated something. `greet`: the avatar arrived at a new section. */
export type AvatarEvent = 'smile' | 'greet'

const listeners = new Set<(event: AvatarEvent) => void>()

export function emitAvatarEvent(event: AvatarEvent) {
  for (const listener of listeners) listener(event)
}

/** Returns the unsubscribe function. */
export function onAvatarEvent(listener: (event: AvatarEvent) => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** What counts as activating something on the page. */
const INTERACTIVE = 'a[href], button, [role="button"], summary, input[type="submit"], input[type="button"]'

/** Whether a click on `target` activated a link or button (keyboard activation also fires click). */
export function isInteractive(target: EventTarget | null) {
  const el = target as { closest?: (selector: string) => unknown } | null
  return typeof el?.closest === 'function' && el.closest(INTERACTIVE) != null
}

/** Makes the avatar smile on every click on a link or button. Returns the cleanup. */
export function smileOnClicks(doc: Document = document) {
  const onClick = (e: Event) => {
    if (isInteractive(e.target)) emitAvatarEvent('smile')
  }
  doc.addEventListener('click', onClick, { capture: true, passive: true })
  return () => doc.removeEventListener('click', onClick, { capture: true })
}
