import { describe, expect, it } from 'vitest'
import { emitAvatarEvent, isInteractive, onAvatarEvent, smileOnClicks, type AvatarEvent } from './avatarEvents'

/** Stand-in for a DOM element: `closest` matches when the element is inside one of `inside`. */
const el = (inside: string[]) => ({
  closest: (selector: string) => (selector.split(',').some((s) => inside.includes(s.trim())) ? {} : null),
})

describe('avatarEvents', () => {
  it('delivers events to listeners until they unsubscribe', () => {
    const got: AvatarEvent[] = []
    const off = onAvatarEvent((e) => got.push(e))
    emitAvatarEvent('smile')
    emitAvatarEvent('greet')
    off()
    emitAvatarEvent('smile')
    expect(got).toEqual(['smile', 'greet'])
  })

  it('treats links and buttons as interactive, plain content not', () => {
    expect(isInteractive(el(['a[href]']) as never)).toBe(true)
    expect(isInteractive(el(['button']) as never)).toBe(true)
    expect(isInteractive(el(['[role="button"]']) as never)).toBe(true)
    expect(isInteractive(el([]) as never)).toBe(false)
    expect(isInteractive(null)).toBe(false)
  })

  it('smiles on clicks on interactive targets only', () => {
    let handler: ((e: Event) => void) | null = null
    const doc = {
      addEventListener: (_: string, h: (e: Event) => void) => (handler = h),
      removeEventListener: () => (handler = null),
    } as unknown as Document
    const got: AvatarEvent[] = []
    const off = onAvatarEvent((e) => got.push(e))
    const stop = smileOnClicks(doc)
    handler!({ target: el(['button']) } as unknown as Event)
    handler!({ target: el([]) } as unknown as Event)
    stop()
    off()
    expect(got).toEqual(['smile'])
    expect(handler).toBeNull()
  })
})
