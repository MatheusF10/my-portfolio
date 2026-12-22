import { BufferAttribute, BufferGeometry, Color, Vector3, type IUniform } from 'three'
import { frontZ, smooth } from './head'

/**
 * Open cartoon smile, modelled in head space (see head.ts: eye level is y = 0, +z points out
 * of the face).
 *
 * The opening is a shallow half-ellipse on top and a deep one below, sheared by a parabola
 * that lifts the corners into a smile. It is cut out of the skin (mouthCut), so the mouth has
 * real depth: a cavity that darkens as it goes in, upper teeth curving back along the arch and
 * tucked under the upper lip, a tongue on the floor of the mouth and rolled lips around the
 * edge. `k` scales the mouth around the middle of its top edge.
 *
 * The mouth rests closed: every part is also built for CLOSED (the opening shrunk to a soft
 * smiling line, the lips pressed together over it, teeth and tongue tucked away behind the skin)
 * with the same topology, stored as a morph target. One value, `open` (0 closed, 1 open smile),
 * drives the morphs and the skin cut together. Both shapes share `top` and every rim parameter
 * enters the rim linearly, so the morphed rim is the rim of the interpolated shape and the cut
 * stays under the lips.
 */
export const MOUTH = { top: -0.25, halfWidth: 0.15, upper: 0.012, lower: 0.15, lift: 0.012 }
/** The resting mouth: lips together in a closed smile, a little narrower than the open one. */
export const CLOSED = { halfWidth: 0.125, upper: 0.0015, lower: 0.0035, lift: 0.022 }
type Proportions = Pick<typeof MOUTH, 'halfWidth' | 'upper' | 'lower' | 'lift'>
/** A beard frames a smaller mouth; the beard texture keeps this mouth clear. */
export const BEARD_MOUTH_SCALE = 0.8
/** Below this `open` the lips are sealed and the skin is not cut at all. */
const SEALED = 0.02

export function mouthShape(k: number, p: Proportions = MOUTH) {
  const ht = p.upper * k
  // corners end up `lift` above the middle of the top edge
  return { w: p.halfWidth * k, ht, hb: p.lower * k, bend: (p.lift + p.upper) * k, y0: MOUTH.top - ht }
}
const shape = mouthShape
type Shape = ReturnType<typeof shape>

const spow = (v: number, m: number) => Math.sign(v) * Math.abs(v) ** m

/** Point on the rim of the opening: t = 0 at the right corner, π/2 top middle, 3π/2 bottom middle. */
function rim(s: Shape, t: number): [number, number] {
  const c = Math.cos(t)
  const sn = Math.sin(t)
  return [s.w * c, s.y0 + (sn > 0 ? s.ht : s.hb) * sn + s.bend * c * c]
}

/** y of the top edge of the opening at x. */
function topEdge(s: Shape, x: number) {
  const u = Math.min(1, Math.abs(x) / s.w)
  return s.y0 + s.ht * Math.sqrt(1 - u * u) + s.bend * u * u
}

/** Below 1 inside the opening, 1 on its rim. */
function radius(s: Shape, x: number, y: number) {
  const u = x / s.w
  const m = y - s.y0 - s.bend * u * u
  return Math.hypot(u, m / (m > 0 ? s.ht : s.hb))
}

/**
 * Approximate distance to the rim of the opening (negative inside), for the beard texture. The
 * texture keeps clear of the closed mouth; the beard shell fades round the opening as it opens
 * (see mouthCut).
 */
export function mouthDistance(x: number, y: number, k: number, p: Proportions = MOUTH) {
  const s = shape(k, p)
  const e = 0.002
  const gx = (radius(s, x + e, y) - radius(s, x - e, y)) / (2 * e)
  const gy = (radius(s, x, y + e) - radius(s, x, y - e)) / (2 * e)
  return (radius(s, x, y) - 1) / Math.max(1e-6, Math.hypot(gx, gy))
}

/**
 * Material hooks that cut the opening out of the head's skin (a discard in head space, so the
 * edge is exact at any mesh resolution). The lips cover the cut edge. Drive `open.value`
 * (0 closed, 1 open) together with the mouth's morphs; the opening is interpolated the same way.
 * `beard` is the matching hook for the beard shell: it fades the hair out round the opening and
 * the lower lip as the mouth opens (the beard texture itself only clears the closed mouth).
 */
