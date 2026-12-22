import {
  ClampToEdgeWrapping,
  Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
} from 'three'
import type { AvatarTraits } from '../../../content/schemas'
import { LAPEL, lapelInner, lapelOuter, OPEN_NECK, TORSO_ARC, torsoPoint } from './body'
import { headPoint, PHI0, smooth } from './head'
import { BEARD_MOUTH_SCALE, CLOSED, MOUTH, mouthDistance } from './mouth'

/**
 * Procedural texture maps for the 3D avatar, generated once per trait set.
 *
 * Hair, beard and eyebrows are painted onto a shell that wraps the head instead of being
 * separate solid pieces: a density field (where hair grows) drives the colour, a grainy
 * alpha (so edges thin out strand by strand), a displacement map (volume) and a bump map
 * (fine strand detail). Each texel is mapped back to its point on the head (head.ts), so
 * the density is defined in head space, where the eyes, nose and mouth are placed too.
 */

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

/** Deterministic per-pixel noise in [0, 1]. */
function hash(x: number, y: number) {
  let h = (x * 374761393 + y * 668265263) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

/** Eased interpolation through [x, y] keyframes. */
function curve(points: readonly (readonly [number, number])[], x: number) {
  for (let i = 1; i < points.length; i++) {
    if (x <= points[i][0]) {
      const [x0, y0] = points[i - 1]
      const [x1, y1] = points[i]
      return y0 + (y1 - y0) * smooth(0, 1, (x - x0) / (x1 - x0))
    }
  }
  return points[points.length - 1][1]
}

function texture(data: Uint8Array, w: number, h: number, srgb: boolean) {
  const t = new DataTexture(data, w, h)
  t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace
  t.magFilter = LinearFilter
  t.minFilter = LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.wrapS = RepeatWrapping
  t.wrapT = ClampToEdgeWrapping
  t.anisotropy = 16
  t.needsUpdate = true
  return t
}

function rgb255(hex: string) {
  const c = new Color(hex)
  c.convertLinearToSRGB()
  return [c.r * 255, c.g * 255, c.b * 255] as const
}

// ---------------------------------------------------------------------------------------
// Hair, beard and eyebrows

// Keyframes are [angle around the head from the front of the face (0..π), height].
/** Close crop: high hairline with receding temples, above the ears, down to the nape. */
const HAIRLINE_BUZZ = [
  [0, 0.43],
  [0.3, 0.445],
  [0.52, 0.5],
  [0.8, 0.4],
  [1.15, 0.2],
  [1.45, 0.13],
  [1.75, 0.13],
  [2.2, -0.12],
  [Math.PI, -0.32],
] as const
/** Fuller cuts: a fringe over the forehead. */
const HAIRLINE_FULL = [
  [0, 0.28],
  [0.5, 0.3],
  [0.9, 0.2],
  [1.2, 0.14],
  [1.45, 0.13],
  [1.75, 0.13],
  [2.2, -0.15],
  [Math.PI, -0.38],
] as const
/**
 * Upper edge of a short trimmed beard, without the moustache. It starts a little below the
 * corners of the mouth, leaving a strip of bare skin between them and the moustache, and
 * from there the cheek line rises on a diagonal to sideburns that meet the hair in front of
 * the ears, then falls behind the jaw. Under the lower lip it dips into a rounded patch of
 * bare chin.
 */
const BEARD_TOP = [
  [0, -0.38],
  [0.15, -0.36],
  [0.3, -0.315],
  [0.42, -0.315],
  [0.65, -0.3],
  [0.9, -0.21],
  [1.1, -0.09],
  [1.29, 0.08],
  [1.36, 0.15],
  [1.41, 0.15],
  [1.47, -0.26],
  [1.9, -0.44],
  [Math.PI, -0.6],
] as const
/** How far each kind of hair stands off the skin, as a share of the displacement scale. */
const HAIR_HEIGHT: Record<AvatarTraits['hairStyle'], number> = { bald: 0, buzz: 0, short: 1, long: 1, bun: 1 }
const BEARD_HEIGHT = 0.2
const BROW_HEIGHT = 0.6

export type HairOptions = { color: string; style: AvatarTraits['hairStyle']; beard: boolean }

/** Where hair grows, at a point in head space: [scalp hair, beard, eyebrows], each 0..1. */
function hairDensity(x: number, y: number, z: number, { style, beard }: HairOptions): [number, number, number] {
  const ax = Math.abs(x)
  const a = Math.atan2(ax, z)

  let hair = 0
  if (style !== 'bald') {
    let yb = curve(style === 'buzz' ? HAIRLINE_BUZZ : HAIRLINE_FULL, a)
    // scalloped fringe for the fuller cuts
    if (style !== 'buzz') yb += 0.025 * (0.5 + 0.5 * Math.sin(a * 18)) * smooth(0.9, 0.3, a)
    hair = smooth(yb - 0.02, yb + 0.02, y)
    // a close crop on thinning hair: the crown is sparser, so some scalp shows through
    if (style === 'buzz') hair *= 1 - 0.4 * smooth(0.42, 0.6, y)
  }

  let whiskers = 0
  if (beard) {
    const yt = curve(BEARD_TOP, a)
    // A trimmed beard: a crisp edge all along, a touch softer on the cheeks.
    const fade = 0.01 + 0.006 * smooth(0.35, 0.8, a) - 0.004 * smooth(1.2, 1.4, a)
    let b = smooth(yt + 0.006, yt - fade, y)
    // Dense on the chin and jaw, a little sparser on the cheeks just under the cheek line.
    b *= 1 - 0.12 * smooth(0.45, 0.75, a) * smooth(yt - 0.13, yt - 0.01, y)
    if (z > 0.3) {
      // Moustache: full, from just under the nose down to the lip, drooping a little and
      // ending just past the corners of the mouth, clear of the beard below.
      const top = -0.178 - 0.6 * x * x
      const m = smooth(top + 0.006, top - 0.01, y) * smooth(-0.236, -0.224, y) * smooth(0.142, 0.12, ax)
      b = Math.max(b, m)
      // Keep the closed lips clear (the shell fades the beard round the mouth as it opens, see
      // mouthCut): a thin margin under the moustache, a wider one round the full lower lip.
      const d = mouthDistance(x, y, BEARD_MOUTH_SCALE, CLOSED)
      const lower = smooth(MOUTH.top + 0.01, MOUTH.top - 0.03, y)
      const m0 = 0.016 + 0.02 * lower
      b *= smooth(m0, m0 + 0.008, d)
      // Above the lip line, also keep clear of the open smile's wider corners (stray tips of
      // the moustache would sit right where they rise).
      const dOpen = mouthDistance(x, y, BEARD_MOUTH_SCALE)
      b *= 1 - smooth(MOUTH.top - 0.012, MOUTH.top, y) * (1 - smooth(0.006, 0.014, dOpen))
    }
    whiskers = b
  }

  // Eyebrows: thick and dark, fullest at the inner end, rounded ends, dipping a little outside.
  let brow = 0
  if (z > 0.3 && ax > 0.08 && ax < 0.42) {
    const n = (ax - 0.24) / 0.14
    const yl = 0.2 + 0.016 * (1 - n * n) - 0.012 * n
    const end = Math.sqrt(Math.max(0, 1 - Math.abs(n / 1.05) ** 6))
    const tb = (0.038 - 0.012 * clamp01((n + 1) / 2)) * end
    if (tb > 0) brow = smooth(tb, tb * 0.45, Math.abs(y - yl))
  }

  return [hair, whiskers, brow]
}

export function makeHairMaps(opts: HairOptions, W = 2048, H = 1024) {
  // The density field is smooth, so it is evaluated on a coarse grid and upsampled; only the
  // strand grain is computed per texel. The coarse grid doubles as the displacement map.
  const LW = 512
  const LH = 256
  const field = new Float32Array(LW * LH * 3)
  const disp = new Uint8Array(LW * LH * 4)
  const hairHeight = HAIR_HEIGHT[opts.style]
  for (let r = 0; r < LH; r++) {
    const theta = (1 - (r + 0.5) / LH) * Math.PI
    for (let c = 0; c < LW; c++) {
      const [x, y, z] = headPoint(((c + 0.5) / LW) * Math.PI * 2 + PHI0, theta)
      const [hair, whiskers, brow] = hairDensity(x, y, z, opts)
      const k = r * LW + c
      field[k * 3] = hair
      field[k * 3 + 1] = whiskers
      field[k * 3 + 2] = brow
      const h = Math.max(hair * hairHeight, whiskers * BEARD_HEIGHT, brow * BROW_HEIGHT)
      disp[k * 4] = disp[k * 4 + 1] = disp[k * 4 + 2] = 255 * h
      disp[k * 4 + 3] = 255
    }
  }

  const col = new Uint8Array(W * H * 4)
  const bump = new Uint8Array(W * H * 4)
  const [cr, cg, cb] = rgb255(opts.color)
  const s = [0, 0, 0]
  for (let r = 0; r < H; r++) {
    const fy = ((r + 0.5) * LH) / H - 0.5
    const y0 = Math.min(LH - 1, Math.max(0, Math.floor(fy)))
    const y1 = Math.min(LH - 1, y0 + 1)
    const ty = clamp01(fy - y0)
    for (let c = 0; c < W; c++) {
      const fx = ((c + 0.5) * LW) / W - 0.5
      const xf = Math.floor(fx)
      const tx = fx - xf
      const x0 = (xf + LW) % LW
      const x1 = (x0 + 1) % LW
      for (let ch = 0; ch < 3; ch++) {
        const p00 = field[(y0 * LW + x0) * 3 + ch]
        const p10 = field[(y0 * LW + x1) * 3 + ch]
        const p01 = field[(y1 * LW + x0) * 3 + ch]
        const p11 = field[(y1 * LW + x1) * 3 + ch]
        s[ch] = (p00 + (p10 - p00) * tx) * (1 - ty) + (p01 + (p11 - p01) * tx) * ty
      }
      const [hair, whiskers, brow] = s
      const density = Math.max(hair, whiskers, brow)
      const g1 = hash(c, r)
      const isBeard = whiskers > hair && whiskers > brow
      // A buzz cut lies flat on the scalp: short streaks and a crisp hairline, so no strands
      // seem to stick out of its edge.
      const isBuzz = opts.style === 'buzz' && hair >= whiskers && hair >= brow
      // Streaks stretched along the strands (down the head) for a combed texture; whiskers
      // and buzzed hair are shorter, so their streaks are too.
      const g2 = isBeard ? hash((c >> 1) + 7919, (r / 3) | 0) : isBuzz ? hash(c + 3571, r) : hash(c >> 1, (r / 6) | 0)
      const grain = 0.55 * g1 + 0.45 * g2
      // A short beard lets some skin show through, less where it grows thickest; a buzz cut,
      // shaved close, lets the scalp show through all over.
      const cover = isBeard ? 0.66 + 0.28 * smooth(0.75, 1, whiskers) : isBuzz ? 0.62 : 1
      const i = (r * W + c) * 4
      // Sparse whiskers at the edges catch the light; the dense middle reads darker.
      const shade = isBeard ? 0.62 + 0.42 * g2 + 0.2 * (1 - whiskers) : 0.72 + 0.5 * g2
      col[i] = Math.min(255, cr * shade)
      col[i + 1] = Math.min(255, cg * shade)
      col[i + 2] = Math.min(255, cb * shade)
      // Thins out strand by strand towards the edges instead of a hard cut.
      col[i + 3] = 255 * cover * (isBuzz ? clamp01((density - grain * 0.35) / 0.25) : clamp01((density - grain * 0.6) / 0.4))
      bump[i] = bump[i + 1] = bump[i + 2] = 255 * grain
      bump[i + 3] = 255
    }
  }

  return {
    map: texture(col, W, H, true),
    displacementMap: texture(disp, LW, LH, false),
    bumpMap: texture(bump, W, H, false),
  }
}

// ---------------------------------------------------------------------------------------
// Tortoiseshell acetate

/** Smooth value noise on an integer lattice that wraps every `period` cells (`periodY` down). */
function valueNoise(x: number, y: number, period: number, periodY = period) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const tx = smooth(0, 1, x - xi)
  const ty = smooth(0, 1, y - yi)
  const at = (i: number, j: number) => hash(((i % period) + period) % period, ((j % periodY) + periodY) % periodY)
  const top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * tx
  const bottom = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * tx
  return top + (bottom - top) * ty
}

