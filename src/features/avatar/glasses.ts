import {
  BufferGeometry,
  CatmullRomCurve3,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Path,
  QuadraticBezierCurve,
  Shape,
  ShapeGeometry,
  Vector2,
  Vector3,
} from 'three'
import { sideX, surfaceFrame } from './head'

/**
 * Geometry of the glasses: a squared acetate frame (moulded front with a keyhole-free
 * saddle bridge) and straight, rigid temples. The front is drawn flat, x across from the
 * middle of the bridge and y up from the lens centres, then wrapped round the face: it
 * bends most at the bridge and only gently across each lens.
 */
export const FRAME = {
  y: 0.015, // height of the lens centres
  out: 0.05, // gap from the face to the lens centre, along the face normal
  depth: 0.016, // acetate thickness, before the bevel
  bevel: 0.004,
  lensBend: 0.5, // curvature across each lens...
  bridgeBend: 1.8, // ...plus this much more at the bridge,
  bridgeWidth: 0.05, // spread over about this half-width
  uvScale: 3, // tortoiseshell tiles per scene unit
}

type Corner = readonly [x: number, y: number, radius: number]
const mirror = (corners: readonly Corner[]) => corners.map(([x, y, r]): Corner => [-x, y, r]).reverse()

/**
 * Right half of the front, from the top of the bridge round the lens to where the bridge
 * leaves the rim (the left half is its mirror image), for lenses centred at x = ±lx. The
 * top dips at the bridge so each lens reads as its own rounded square, and the end piece
 * sticks out at the top outer corner, where the temple hinges.
 */
function frontCorners(lx: number): Corner[] {
  return [
    [lx - 0.162, 0.128, 0.045],
    [lx + 0.178, 0.138, 0.014],
    [lx + 0.178, 0.098, 0.012],
    [lx + 0.165, 0.074, 0.025],
    [lx + 0.152, -0.142, 0.1],
    [lx - 0.146, -0.142, 0.095],
    [lx - 0.162, -0.028, 0.03],
  ]
}
const BRIDGE_TOP: Corner = [0, 0.094, 0.05]
const BRIDGE_ARCH: Corner = [0, -0.006, 0.08]
/** Lens opening: the rim is heavier along the brow than at the sides and bottom. */
function lensCorners(lx: number): Corner[] {
  return [
    [lx - 0.138, 0.094, 0.04],
    [lx + 0.143, 0.102, 0.036],
    [lx + 0.131, -0.122, 0.085],
    [lx - 0.125, -0.122, 0.08],
  ]
}

/**
 * Closed outline through `corners`, each rounded with its own radius and sampled densely,
 * straight edges included, so that the shape can be bent afterwards.
 */
function roundedOutline(corners: readonly Corner[], step = 0.006) {
  const pts: Vector2[] = []
  const add = (p: Vector2) => {
    const last = pts.at(-1)
    if (last) {
      const d = last.distanceTo(p)
      if (d < 1e-6) return
      const k = Math.ceil(d / step)
      for (let i = 1; i < k; i++) pts.push(last.clone().lerp(p, i / k))
    }
    pts.push(p)
  }
  const n = corners.length
  for (let i = 0; i < n; i++) {
    const [x, y, r] = corners[i]
    const [ax, ay] = corners[(i + n - 1) % n]
    const [bx, by] = corners[(i + 1) % n]
    const c = new Vector2(x, y)
    const a = new Vector2(ax, ay)
    const b = new Vector2(bx, by)
    const p0 = c.clone().lerp(a, Math.min(r, c.distanceTo(a) / 2) / c.distanceTo(a))
    const p2 = c.clone().lerp(b, Math.min(r, c.distanceTo(b) / 2) / c.distanceTo(b))
    for (const p of new QuadraticBezierCurve(p0, c, p2).getPoints(10)) add(p)
  }
  add(pts[0].clone())
  if (pts.length > 1 && pts[pts.length - 1].distanceTo(pts[0]) < 1e-6) pts.pop()
  return pts
}

/**
 * Maps the flat front onto the face. The bridge-to-temple line follows a curve whose bend
 * is strongest at the bridge; the whole front is then tilted with the face and set out in
 * front of the eyes. Normals are turned with the same rotations, so shading does not depend
 * on how the outline was triangulated.
 */