export function mouthCut(k: number) {
  const o = shape(k)
  const c = shape(k, CLOSED)
  const open: IUniform<number> = { value: 0 }
  const f = (v: number) => v.toFixed(5)
  const mix = (key: keyof Shape) => `mix(${f(c[key])}, ${f(o[key])}, uMouthOpen)`
  const discard = /* glsl */ `
  if (uMouthOpen > ${f(SEALED)} && vHeadPos.z > 0.2) {
    float mw = ${mix('w')};
    float mu = vHeadPos.x / mw;
    float ms = sqrt(max(0.0, 1.0 - mu * mu));
    float mm = vHeadPos.y - ${mix('y0')} - ${mix('bend')} * mu * mu;
    if (abs(mu) < 1.0 && mm < ${mix('ht')} * ms && mm > -${mix('hb')} * ms) discard;
  }`
  // Beard clearance: the opening grown by a margin (wider under the full lower lip), as a
  // normalised radius that is 1 on the margin's edge; the hair fades out over the next few %.
  const fade = /* glsl */ `
  if (uMouthOpen > ${f(SEALED)} && vHeadPos.z > 0.2) {
    float bu = vHeadPos.x / (${mix('w')} + ${f(0.012 * k)});
    float bm = vHeadPos.y - ${mix('y0')} - ${mix('bend')} * bu * bu;
    float br = length(vec2(bu, bm / (bm > 0.0 ? ${mix('ht')} + ${f(0.008 * k)} : ${mix('hb')} + ${f(0.034 * k)})));
    diffuseColor.a *= smoothstep(1.0, 1.08, br);
  }`
  const hooks = (name: string, at: string, glsl: string, after: boolean) => ({
    onBeforeCompile(shader: { vertexShader: string; fragmentShader: string; uniforms: Record<string, IUniform> }) {
      shader.uniforms.uMouthOpen = open
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vHeadPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHeadPos = position;')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vHeadPos;\nuniform float uMouthOpen;')
        .replace(at, after ? `${at}${glsl}` : `${glsl}\n${at}`)
    },
    customProgramCacheKey: () => `${name}:${k}`,
  })
  return {
    open,
    /** Sets `open` (clamped to 0..1); the mouth's morphs read the same uniform. */
    setOpen: (value: number) => void (open.value = Math.min(1, Math.max(0, value))),
    material: hooks('mouth-cut', '#include <clipping_planes_fragment>', discard, true),
    beard: hooks('mouth-beard', '#include <alphatest_fragment>', fade, false),
  }
}

const surface = (x: number, y: number) => new Vector3(x, y, frontZ(x, y))

function surfaceNormal(x: number, y: number) {
  const e = 0.002
  const fx = (frontZ(x + e, y) - frontZ(x - e, y)) / (2 * e)
  const fy = (frontZ(x, y + e) - frontZ(x, y - e)) / (2 * e)
  return new Vector3(-fx, -fy, 1).normalize()
}

/**
 * Indexed surface through a grid of points. A wrapped direction reuses its first row instead
 * of duplicating it, so normals stay smooth across the seam. `tint` adds vertex colours.
 */