/**
 * Mottled havana tortoiseshell: a reddish-brown ground with a few amber streaks, darker
 * umber clouds and near-black flecks, like the front of a classic acetate frame. Tiles seamlessly.
 */
export function makeTortoiseMap(W = 512, H = 512) {
  const data = new Uint8Array(W * H * 4)
  const amber = rgb255('#c8702c')
  const honey = rgb255('#80341a')
  const umber = rgb255('#4a1a0b')
  const dark = rgb255('#1f0805')
  const mix = (a: readonly number[], b: readonly number[], t: number) => a.map((v, i) => v + (b[i] - v) * t)
  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      const u = c / W
      const v = r / H
      // large soft clouds, stretched a little so the patches look poured rather than round
      const big = valueNoise(u * 4, v * 6, 4, 6) * 0.6 + valueNoise(u * 8, v * 12, 8, 12) * 0.3 + valueNoise(u * 16, v * 24, 16, 24) * 0.1
      const fleck = valueNoise(u * 24, v * 24, 24)
      let col = mix(amber, honey, smooth(0.3, 0.42, big))
      col = mix(col, umber, smooth(0.55, 0.68, big))
      col = mix(col, dark, smooth(0.6, 0.68, big) * 0.65 + smooth(0.8, 0.92, fleck) * 0.35 * smooth(0.45, 0.6, big))
      const i = (r * W + c) * 4
      data[i] = col[0]
      data[i + 1] = col[1]
      data[i + 2] = col[2]
      data[i + 3] = 255
    }
  }
  const t = texture(data, W, H, true)
  t.wrapT = RepeatWrapping
  return t
}