export function makeFrontPlacement(eyeX: number) {
  const ds = 0.0005
  const steps = 1200 // covers |x| up to 0.6
  const phi = [0]
  const cx = [0]
  const cz = [0]
  for (let i = 1; i <= steps; i++) {
    const k = FRAME.lensBend + FRAME.bridgeBend * Math.exp(-((((i - 0.5) * ds) / FRAME.bridgeWidth) ** 2))
    const mid = phi[i - 1] + (k * ds) / 2
    phi.push(phi[i - 1] + k * ds)
    cx.push(cx[i - 1] + Math.cos(mid) * ds)
    cz.push(cz[i - 1] - Math.sin(mid) * ds)
  }
  const at = (arr: number[], s: number) => {
    const f = Math.min(s / ds, steps)
    const i = Math.min(Math.floor(f), steps - 1)
    return arr[i] + (arr[i + 1] - arr[i]) * (f - i)
  }
  const eye = surfaceFrame(eyeX, FRAME.y)
  const z0 = eye.z + FRAME.out * Math.cos(eye.ry) - at(cz, eyeX)
  const cos = Math.cos(eye.rx)
  const sin = Math.sin(eye.rx)
  const tilt = (x: number, y: number, z: number, offset: number) =>
    new Vector3(x, offset * FRAME.y + y * cos - z * sin, offset * z0 + y * sin + z * cos)
  const angle = (x: number) => (x < 0 ? -1 : 1) * at(phi, Math.abs(x))
  return {
    point(x: number, y: number, z: number) {
      const a = angle(x)
      const X = Math.sign(a || 1) * at(cx, Math.abs(x)) + z * Math.sin(a)
      return tilt(X, y, at(cz, Math.abs(x)) + z * Math.cos(a), 1)
    },
    normal(x: number, nx: number, ny: number, nz: number) {
      const a = angle(x)
      return tilt(nx * Math.cos(a) + nz * Math.sin(a), ny, -nx * Math.sin(a) + nz * Math.cos(a), 0)
    },
  }
}
type Placement = ReturnType<typeof makeFrontPlacement>

/** Moves every vertex of a flat geometry (and its normal) onto the face; UVs follow the flat layout. */
function placeFront(g: BufferGeometry, place: Placement, zShift = 0) {
  const pos = g.attributes.position
  const nor = g.attributes.normal
  const uv = g.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    uv.setXY(i, x * FRAME.uvScale, y * FRAME.uvScale)
    const p = place.point(x, y, pos.getZ(i) + zShift)
    const n = place.normal(x, nor.getX(i), nor.getY(i), nor.getZ(i))
    pos.setXYZ(i, p.x, p.y, p.z)
    nor.setXYZ(i, n.x, n.y, n.z)
  }
  g.computeBoundingSphere()
  return g
}

/** Half-sizes of a temple's cross-section: taller than thick, so it reads as a rigid bar. */
export const TEMPLE = { halfHeight: 0.017, halfThickness: 0.006 }

/**
 * Temple: a straight bar with rounded edges swept along `curve`, slimming a little after
 * the bend behind the ear and ending in a rounded tip.
 */
function makeTemple(curve: CatmullRomCurve3, bendAt: number, segments = 160, perCorner = 5) {
  const pos: number[] = []
  const nor: number[] = []
  const index: number[] = []
  const p = new Vector3()
  const t = new Vector3()
  const up = new Vector3()
  const side = new Vector3()
  const ring = perCorner * 4
  for (let i = 0; i <= segments; i++) {
    const u = i / segments
    curve.getPointAt(u, p)
    curve.getTangentAt(u, t)
    up.set(0, 1, 0).addScaledVector(t, -t.y).normalize()
    side.crossVectors(t, up)
    const tip = u > 0.94 ? Math.sqrt(Math.max(0, 1 - ((u - 0.94) / 0.06) ** 2)) : 1
    const slim = u > bendAt ? 1 - 0.25 * Math.min(1, (u - bendAt) / 0.05) : 1
    const h = TEMPLE.halfHeight * slim * tip
    const w = TEMPLE.halfThickness * tip
    const rc = 0.8 * w
    for (let c = 0; c < 4; c++) {
      const cs = c === 0 || c === 3 ? 1 : -1
      const cu = c < 2 ? 1 : -1
      for (let j = 0; j < perCorner; j++) {
        const angle = (c + j / (perCorner - 1)) * (Math.PI / 2)
        const ca = Math.cos(angle)
        const sa = Math.sin(angle)
        const s = cs * (w - rc) + rc * ca
        const v = cu * (h - rc) + rc * sa
        pos.push(p.x + side.x * s + up.x * v, p.y + side.y * s + up.y * v, p.z + side.z * s + up.z * v)
        nor.push(side.x * ca + up.x * sa, side.y * ca + up.y * sa, side.z * ca + up.z * sa)
      }
    }
    if (i === segments) break
    for (let j = 0; j < ring; j++) {
      const a = i * ring + j
      const b = i * ring + ((j + 1) % ring)
      index.push(a, a + ring, b, b, a + ring, b + ring)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3))
  g.setIndex(index)
  return g
}

