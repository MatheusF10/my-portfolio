import { SphereGeometry } from 'three'

/**
 * Shape of the stylised head, shared by the 3D model and the procedural textures.
 *
 * The head is a superellipsoid rather than a sphere: full cheeks, a broad soft jaw and a
 * slightly flatter face, the rounded-square silhouette of 3D character avatars. Units are
 * scene units in head space: eye level is y = 0 and +z points out of the face.
 */
export const HEAD = { b: 0.62, pH: 2.5, pV: 2.8 }
const mH = 2 / HEAD.pH
const mV = 2 / HEAD.pV
/** Longitude of the UV seam: at the back of the head, out of sight. */
export const PHI0 = (3 * Math.PI) / 2

export const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}
const spow = (v: number, m: number) => Math.sign(v) * Math.abs(v) ** m

/** Half-width at height y: widest at the cheeks, gently narrower at the crown and chin. */
export function halfWidth(y: number) {
  return 0.585 + 0.03 * Math.exp(-(((y + 0.12) / 0.22) ** 2)) - 0.04 * smooth(0.2, 0.62, y) - 0.07 * smooth(-0.3, -0.62, y)
}

/** Half-depth (front to back) at height y. */
export function halfDepth(y: number) {
  return 0.55 + 0.02 * Math.exp(-(((y + 0.1) / 0.25) ** 2)) - 0.03 * smooth(-0.3, -0.62, y)
}

/** Point on the head for sphere angles (theta from the top, phi in three's convention). */
export function headPoint(phi: number, theta: number): [number, number, number] {
  const y = HEAD.b * spow(Math.cos(theta), mV)
  const ring = spow(Math.sin(theta), mV)
  return [halfWidth(y) * ring * spow(-Math.cos(phi), mH), y, halfDepth(y) * ring * spow(Math.sin(phi), mH)]
}

/** Horizontal cross-section size at height y, as a fraction of the full width and depth. */
function section(y: number) {
  return Math.max(0, 1 - Math.abs(y / HEAD.b) ** HEAD.pV) ** (HEAD.pH / HEAD.pV)
}

/** z of the face surface at (x, y). */
export function frontZ(x: number, y: number) {
  const rest = section(y) - Math.abs(x / halfWidth(y)) ** HEAD.pH
  return halfDepth(y) * Math.max(0, rest) ** (1 / HEAD.pH)
}

/** |x| of the side of the head at height y and depth z. */
export function sideX(y: number, z: number) {
  const rest = section(y) - Math.abs(z / halfDepth(y)) ** HEAD.pH
  return halfWidth(y) * Math.max(0, rest) ** (1 / HEAD.pH)
}

/** Surface point and the rotation that turns +z into the surface normal there. */
export function surfaceFrame(x: number, y: number) {
  const e = 0.004
  const fx = (frontZ(x + e, y) - frontZ(x - e, y)) / (2 * e)
  const fy = (frontZ(x, y + e) - frontZ(x, y - e)) / (2 * e)
  const rx = Math.atan(fy)
  return { z: frontZ(x, y), rx, ry: Math.atan(-fx * Math.cos(rx)) }
}

/** Seam and pole vertices are duplicated in a sphere; give them one shared, smooth normal. */
function smoothSeams(g: SphereGeometry, segments: number) {
  const n = g.attributes.normal
  const row = segments + 1
  for (let iy = 0; iy <= segments; iy++) {
    const a = iy * row
    const b = a + segments
    if (iy === 0 || iy === segments) {
      for (let ix = 0; ix < row; ix++) n.setXYZ(a + ix, 0, iy === 0 ? 1 : -1, 0)
      continue
    }
    const x = n.getX(a) + n.getX(b)
    const y = n.getY(a) + n.getY(b)
    const z = n.getZ(a) + n.getZ(b)
    const l = Math.hypot(x, y, z) || 1
    n.setXYZ(a, x / l, y / l, z / l)
    n.setXYZ(b, x / l, y / l, z / l)
  }
  n.needsUpdate = true
}

/**
 * Head mesh with the sphere's UV layout (so textures painted by angle land on the face),
 * optionally pushed out along the normals to make a shell for hair.
 */
export function makeHeadGeometry(offset = 0, segments = 192) {
  const g = new SphereGeometry(1, segments, segments)
  const p = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = headPoint(uv.getX(i) * Math.PI * 2 + PHI0, (1 - uv.getY(i)) * Math.PI)
    p.setXYZ(i, x, y, z)
  }
  g.computeVertexNormals()
  smoothSeams(g, segments)
  if (offset) {
    const n = g.attributes.normal
    for (let i = 0; i < p.count; i++) {
      p.setXYZ(i, p.getX(i) + n.getX(i) * offset, p.getY(i) + n.getY(i) * offset, p.getZ(i) + n.getZ(i) * offset)
    }
    g.computeVertexNormals()
    smoothSeams(g, segments)
  }
  g.computeBoundingSphere()
  return g
}