// ---------------------------------------------------------------------------------------
// Eyes

/**
 * Cartoon eye for a sphere (front at u = 0.25), as a colour map and a bump map. The whole
 * globe is one brown tone, shaded darker under the upper lid and warmer towards the bottom,
 * with a soft darker rim so it reads cleanly against the skin. No iris or pupil: a dense,
 * fine grain with a few soft blotches gives it a solid, material feel, and the same grain
 * goes into the bump map so it catches the light under the eye's smooth clearcoat.
 */
export function makeEyeMaps(color: string, W = 1024, H = 512) {
  const col = new Uint8Array(W * H * 4)
  const bump = new Uint8Array(W * H * 4)
  const [er, eg, eb] = rgb255(color)
  for (let r = 0; r < H; r++) {
    const theta = (1 - (r + 0.5) / H) * Math.PI
    const y = Math.cos(theta)
    const st = Math.sin(theta)
    for (let c = 0; c < W; c++) {
      const phi = ((c + 0.5) / W) * Math.PI * 2
      const x = -Math.cos(phi) * st
      const z = Math.sin(phi) * st
      const rr = z > 0 ? Math.hypot(x, y) : 1
      // soft blotches, then a dense grain at two sizes (texels are near square around the front)
      const blotch = valueNoise(c / 16, r / 16, W / 16)
      const grain = 0.45 * valueNoise(c / 4, r / 4, W / 4) + 0.35 * valueNoise(c / 2, r / 2, W / 2) + 0.2 * hash(c, r)
      let k = 0.6 + 0.4 * smooth(0.6, -0.7, y)
      k *= 1 - 0.3 * smooth(0.82, 1, rr)
      k *= 1 + 0.1 * (blotch - 0.5) + 0.14 * (grain - 0.5)
      const i = (r * W + c) * 4
      col[i] = Math.min(255, er * k)
      col[i + 1] = Math.min(255, eg * k)
      col[i + 2] = Math.min(255, eb * k)
      col[i + 3] = 255
      const h = 0.5 + 0.35 * (grain - 0.5) + 0.15 * (blotch - 0.5)
      bump[i] = bump[i + 1] = bump[i + 2] = Math.round(clamp01(h) * 255)
      bump[i + 3] = 255
    }
  }
  return { map: texture(col, W, H, true), bump: texture(bump, W, H, false) }
}