/**
 * Where a temple rests on top of the ear and where its tip ends behind it, and the control
 * point (|x|, z) of its run seen from above. The head is too round for a dead-straight
 * temple, so the run is one wide arc that stands clear of the head (>= 0.015) and only
 * meets it at the ear.
 */
const EAR_REST = { y: 0.122, z: 0.0, lift: 0.02 }
const EAR_TIP = { y: 0.06, z: -0.11, lift: 0.014 }
const RUN_CONTROL = { x: 0.62, z: 0.38 }

/**
 * Path of one temple: from inside the end piece, splaying outwards, back to the top of the ear in a single
 * rigid sweep (straight in profile: its height changes linearly), then a short rounded bend
 * down behind the ear. Returns the curve and the share of its length where the bend starts.
 */
export function templePath(place: Placement, side: 1 | -1, eyeX: number) {
  const hinge = side * (eyeX + 0.168)
  const start = place.point(hinge, 0.116, -0.004)
  const rest = new Vector3(side * (sideX(EAR_REST.y, EAR_REST.z) + EAR_REST.lift), EAR_REST.y, EAR_REST.z)
  const tip = new Vector3(side * (sideX(EAR_TIP.y, EAR_TIP.z) + EAR_TIP.lift), EAR_TIP.y, EAR_TIP.z)
  const control = new Vector3(side * RUN_CONTROL.x, 0, RUN_CONTROL.z)
  const run = [0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((u) => {
    const p = start
      .clone()
      .multiplyScalar((1 - u) ** 2)
      .addScaledVector(control, 2 * u * (1 - u))
      .addScaledVector(rest, u * u)
    return p.setY(start.y + (rest.y - start.y) * u)
  })
  const pts = [start, ...run, rest, rest.clone().lerp(tip, 0.45).setY(rest.y - 0.02), tip]
  const curve = new CatmullRomCurve3(pts, false, 'centripetal')
  const lengths = curve.getLengths(400)
  const total = lengths[lengths.length - 1]
  const restLength = start.distanceTo(rest)
  return { curve, bendAt: Math.min(0.95, restLength / total) }
}

/** Every mesh of the glasses, in head space, for lenses centred at x = ±eyeX. */
export function makeGlassesGeometry(eyeX: number) {
  const place = makeFrontPlacement(eyeX)
  const right = frontCorners(eyeX)
  const shape = new Shape(roundedOutline([BRIDGE_TOP, ...right, BRIDGE_ARCH, ...mirror(right)]))
  const openings = [lensCorners(eyeX), mirror(lensCorners(eyeX))].map((corners) => roundedOutline(corners))
  shape.holes = openings.map((pts) => new Path(pts))
  const front = placeFront(
    new ExtrudeGeometry(shape, {
      depth: FRAME.depth,
      bevelEnabled: true,
      bevelThickness: FRAME.bevel,
      bevelSize: 0.003,
      bevelSegments: 5,
    }),
    place,
    -FRAME.depth / 2,
  )
  const lenses = openings.map((pts) => placeFront(new ShapeGeometry(new Shape(pts)), place))
  const temples = ([-1, 1] as const).map((s) => {
    const { curve, bendAt } = templePath(place, s, eyeX)
    return makeTemple(curve, bendAt)
  })
  return { front, lenses, temples }
}