function grid(
  nu: number,
  nv: number,
  wrapU: boolean,
  wrapV: boolean,
  at: (i: number, j: number) => Vector3,
  tint?: (i: number, j: number, p: Vector3) => Color,
) {
  const cu = wrapU ? nu : nu + 1
  const cv = wrapV ? nv : nv + 1
  const pos = new Float32Array(cu * cv * 3)
  const col = tint ? new Float32Array(cu * cv * 3) : null
  for (let i = 0; i < cu; i++) {
    for (let j = 0; j < cv; j++) {
      const p = at(i, j)
      const o = (i * cv + j) * 3
      pos[o] = p.x
      pos[o + 1] = p.y
      pos[o + 2] = p.z
      if (col && tint) {
        const c = tint(i, j, p)
        col[o] = c.r
        col[o + 1] = c.g
        col[o + 2] = c.b
      }
    }
  }
  const index: number[] = []
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const a = i * cv + j
      const b = ((i + 1) % cu) * cv + j
      const c = ((i + 1) % cu) * cv + ((j + 1) % cv)
      const d = i * cv + ((j + 1) % cv)
      index.push(a, b, d, b, c, d)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  if (col) g.setAttribute('color', new BufferAttribute(col, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// Lip cross-section (an ellipse sunk into the face): half-width across the rim, half-height
// along the face normal and how deep its centre sits. Protrusion is height minus sink; the
// lips thin out to a fine line at the corners.
const LIP = {
  lower: { a: 0.022, b: 0.02, sink: 0.009 },
  upper: { a: 0.014, b: 0.009, sink: 0.005 },
  corner: { a: 0.004, b: 0.0045, sink: 0.0037 },
}

/**
 * Rolled lips swept along the rim, half sunk into the face: a full lower lip and a soft upper
 * lip that both fade into the corners. Over the opening they curl into the mouth. `inset`
 * moves each lip off the rim by that fraction of its width: closed lips meet along the rim
 * line instead of both sitting on it.
 */
function makeLips(s: Shape, k: number, inset = 0, nu = 320, nv = 28) {
  const rings = Array.from({ length: nu }, (_, i) => {
    const t = (i / nu) * Math.PI * 2
    const [x, y] = rim(s, t)
    const [xa, ya] = rim(s, t - 1e-4)
    const [xb, yb] = rim(s, t + 1e-4)
    const n = surfaceNormal(x, y)
    const tangent = surface(xb, yb).sub(surface(xa, ya)).normalize()
    // fullest in the middle of each lip (sin t is √(1 - u²) along the rim)
    const lower = Math.max(0, -Math.sin(t)) ** 1.6
    const upper = Math.max(0, Math.sin(t))
    const size = (key: 'a' | 'b' | 'sink') =>
      k * (LIP.corner[key] + (LIP.lower[key] - LIP.corner[key]) * lower + (LIP.upper[key] - LIP.corner[key]) * upper)
    const out = new Vector3().crossVectors(tangent, n).normalize()
    const a = size('a')
    return {
      p: surface(x, y).addScaledVector(out, a * inset),
      n,
      out,
      a,
      b: size('b'),
      sink: size('sink'),
    }
  })
  const white = new Color('#ffffff')
  return grid(
    nu,
    nv,
    true,
    true,
    (i, j) => {
      const r = rings[i]
      const v = (j / nv) * Math.PI * 2
      return r.p
        .clone()
        .addScaledVector(r.out, r.a * Math.cos(v))
        .addScaledVector(r.n, r.b * Math.sin(v) - r.sink)
    },
    // the curl into the mouth darkens the deeper it goes
    (i, j) => {
      const r = rings[i]
      const h = r.b * Math.sin((j / nv) * Math.PI * 2) - r.sink
      return white.clone().multiplyScalar(0.38 + 0.62 * smooth(-r.sink - 0.8 * r.b, 0, h))
    },
  )
}

/**
 * Pocket behind the opening. It starts just outside the rim, under the skin, so no gap shows
 * at the edge, and rounds off into an egg-shaped back with no creases from the corners.
 */
function makeCavity(s: Shape, k: number, nu = 160, nv = 24) {
  const depth = 0.13 * k
  const margin = 0.008 * k
  const top = s.y0 + s.ht
  const bottom = s.y0 - s.hb
  const cy = (top + bottom) / 2
  const ry = (top - bottom) / 2 + margin
  const center = surface(0, cy)
  const edge = Array.from({ length: nu }, (_, i) => {
    const t = (i / nu) * Math.PI * 2
    const [x, y] = rim(s, t)
    const l = Math.hypot(x, y - cy) || 1
    const px = x + (x / l) * margin
    const py = y + ((y - cy) / l) * margin
    return { x: px, y: py, z: frontZ(px, py) - 0.003 * k, ox: (s.w + margin) * Math.cos(t), oy: cy + ry * Math.sin(t) }
  })
  const wall = new Color('#9b3a46')
  const deep = new Color('#3a0d15')
  return grid(
    nu,
    nv,
    true,
    false,
    (i, j) => {
      const a = ((j / nv) * Math.PI) / 2
      const r = edge[i]
      const c = Math.cos(a)
      const blend = smooth(0, 0.45, j / nv)
      const x = r.x + (r.ox - r.x) * blend
      const y = r.y + (r.oy - r.y) * blend
      return new Vector3(x * c, cy + (y - cy) * c, center.z + (r.z - center.z) * c - depth * Math.sin(a))
    },
    (_, j) => wall.clone().lerp(deep, smooth(0.05, 0.75, j / nv)),
  )
}

/**
 * Upper teeth: one rounded band hanging from under the upper lip, following its curve and
 * turning back along the dental arch towards the corners.
 */
function makeTeeth(s: Shape, k: number, tucked = false, nu = 96, nv = 32) {
  const tw = s.w * 0.92
  const th = 0.034 * k
  const td = 0.017 * k
  // tucked: raised above the lip line and pushed back, hidden behind the skin
  const show = (tucked ? -0.03 : 0.044) * k
  const recess = (tucked ? 0.035 : 0.01) * k
  const arch = 0.05 * k
  const front = (u: number) => {
    const x = tw * u
    return frontZ(x, topEdge(s, x)) - recess - arch * u * u
  }
  const white = new Color('#ffffff')
  const uOf = (i: number) => -1 + (2 * i) / nu
  return grid(
    nu,
    nv,
    false,
    true,
    (i, j) => {
      const u = uOf(i)
      const x = tw * u
      const top = topEdge(s, x)
      const e = (1 - Math.abs(u) ** 5) ** 0.2
      const slope = (front(u + 1e-3) - front(u - 1e-3)) / (2e-3 * tw)
      const n = new Vector3(-slope, 0, 1).normalize()
      const v = (j / nv) * Math.PI * 2
      const y = top - show * (1 - 0.3 * u * u) + th + th * e * spow(Math.sin(v), 0.6)
      return new Vector3(x, y, front(u)).addScaledVector(n, td * e * spow(Math.cos(v), 0.6) - td)
    },
    (i, _, p) => {
      const u = uOf(i)
      // shaded where they tuck under the lip and as the arch turns into the mouth
      const lip = smooth(topEdge(s, p.x) + 0.004 * k, topEdge(s, p.x) - 0.024 * k, p.y)
      return white.clone().multiplyScalar((0.55 + 0.45 * lip) * (1 - 0.45 * u * u))
    },
  )
}

/** Rounded tongue resting on the floor of the mouth, with a soft groove down the middle. */
function makeTongue(s: Shape, k: number, tucked = false, nu = 64, nv = 40) {
  const bottom = s.y0 - s.hb
  const tw = 0.085 * k
  const th = 0.032 * k
  const td = 0.065 * k
  const yc = bottom + 0.032 * k
  const zFront = frontZ(0, bottom + 0.03 * k) - (tucked ? 0.08 : 0.014) * k
  const tip = new Color('#e8737e')
  const back = new Color('#8e3341')
  const uOf = (i: number) => -1 + (2 * i) / nu
  return grid(
    nu,
    nv,
    false,
    true,
    (i, j) => {
      const u = uOf(i)
      const e = (1 - Math.abs(u) ** 2.5) ** 0.4
      const v = (j / nv) * Math.PI * 2
      const sv = Math.sin(v)
      let y = th * e * sv
      if (sv > 0) y -= 0.007 * k * Math.exp(-((u / 0.2) ** 2)) * sv * sv
      return new Vector3(tw * u, yc + y, zFront - td + td * e * Math.cos(v) - 0.02 * k * u * u)
    },
    (i, j) => {
      const u = uOf(i)
      const v = (j / nv) * Math.PI * 2
      return back.clone().lerp(tip, smooth(-0.7, 0.5, Math.cos(v))).multiplyScalar(1 - 0.25 * u * u)
    },
  )
}

/** Morphs `open` towards `closed` (same topology): influence 0 is open, 1 is closed. */
function withClosed(open: BufferGeometry, closed: BufferGeometry) {
  open.morphAttributes.position = [closed.getAttribute('position')]
  open.morphAttributes.normal = [closed.getAttribute('normal')]
  return open
}

/**
 * Geometry for every part of the mouth, for a mouth scaled by `k`. Each part is the open smile
 * with the closed mouth as its one morph target: set its influence to `1 - open`.
 */
export function makeMouthGeometry(k: number) {
  const s = shape(k)
  const c = shape(k, CLOSED)
  return {
    cavity: withClosed(makeCavity(s, k), makeCavity(c, k)),
    teeth: withClosed(makeTeeth(s, k), makeTeeth(c, k, true)),
    tongue: withClosed(makeTongue(s, k), makeTongue(c, k, true)),
    lips: withClosed(makeLips(s, k), makeLips(c, k, 0.85)),
  }
}