// ---------------------------------------------------------------------------------------
// Clothes

export type OutfitOptions = { color: string; shirt: string; blazer: boolean }

/**
 * Cloth for the torso, in a fine twill weave. With a blazer, the jacket opening shows the shirt
 * (a placket and buttons below the open neck), shaded where the lapels lie over it, and the lapels
 * cast a soft shadow on the jacket beside them. The lapels, the open neck and the shirt collar are
 * modelled on top (body.ts); the lapels sample this texture right under them, so they wear the
 * same cloth. Texels are mapped back to points on the torso, so the layout is drawn in body space.
 */
export function makeOutfitMaps({ color, shirt, blazer }: OutfitOptions, W = 1024, H = 1024) {
  const col = new Uint8Array(W * H * 4)
  const bump = new Uint8Array(W * H * 4)
  const jacket = rgb255(color)
  const shirtRgb = rgb255(shirt)
  const p = new Vector3()

  for (let row = 0; row < H; row++) {
    const arc = ((row + 0.5) / H) * TORSO_ARC
    for (let c = 0; c < W; c++) {
      const { x, y, z } = torsoPoint(((c + 0.5) / W) * Math.PI * 2, arc, p)
      const ax = Math.abs(x)
      const i = (row * W + c) * 4
      const g = hash(c, row)
      const twill = ((c + row) & 3) < 2 ? 1 : 0
      const weave = 0.5 * twill + 0.5 * g

      let shade = 0.95 + 0.07 * weave
      let height = 0.5 + 0.06 * weave
      // share of shirt (vs jacket) in this texel, and the shirt's own shading
      let shirtShare = 0
      let shirtShade = 1

      if (blazer && z > 0 && y > LAPEL.bottom) {
        const yl = Math.min(y, LAPEL.top)
        // Both borders are drawn a little under the modelled lapel, so it hides them.
        const inner = lapelInner(yl) + 0.003
        const outer = lapelOuter(yl)
        // the lapels' shading fades out where they slip under the collar
        const below = smooth(LAPEL.top + 0.01, LAPEL.top - 0.03, y)
        // jacket: its cloth catches a little more light under the lapel, which casts a soft shadow beside it
        const lapelLight = 1 + 0.04 * below
        const lapelShadow = 1 - 0.22 * smooth(outer + 0.03, outer, ax) * below
        const t = smooth(outer - 0.003, outer + 0.003, ax)
        shade *= lapelLight + (lapelShadow - lapelLight) * t
        // shirt in the jacket opening, blended in across a texel so its edge stays smooth, and in
        // the lapel's shadow along that edge
        shirtShare = smooth(inner + 0.0015, inner - 0.0015, ax)
        if (shirtShare > 0) {
          shirtShade = (0.97 + 0.03 * g) * (1 - 0.3 * smooth(inner - 0.038, inner - 0.003, ax) * below)
          if (y < OPEN_NECK.bottom + 0.005) {
            if (ax < 0.0035) shirtShade *= 0.9
            for (const by of [-0.74, -0.86]) {
              const d = Math.hypot(x, y - by)
              if (d < 0.013) shirtShade *= d > 0.009 ? 0.8 : 0.92
            }
          }
          height += (0.5 + 0.03 * g - height) * shirtShare
        }
      }

      for (let k = 0; k < 3; k++) {
        const v = jacket[k] * shade
        col[i + k] = Math.min(255, v + (shirtRgb[k] * shirtShade - v) * shirtShare)
      }
      col[i + 3] = 255
      bump[i] = bump[i + 1] = bump[i + 2] = 255 * height
      bump[i + 3] = 255
    }
  }

  return { map: texture(col, W, H, true), bumpMap: texture(bump, W, H, false) }
}
