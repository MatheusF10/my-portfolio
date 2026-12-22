/**
 * Decides whether the device can afford the 3D avatar. Everything here is a cheap, synchronous
 * heuristic run before the three.js chunk is requested; a runtime FPS probe (see FpsGuard) is the
 * second line of defence for devices that pass these checks but still render slowly.
 */

const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic|mesa offscreen/i
const CACHE_KEY = 'avatar:force-static'

type NavigatorHints = Navigator & {
  deviceMemory?: number
  connection?: { saveData?: boolean; effectiveType?: string }
}

export type StaticReason =
  | 'reduced-motion'
  | 'save-data'
  | 'slow-network'
  | 'low-memory'
  | 'low-cpu'
  | 'no-webgl'
  | 'software-renderer'
  | 'slow-fps'

/** Returns why the avatar should stay static, or null when 3D is affordable. */
export function staticReason(): StaticReason | null {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 'reduced-motion'
  if (readForcedStatic()) return 'slow-fps'

  const nav = navigator as NavigatorHints
  if (nav.connection?.saveData) return 'save-data'
  if (nav.connection?.effectiveType && /^(slow-2g|2g)$/.test(nav.connection.effectiveType)) return 'slow-network'
  if (nav.deviceMemory !== undefined && nav.deviceMemory <= 2) return 'low-memory'
  if (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency <= 2) return 'low-cpu'

  return probeWebGL()
}

function probeWebGL(): StaticReason | null {
  const holder: { gl: WebGLRenderingContext | WebGL2RenderingContext | null } = { gl: null }
  try {
    const canvas = document.createElement('canvas')
    holder.gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    const gl = holder.gl
    if (!gl) return 'no-webgl'
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
    return SOFTWARE_RENDERER.test(renderer) ? 'software-renderer' : null
  } catch {
    return 'no-webgl'
  } finally {
    // Free the probe context immediately; browsers cap live WebGL contexts.
    holder.gl?.getExtension('WEBGL_lose_context')?.loseContext()
  }
}

/** Remember a failed FPS probe for the session so a reload doesn't flash the 3D avatar again. */
export function rememberSlowDevice() {
  try {
    sessionStorage.setItem(CACHE_KEY, '1')
  } catch {
    /* storage unavailable: the probe will simply run again next load */
  }
}

function readForcedStatic() {
  try {
    return sessionStorage.getItem(CACHE_KEY) === '1'
  } catch {
    return false
  }
}
