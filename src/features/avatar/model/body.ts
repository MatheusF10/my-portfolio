import { BufferGeometry, CapsuleGeometry, Float32BufferAttribute, LatheGeometry, Vector2, Vector3 } from 'three'
import { smooth } from './head'

/**
 * Shape of the bust under the head: neck, torso and the layers of the outfit lying on it (lapels,
 * the open neck of the shirt and its collar). Shared by the 3D model and the outfit texture.
 * Units are scene units in the avatar's root space; +z points out of the chest.
 */

const PI = Math.PI
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
/** Quarter-circle rise from 0 (q = 0) to 1 (q >= 1): the rounded border of a layer of cloth. */
const roundEdge = (q: number) => (q >= 1 ? 1 : q <= 0 ? 0 : Math.sqrt(1 - (1 - q) ** 2))

/** Smooth normals across duplicated seam vertices (same position, different UV). */
export function smoothSeams(g: BufferGeometry) {
  g.computeVertexNormals()
  const p = g.attributes.position
  const n = g.attributes.normal
  const groups = new Map<string, number[]>()
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`
    const list = groups.get(key)
    if (list) list.push(i)
    else groups.set(key, [i])
  }
  const v = new Vector3()
  const tmp = new Vector3()
  for (const ids of groups.values()) {
    if (ids.length < 2) continue
    v.set(0, 0, 0)
    for (const i of ids) v.add(tmp.fromBufferAttribute(n, i))
    v.normalize()
    for (const i of ids) n.setXYZ(i, v.x, v.y, v.z)
  }
  return g
}

// ---------------------------------------------------------------------------------------
// Neck

/** Neck column: slim under the head, widening a little towards its base, which stays inside the torso. */
export const NECK = { top: -0.3, bottom: -0.84, squash: 0.92 }
export const neckRadius = (y: number) => 0.212 + 0.075 * smooth(-0.36, -0.82, y)

export function makeNeckGeometry() {
  const pts: Vector2[] = []
  for (let i = 0; i <= 48; i++) {
    const y = NECK.bottom + ((NECK.top - NECK.bottom) * i) / 48
    pts.push(new Vector2(neckRadius(y), y))
  }
  return new LatheGeometry(pts, 96)
}

/** Point on the (squashed) neck at angle phi (0 = front, π/2 = +x) and height y, with its outward normal. */
function neckFrame(phi: number, y: number) {
  const r = neckRadius(y)
  const s = Math.sin(phi)
  const c = Math.cos(phi)
  return { point: new Vector3(s * r, y, c * r * NECK.squash), normal: new Vector3(s * NECK.squash, 0, c).normalize() }
}

/**
 * Crew-neck rib hugging the neck: a rounded band whose radius follows the neck profile at every
 * height and which dips towards the front.
 */
export function makeNeckBand({ h, t, dip, lift }: { h: number; t: number; dip: number; lift: number }) {
  const pts: Vector2[] = []
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * PI * 2
    const cx = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.4 * t
    const cy = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.4 * h
    pts.push(new Vector2(1 + cx, cy)) // offset keeps the radius positive; removed again below
  }
  const g = new LatheGeometry(pts, 160)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const phi = Math.atan2(p.getX(i), p.getZ(i))
    const cx = Math.hypot(p.getX(i), p.getZ(i)) - 1
    const cy = p.getY(i)
    const yc = lift - dip * Math.cos(phi)
    // wider at the bottom, where the rib rests on the shoulders
    const r = neckRadius(yc + cy) + 0.012 + cx + 0.018 * (0.5 - cy / (2 * h))
    p.setXYZ(i, Math.sin(phi) * r, yc + cy, Math.cos(phi) * r)
  }
  return smoothSeams(g)
}

// ---------------------------------------------------------------------------------------
// Torso

/** Torso capsule: radius, height of its straight part, centre and scale (wide in x, shallow in z). */
export const TORSO = { radius: 0.45, height: 0.35, y: -1.08, scale: [1.3, 1, 0.78] as [number, number, number] }
const R = TORSO.radius
const EDGE = TORSO.height / 2
const [SX, , SZ] = TORSO.scale
const CAP_ARC = (PI / 2) * R
/** Length of the capsule profile from pole to pole, which CapsuleGeometry maps v = 0..1 onto. */
export const TORSO_ARC = 2 * CAP_ARC + TORSO.height

/** How far the top of the capsule is lifted into a trapezius slope rising to the neck (unscaled units). */
function shoulderLift(xu: number, zu: number) {
  const t = Math.min(1, Math.hypot(xu, zu * 1.1) / (R * 0.8))
  return 0.1 * (1 - t * t * (3 - 2 * t))
}

/** Torso capsule with the top lifted into a trapezius slope that rises into the neck. */
export function makeTorsoGeometry() {
  const g = new CapsuleGeometry(R, TORSO.height, 48, 128, 4)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    if (y > EDGE) p.setY(i, y + shoulderLift(p.getX(i), p.getZ(i)))
  }
  return smoothSeams(g)
}

/** Point on the torso at capsule angle theta and profile arc length: the capsule's own UVs, in radians and units. */
export function torsoPoint(theta: number, arc: number, target = new Vector3()) {
  let y: number
  let r: number
  if (arc < CAP_ARC) {
    y = -EDGE - R * Math.cos(arc / R)
    r = R * Math.sin(arc / R)
  } else if (arc < CAP_ARC + TORSO.height) {
    y = arc - CAP_ARC - EDGE
    r = R
  } else {
    const a = (arc - CAP_ARC - TORSO.height) / R
    y = EDGE + R * Math.sin(a)
    r = R * Math.cos(a)
  }
  const xu = -r * Math.cos(theta)
  const zu = r * Math.sin(theta)
  if (y > EDGE) y += shoulderLift(xu, zu)
  return target.set(xu * SX, TORSO.y + y, zu * SZ)
}

/** Capsule angle and arc length of a point on the torso (the inverse of torsoPoint). */
function torsoParams(p: Vector3): [number, number] {
  const xu = p.x / SX
  const zu = p.z / SZ
  const r = Math.hypot(xu, zu)
  let theta = Math.atan2(zu, -xu)
  if (theta < 0) theta += 2 * PI
  let y = p.y - TORSO.y
  if (y > EDGE) {
    y -= shoulderLift(xu, zu)
    return [theta, CAP_ARC + TORSO.height + R * Math.atan2(y - EDGE, r)]
  }
  if (y >= -EDGE) return [theta, CAP_ARC + y + EDGE]
  return [theta, R * Math.atan2(r, -EDGE - y)]
}

/** Torso point at capsule parameters, with its outward normal. */
function torsoFrame(theta: number, arc: number) {
  const e = 1e-4
  const dt = torsoPoint(theta + e, arc).sub(torsoPoint(theta - e, arc))
  const da = torsoPoint(theta, arc + e).sub(torsoPoint(theta, arc - e))
  return { point: torsoPoint(theta, arc), normal: dt.cross(da).normalize() }
}

/** z of the front of the torso at (x, y), or NaN where (x, y) is off it. */
function torsoFrontZ(x: number, y: number) {
  const xu = x / SX
  const yr = y - TORSO.y
  const rr = R * R - xu * xu
  if (rr <= 0 || yr < -EDGE) return NaN
  if (yr <= EDGE) return Math.sqrt(rr) * SZ
  // On the top cap the surface falls as z grows: bisect for the depth where it passes through y.
  const height = (zu: number) => EDGE + Math.sqrt(Math.max(0, rr - zu * zu)) + shoulderLift(xu, zu)
  if (height(0) < yr) return NaN
  let lo = 0
  let hi = Math.sqrt(rr)
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    if (height(mid) > yr) lo = mid
    else hi = mid
  }
  return ((lo + hi) / 2) * SZ
}

/** Front of the torso at (x, y), with its outward normal. */
function torsoFrontFrame(x: number, y: number) {
  const e = 5e-4
  const dx = (torsoFrontZ(x + e, y) - torsoFrontZ(x - e, y)) / (2 * e)
  const dy = (torsoFrontZ(x, y + e) - torsoFrontZ(x, y - e)) / (2 * e)
  return { point: new Vector3(x, y, torsoFrontZ(x, y)), normal: new Vector3(-dx, -dy, 1).normalize() }
}

/** Height of the top of the torso over (x, z). */
function torsoTopY(x: number, z: number) {
  const xu = x / SX
  const zu = z / SZ
  return TORSO.y + EDGE + Math.sqrt(Math.max(0, R * R - xu * xu - zu * zu)) + shoulderLift(xu, zu)
}

// ---------------------------------------------------------------------------------------
// Blazer: lapels and the open neck of the shirt, laid out in the front view as |x| at height y

/** The lapels run from under the shirt collar down to the top button, out of sight below the chest. */
export const LAPEL = { top: -0.5, bottom: -1.04, thickness: 0.013, bevel: 0.014 }
const lapelU = (y: number) => clamp01((y - LAPEL.bottom) / (LAPEL.top - LAPEL.bottom))
/** Edge of the jacket opening: a soft U from the button up to the sides of the neck. */
export const lapelInner = (y: number) => 0.175 * lapelU(y) ** 0.7
/** Notch on the lapel's outer edge, where it meets the jacket's collar (a soft scallop, not a cut). */
const NOTCH = { y: -0.605, depth: 0.045, half: 0.03 }

/** Outer fold of the lapel: widest across the chest, notched, then turning in under the collar at the top. */
export function lapelOuter(y: number) {
  const u = lapelU(y)
  const n = Math.max(0, 1 - Math.abs(y - NOTCH.y) / NOTCH.half)
  return lapelInner(y) + 0.16 * u ** 0.55 * (1 - 0.35 * smooth(0.85, 1, u)) - NOTCH.depth * n * n * (3 - 2 * n)
}

/** Lapel thickness: full on the chest, thinning to nothing under the collar at its top. */
const lapelRise = (y: number) => LAPEL.thickness * smooth(LAPEL.top, LAPEL.top - 0.07, y)

/** Skin showing at the open neck of the shirt, in a V that closes at the first fastened button. */
export const OPEN_NECK = { top: -0.5, bottom: -0.7 }
export const openNeckWidth = (y: number) =>
  0.13 * clamp01((y - OPEN_NECK.bottom) / (OPEN_NECK.top - OPEN_NECK.bottom)) ** 0.8

/** Distance from ax to the edge x = f(y), measured across the edge: positive outside it. */
function edgeDistance(f: (y: number) => number, ax: number, y: number) {
  const slope = (f(y + 1e-3) - f(y - 1e-3)) / 2e-3
  return (ax - f(y)) / Math.hypot(1, slope)
}

/** How far inside the lapel (x, y) lies, measured to its nearest edge; negative outside it. */
function lapelDepth(x: number, y: number) {
  const ax = Math.abs(x)
  return Math.min(edgeDistance(lapelInner, ax, y), -edgeDistance(lapelOuter, ax, y))
}

/** Height of the lapel over the jacket at (x, y), for whatever lies on top of it. */
function lapelHeight(x: number, y: number) {
  if (y > LAPEL.top || y < LAPEL.bottom) return 0
  return lapelRise(y) * roundEdge(lapelDepth(x, y) / LAPEL.bevel)
}

/**
 * A layer of cloth (or skin) lying on the front of the torso between two edges given as x at
 * height y, raised by `height` along the surface normal; where the height dips below zero it tucks
 * under the surface, so its border meets the torso without a seam. The UVs point at the torso
 * texture under the panel, kept `uvInset` inside its edges, so the layer wears the same cloth and
 * never picks up whatever the texture draws along its border.
 */
function makeFrontPanel(
  { top, bottom, left, right, height }: {
    top: number
    bottom: number
    left: (y: number) => number
    right: (y: number) => number
    height: (x: number, y: number) => number
  },
  rows: number,
  cols: number,
  { mirror = false, uvInset = 0 } = {},
) {
  const pos: number[] = []
  const uv: number[] = []
  const index: number[] = []
  for (const side of mirror ? [1, -1] : [1]) {
    const first = pos.length / 3
    for (let i = 0; i <= rows; i++) {
      const y = top + ((bottom - top) * i) / rows
      const xl = left(y)
      const xr = right(y)
      const inset = Math.min(uvInset, (xr - xl) / 2)
      for (let j = 0; j <= cols; j++) {
        // columns bunch up towards the borders, where the layer rounds over
        const lx = xl + ((xr - xl) * (1 - Math.cos((PI * j) / cols))) / 2
        const x = side * lx
        const [theta, arc] = torsoParams(torsoFrontFrame(side * Math.min(xr - inset, Math.max(xl + inset, lx)), y).point)
        const { point, normal } = torsoFrontFrame(x, y)
        point.addScaledVector(normal, height(x, y))
        pos.push(point.x, point.y, point.z)
        uv.push(theta / (2 * PI), arc / TORSO_ARC)
      }
    }
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        const a = first + i * (cols + 1) + j
        const b = a + cols + 1
        if (side > 0) index.push(a, b, a + 1, a + 1, b, b + 1)
        else index.push(a, a + 1, b, a + 1, b + 1, b)
      }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/** Both lapels: a fold of the jacket's cloth with soft rounded borders. */
export function makeLapelGeometry() {
  const tuck = 0.003
  return makeFrontPanel(
    {
      top: LAPEL.top,
      bottom: LAPEL.bottom,
      left: lapelInner,
      right: lapelOuter,
      height: (x, y) => -tuck + (lapelRise(y) + tuck) * roundEdge(lapelDepth(x, y) / LAPEL.bevel),
    },
    120,
    28,
    { mirror: true, uvInset: 0.008 },
  )
}

/** Skin of the chest showing in the open neck of the shirt, emerging from under the neck. */
export function makeOpenNeckGeometry() {
  const depth = (x: number, y: number) => -edgeDistance(openNeckWidth, Math.abs(x), y)
  return makeFrontPanel(
    {
      top: OPEN_NECK.top,
      bottom: OPEN_NECK.bottom,
      left: (y) => -openNeckWidth(y),
      right: openNeckWidth,
      height: (x, y) => -0.002 + 0.0045 * roundEdge(depth(x, y) / 0.01),
    },
    48,
    24,
  )
}

// ---------------------------------------------------------------------------------------
// Shirt collar

const COLLAR = { thickness: 0.014, clearance: 0.004 }

/** Height where the top of the torso meets the neck, at angle phi round it. */
function neckBaseY(phi: number) {
  let y = -0.47
  for (let i = 0; i < 3; i++) {
    const { point } = neckFrame(phi, y)
    y = torsoTopY(point.x, point.z)
  }
  return y
}

/** How far the collar stands up the neck above its base: lower towards the open front. */
const collarStand = (phi: number) => 0.03 - 0.022 * smooth(0.55, 0.9, Math.cos(phi))

/** Height of the collar's top fold on the neck, following the base of the neck round the shoulders. */
const foldY = (phi: number) => neckBaseY(phi) + collarStand(phi)

/**
 * Right half of the collar, from its front edge round to the back of the neck: the angle of the
 * fold on the neck, and where the outer edge lies, either at [x, y] on the chest (the collar point,
 * rounded at its tip) or at [angle, reach beyond the neck] on the shoulders.
 */
const COLLAR_SECTIONS: [fold: number, edge: [number, number], onChest: boolean][] = [
  [0.32, [0.163, -0.684], true],
  [0.36, [0.181, -0.705], true],
  [0.42, [0.2, -0.696], true],
  [0.62, [0.245, -0.62], true],
  [0.95, [0.95, 0.09], false],
  [PI / 2, [PI / 2, 0.1], false],
  [2.3, [2.3, 0.08], false],
  [PI, [PI, 0.06], false],
]

/** Centripetal Catmull-Rom through `values` at knots `t`; the first and last entries are phantom ends. */
function catmullRom(t: number[], values: number[][], x: number) {
  let i = 1
  while (i < t.length - 3 && x > t[i + 1]) i++
  const lerp = (a: number[], b: number[], ta: number, tb: number) =>
    a.map((v, k) => (v * (tb - x) + b[k] * (x - ta)) / (tb - ta))
  const a1 = lerp(values[i - 1], values[i], t[i - 1], t[i])
  const a2 = lerp(values[i], values[i + 1], t[i], t[i + 1])
  const a3 = lerp(values[i + 1], values[i + 2], t[i + 1], t[i + 2])
  return lerp(lerp(a1, a2, t[i - 1], t[i + 1]), lerp(a2, a3, t[i], t[i + 2]), t[i], t[i + 1])
}

function bezier([a, b, c, d]: Vector3[], v: number, out = new Vector3()) {
  const w = 1 - v
  return out
    .copy(a)
    .multiplyScalar(w * w * w)
    .addScaledVector(b, 3 * w * w * v)
    .addScaledVector(c, 3 * w * v * v)
    .addScaledVector(d, v * v * v)
}

function bezierTangent([a, b, c, d]: Vector3[], v: number, out = new Vector3()) {
  const w = 1 - v
  return out
    .subVectors(b, a)
    .multiplyScalar(3 * w * w)
    .addScaledVector(c.clone().sub(b), 6 * w * v)
    .addScaledVector(d.clone().sub(c), 3 * v * v)
}

/**
 * Shirt collar in one piece, from the left point round the back of the neck to the right point.
 * Each cross-section is a cubic curve that leaves the fold on the neck heading down (the stand),
 * then lands tangent on the shoulders or chest; it is thickened into a closed, rounded band, and
 * its ends taper into soft front edges.
 */
export function makeCollarGeometry() {
  // Control points: fold angle on the neck and outer edge on the torso (as capsule parameters),
  // mirrored for the left half so the whole collar is one spline.
  const right = COLLAR_SECTIONS.map(([fold, [a, b], onChest]) => {
    let p: Vector3
    if (onChest) p = new Vector3(a, b, torsoFrontZ(a, b))
    else {
      const r = neckRadius(foldY(a)) + b
      const x = Math.sin(a) * r
      const z = Math.cos(a) * r * NECK.squash
      p = new Vector3(x, torsoTopY(x, z), z)
    }
    const [theta, arc] = torsoParams(p)
    return { p, value: [theta, arc, fold] }
  })
  const left = right
    .slice(0, -1)
    .reverse()
    .map(({ p, value: [theta, arc, fold] }) => ({
      p: new Vector3(-p.x, p.y, p.z),
      value: [3 * PI - theta, arc, 2 * PI - fold],
    }))
  const ctrl = [...right, ...left]
  const knots = [0]
  for (let i = 1; i < ctrl.length; i++) knots.push(knots[i - 1] + Math.sqrt(ctrl[i].p.distanceTo(ctrl[i - 1].p)))
  const n = ctrl.length
  const values = [
    ctrl[0].value.map((v, k) => 2 * v - ctrl[1].value[k]),
    ...ctrl.map((c) => c.value),
    ctrl[n - 1].value.map((v, k) => 2 * v - ctrl[n - 2].value[k]),
  ]
  const t = [2 * knots[0] - knots[1], ...knots, 2 * knots[n - 1] - knots[n - 2]]

  const section = (s: number, thick: number) => {
    const [theta, arc, fold] = catmullRom(t, values, s)
    const neck = neckFrame(fold, foldY(fold))
    const torso = torsoFrame(theta, arc)
    const F = neck.point.clone().addScaledVector(neck.normal, thick / 2 - 0.0015)
    const lift = thick / 2 + COLLAR.clearance + (torso.point.z > 0 ? lapelHeight(torso.point.x, torso.point.y) : 0)
    const O = torso.point.clone().addScaledVector(torso.normal, lift)
    // the stand: down along the neck, stopping short of where the shoulders meet it
    const K1 = F.clone().addScaledVector(neck.normal, 0.004)
    K1.y -= 0.6 * collarStand(fold)
    const toFold = F.clone().sub(O)
    const span = toFold.length()
    toFold.addScaledVector(torso.normal, -toFold.dot(torso.normal)).normalize()
    return { ctrl: [F, K1, O.clone().addScaledVector(toFold, 0.4 * span), O], outward: torso.normal }
  }

  // Rows along the collar, bunched up at its two ends (the visible points) and sparse at the back.
  const ROWS = 360
  const span = knots[n - 1]
  const along = Array.from({ length: ROWS + 1 }, (_, i) => {
    const u = i / ROWS
    return span * (u - (0.75 * Math.sin(2 * PI * u)) / (2 * PI))
  })
  // Thickness tapers to nothing over the last half-thickness at each end: a rounded front edge.
  const mid = along.map((s) => bezier(section(s, COLLAR.thickness).ctrl, 0.5))
  const run = [0]
  for (let i = 1; i <= ROWS; i++) run.push(run[i - 1] + mid[i].distanceTo(mid[i - 1]))
  const thickness = run.map((d) => COLLAR.thickness * roundEdge(Math.min(d, run[ROWS] - d) / (COLLAR.thickness / 2)))

  // Cross-section loop as (v across the collar, w through its thickness): outer face, rounded
  // outer edge, inner face, rounded fold.
  const FLAT = 20
  const ROUND = 10
  const pos: number[] = []
  const P = new Vector3()
  const dv = new Vector3()
  const ds = new Vector3()
  const normal = new Vector3()
  for (let i = 0; i <= ROWS; i++) {
    const thick = thickness[i]
    const { ctrl, outward } = section(along[i], thick)
    const e = 1e-3
    const ahead = section(Math.min(span, along[i] + e), thick).ctrl
    const behind = section(Math.max(0, along[i] - e), thick).ctrl
    let width = 0
    for (let k = 1; k <= 16; k++) width += bezier(ctrl, k / 16).distanceTo(bezier(ctrl, (k - 1) / 16))
    const round = Math.min(0.4, thick / 2 / width)
    const loop: [number, number][] = []
    for (let k = 0; k < FLAT; k++) loop.push([round + ((1 - 2 * round) * k) / FLAT, 1])
    for (let k = 0; k < ROUND; k++) {
      const a = PI / 2 - (PI * k) / ROUND
      loop.push([1 - round + round * Math.cos(a), Math.sin(a)])
    }
    for (let k = 0; k < FLAT; k++) loop.push([1 - round - ((1 - 2 * round) * k) / FLAT, -1])
    for (let k = 0; k < ROUND; k++) {
      const a = -PI / 2 - (PI * k) / ROUND
      loop.push([round + round * Math.cos(a), Math.sin(a)])
    }
    // normals of the mid-surface, turned to face away from the body
    bezierTangent(ctrl, 1, dv)
    ds.subVectors(bezier(ahead, 1), bezier(behind, 1))
    const sign = normal.crossVectors(ds, dv).dot(outward) < 0 ? -1 : 1
    for (const [v, w] of loop) {
      bezier(ctrl, v, P)
      bezierTangent(ctrl, v, dv)
      ds.subVectors(bezier(ahead, v), bezier(behind, v))
      normal.crossVectors(ds, dv).normalize().multiplyScalar(sign)
      P.addScaledVector(normal, (w * thick) / 2)
      pos.push(P.x, P.y, P.z)
    }
  }

  const L = 2 * (FLAT + ROUND)
  const index: number[] = []
  for (let i = 0; i < ROWS; i++)
    for (let k = 0; k < L; k++) {
      const a = i * L + k
      const b = i * L + ((k + 1) % L)
      index.push(a, a + L, b, b, a + L, b + L)
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  // Wind the faces outwards: the outer face of the middle row must face away from the body.
  const probe = (ROWS / 4) * L + FLAT / 2
  const expected = section(along[ROWS / 4], COLLAR.thickness).outward
  if (new Vector3().fromBufferAttribute(g.attributes.normal, probe).dot(expected) < 0) {
    for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]
    g.setIndex(index)
    g.computeVertexNormals()
  }
  return g
}
