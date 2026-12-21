import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import {
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Euler,
  ExtrudeGeometry,
  MathUtils,
  Path,
  Shape,
  ShapeGeometry,
  TubeGeometry,
  Vector3,
  type Group,
  type Mesh,
  type Texture,
} from 'three'
import type { AvatarTraits } from '../../content/schemas'
import {
  makeCollarGeometry,
  makeLapelGeometry,
  makeNeckBand,
  makeNeckGeometry,
  makeOpenNeckGeometry,
  makeTorsoGeometry,
  NECK,
  TORSO,
} from './body'
import { frontZ, makeHeadGeometry, sideX, surfaceFrame } from './head'
import { BEARD_MOUTH_SCALE, makeMouthGeometry, mouthCut } from './mouth'
import { makeEyeMap, makeHairMaps, makeOutfitMaps, makeTortoiseMap } from './textures'

const PI = Math.PI
/** Meshes tagged with this do not cast shadows (decals, highlights, translucent layers). */
const NO_CAST = { noCast: true }

// Face layout in head space (see head.ts): eye level is y = 0, +z points out of the face.
const EYE = { x: 0.235, y: 0.02, size: [0.078, 0.1, 0.044] as [number, number, number], sink: 0.013 }
const NOSE = { y: -0.125, size: [0.095, 0.078, 0.072] as [number, number, number], sink: 0.026 }
// Ears sit level with the silhouette (seen from the front, anything behind it is hidden by
// perspective) and turn forward so their outer face shows.
const EAR = { y: -0.04, z: 0.03, size: [0.06, 0.16, 0.13] as [number, number, number], yaw: 0.7 }

/**
 * Close-cropped hair, beard, moustache and eyebrows, painted on a shell just outside the
 * skin with procedural strand textures and real displacement (see textures.ts).
 */
function HairShell({ traits }: { traits: AvatarTraits }) {
  const geometry = useMemo(() => makeHeadGeometry(0.006, 256), [])
  const maps = useMemo(
    () => makeHairMaps({ color: traits.hairColor, style: traits.hairStyle, beard: traits.beard }),
    [traits.hairColor, traits.hairStyle, traits.beard],
  )
  useEffect(() => () => Object.values(maps).forEach((t) => t.dispose()), [maps])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} userData={NO_CAST} renderOrder={1}>
      <meshPhysicalMaterial
        {...maps}
        transparent
        alphaTest={0.04}
        displacementScale={0.03}
        bumpScale={2.5}
        roughness={0.92}
        sheen={1}
        sheenRoughness={0.45}
        sheenColor="#8a6d5c"
      />
    </mesh>
  )
}

/** Extra volume for long hair and a bun; the shell already paints the hair itself. */
function HairExtras({ style, color }: { style: AvatarTraits['hairStyle']; color: string }) {
  const mat = <meshPhysicalMaterial color={color} roughness={0.8} sheen={1} sheenRoughness={0.4} sheenColor="#8a6d5c" />
  if (style === 'long')
    return (
      <mesh position={[0, -0.3, -0.3]} scale={[1, 1, 0.55]}>
        <capsuleGeometry args={[0.55, 0.6, 24, 64]} />
        {mat}
      </mesh>
    )
  if (style === 'bun')
    return (
      <mesh position={[0, 0.72, -0.05]}>
        <sphereGeometry args={[0.2, 64, 64]} />
        {mat}
      </mesh>
    )
  return null
}

/** Baseball cap worn backwards: crown over the head, brim at the back. */
function Cap({ color }: { color: string }) {
  const mat = <meshPhysicalMaterial color={color} roughness={0.7} sheen={0.6} sheenRoughness={0.6} />
  return (
    <group>
      <mesh position={[0, 0.06, -0.02]} scale={[1.02, 1, 0.97]}>
        <sphereGeometry args={[0.66, 128, 64, 0, PI * 2, 0, PI * 0.36]} />
        {mat}
      </mesh>
      <mesh position={[0, 0.32, -0.7]} rotation={[0.35, 0, 0]}>
        <boxGeometry args={[0.55, 0.035, 0.38, 8, 1, 8]} />
        {mat}
      </mesh>
      <mesh position={[0, 0.72, 0]}>
        <sphereGeometry args={[0.035, 32, 32]} />
        {mat}
      </mesh>
    </group>
  )
}

/** Glasses: lens size, rim width, and how far the lenses sit in front of the eyes. */
const SPECS = { hw: 0.152, hh: 0.108, rTop: 0.045, rBottom: 0.07, rim: 0.022, y: 0.028, out: 0.05 }

/** Rounded rectangle with softer bottom corners (a classic rectangular frame). */
function lensOutline<T extends Path>(path: T, hw: number, hh: number, rTop: number, rBottom: number) {
  path.moveTo(-hw + rBottom, -hh)
  path.lineTo(hw - rBottom, -hh)
  path.absarc(hw - rBottom, -hh + rBottom, rBottom, -PI / 2, 0, false)
  path.lineTo(hw, hh - rTop)
  path.absarc(hw - rTop, hh - rTop, rTop, 0, PI / 2, false)
  path.lineTo(-hw + rTop, hh)
  path.absarc(-hw + rTop, hh - rTop, rTop, PI / 2, PI, false)
  path.lineTo(-hw, -hh + rBottom)
  path.absarc(-hw + rBottom, -hh + rBottom, rBottom, PI, PI * 1.5, false)
  return path
}

/**
 * Glasses modelled as a real pair: bevelled acetate rims angled to wrap the face, clear
 * glass lenses, a bridge arching over the nose and temples that follow the side of the
 * head to rest on top of the ears.
 */
function Glasses() {
  const parts = useMemo(() => {
    const { hw, hh, rTop, rBottom, rim, y, out } = SPECS
    const outer = lensOutline(new Shape(), hw, hh, rTop, rBottom)
    outer.holes.push(lensOutline(new Path(), hw - rim, hh - rim, rTop - rim * 0.6, rBottom - rim * 0.6))
    const frame = new ExtrudeGeometry(outer, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 8,
      curveSegments: 64,
    }).translate(0, 0, -0.007)
    // map the tortoiseshell texture across the rim (shape coordinates -> 0..1)
    const uv = frame.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + hw) / (2 * hw), (uv.getY(i) + hh) / (2 * hh))
    const lens = new ShapeGeometry(lensOutline(new Shape(), hw - rim, hh - rim, rTop - rim * 0.6, rBottom - rim * 0.6), 64)

    // Each lens faces along the face normal in front of its eye.
    const lenses = ([-1, 1] as const).map((s) => {
      const f = surfaceFrame(s * EYE.x, y)
      const rot = new Euler(f.rx, s * Math.abs(f.ry), 0)
      const normal = new Vector3(0, 0, 1).applyEuler(rot)
      const pos = new Vector3(s * EYE.x, y, f.z).addScaledVector(normal, out)
      const toWorld = (x: number, ly: number, z = 0) => new Vector3(x, ly, z).applyEuler(rot).add(pos)
      return { s, pos, rot, toWorld }
    })

    const tube = (pts: Vector3[], radius: number) => new TubeGeometry(new CatmullRomCurve3(pts), 96, radius, 16)
    // bridge between the inner top corners, arching a little over the nose
    const [l, r] = lenses
    const a = l.toWorld(hw - 0.012, 0.03)
    const b = r.toWorld(-(hw - 0.012), 0.03)
    const bridge = tube([a, new Vector3(0, a.y + 0.018, a.z + 0.012), b], 0.013)
    // temples: from the hinge, around the side of the head, over the top of the ear
    const temples = lenses.map(({ s, toWorld }) => {
      const pts = [toWorld(s * (hw - 0.006), 0.045, -0.006)]
      for (const [py, pz, lift] of [
        [0.06, 0.42, 0.016],
        [0.085, 0.3, 0.016],
        [0.11, 0.18, 0.016],
        [0.128, 0.07, 0.018],
        [0.13, -0.02, 0.018],
        [0.085, -0.1, 0.012],
      ])
        pts.push(new Vector3(s * (sideX(py, pz) + lift), py, pz))
      return tube(pts, 0.011)
    })
    return { frame, lens, lenses, bridge, temples }
  }, [])
  useEffect(
    () => () => [parts.frame, parts.lens, parts.bridge, ...parts.temples].forEach((g) => g.dispose()),
    [parts],
  )

  // Tortoiseshell front (rims and bridge) with blue temples, like a Ray-Ban two-tone frame.
  const tortoiseMap = useMemo(() => makeTortoiseMap(), [])
  useEffect(() => () => tortoiseMap.dispose(), [tortoiseMap])
  const acetate = (
    <meshPhysicalMaterial map={tortoiseMap} color="#ffffff" roughness={0.22} clearcoat={1} clearcoatRoughness={0.05} />
  )
  const blueTemple = <meshPhysicalMaterial color="#1c4a9e" roughness={0.3} clearcoat={1} clearcoatRoughness={0.08} />
  return (
    <group>
      {parts.lenses.map(({ s, pos, rot }) => (
        <group key={s} position={pos} rotation={rot}>
          <mesh geometry={parts.frame}>{acetate}</mesh>
          <mesh geometry={parts.lens} userData={NO_CAST} renderOrder={2}>
            <meshPhysicalMaterial
              color="#e6eeff"
              transparent
              opacity={0.14}
              roughness={0.02}
              clearcoat={1}
              clearcoatRoughness={0}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
      <mesh geometry={parts.bridge}>{acetate}</mesh>
      {parts.temples.map((g, i) => (
        <mesh key={i} geometry={g}>
          {blueTemple}
        </mesh>
      ))}
    </group>
  )
}

/**
 * Cartoon eye: a glossy brown oval with two catch-lights. `lid` receives the group that
 * blinks and glances towards the cursor.
 */
function Eye({ side, map, lid }: { side: 1 | -1; map: Texture; lid: (g: Group | null) => void }) {
  const x = side * EYE.x
  const f = surfaceFrame(x, EYE.y)
  const [, , rz] = EYE.size
  return (
    <group position={[x, EYE.y, f.z - EYE.sink]} rotation={[f.rx, f.ry, 0]}>
      <group ref={lid}>
        <mesh scale={EYE.size}>
          <sphereGeometry args={[1, 128, 96]} />
          <meshPhysicalMaterial map={map} roughness={0.2} clearcoat={1} clearcoatRoughness={0.02} />
        </mesh>
        <mesh position={[0.024, 0.034, rz * 0.86]} scale={[1, 1, 0.35]} userData={NO_CAST}>
          <sphereGeometry args={[0.016, 32, 32]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </mesh>
        <mesh position={[-0.022, -0.033, rz * 0.86]} scale={[1, 1, 0.35]} userData={NO_CAST}>
          <sphereGeometry args={[0.007, 24, 24]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.85} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

/**
 * Open smile set into the face (see mouth.ts): the head's skin is cut away behind the lips,
 * showing a cavity that darkens as it goes in, glossy upper teeth tucked under the upper lip
 * and a rounded tongue. The lips and teeth cast soft shadows into the mouth.
 */
function Mouth({ scale, lipColor }: { scale: number; lipColor: Color }) {
  const parts = useMemo(() => makeMouthGeometry(scale), [scale])
  useEffect(() => () => Object.values(parts).forEach((g) => g.dispose()), [parts])
  return (
    <group>
      {/* enclosed, so it takes little of the surrounding light */}
      <mesh geometry={parts.cavity} userData={NO_CAST}>
        <meshStandardMaterial vertexColors roughness={0.65} envMapIntensity={0.35} />
      </mesh>
      <mesh geometry={parts.teeth}>
        <meshPhysicalMaterial
          vertexColors
          color="#fffaf3"
          roughness={0.22}
          clearcoat={0.8}
          clearcoatRoughness={0.12}
          envMapIntensity={1.3}
        />
      </mesh>
      <mesh geometry={parts.tongue}>
        <meshPhysicalMaterial vertexColors roughness={0.38} clearcoat={0.45} clearcoatRoughness={0.25} />
      </mesh>
      <mesh geometry={parts.lips}>
        <meshPhysicalMaterial
          vertexColors
          color={lipColor}
          roughness={0.4}
          clearcoat={0.35}
          clearcoatRoughness={0.3}
          sheen={0.35}
          sheenRoughness={0.7}
          sheenColor="#ff9e80"
        />
      </mesh>
    </group>
  )
}

/** Crew-neck rib of the t-shirt, following the neck line. */
function CrewNeck({ color }: { color: string }) {
  const geometry = useMemo(() => makeNeckBand({ h: 0.04, t: 0.03, dip: 0.05, lift: -0.5 }), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} scale={[1, 1, NECK.squash]}>
      <meshPhysicalMaterial color={color} roughness={0.65} sheen={0.5} sheenRoughness={0.6} side={DoubleSide} />
    </mesh>
  )
}

/**
 * What a blazer adds over the torso (see body.ts): lapels in the jacket's cloth, skin at the open
 * neck of the shirt, and the shirt collar wrapping the neck, its rounded points resting on the lapels.
 */
function BlazerLayers({ fabric, skin, shirtColor }: { fabric: ReactNode; skin: ReactNode; shirtColor: string }) {
  const parts = useMemo(
    () => ({ lapels: makeLapelGeometry(), openNeck: makeOpenNeckGeometry(), collar: makeCollarGeometry() }),
    [],
  )
  useEffect(() => () => Object.values(parts).forEach((g) => g.dispose()), [parts])
  return (
    <>
      <mesh geometry={parts.lapels}>{fabric}</mesh>
      <mesh geometry={parts.openNeck} userData={NO_CAST}>
        {skin}
      </mesh>
      <mesh geometry={parts.collar}>
        <meshPhysicalMaterial color={shirtColor} roughness={0.6} sheen={0.5} sheenRoughness={0.6} />
      </mesh>
    </>
  )
}

export function Avatar({ traits, animate = true }: { traits: AvatarTraits; animate?: boolean }) {
  const chest = useRef<Group>(null)
  const lids = useRef<(Group | null)[]>([])
  const root = useRef<Group>(null)
  const gl = useThree((s) => s.gl)
  const headGeometry = useMemo(() => makeHeadGeometry(0, 192), [])
  const torsoGeometry = useMemo(() => makeTorsoGeometry(), [])
  const neckGeometry = useMemo(() => makeNeckGeometry(), [])
  const eyeMap = useMemo(() => makeEyeMap(traits.eyeColor), [traits.eyeColor])
  const blazer = traits.outfit === 'blazer'
  const outfit = useMemo(
    () => makeOutfitMaps({ color: traits.outfitColor, shirt: traits.shirtColor, blazer }),
    [traits.outfitColor, traits.shirtColor, blazer],
  )
  const tones = useMemo(
    () => ({
      earInner: new Color(traits.skinTone).multiplyScalar(0.82).lerp(new Color('#c0645a'), 0.15),
      lips: new Color(traits.skinTone).lerp(new Color('#c25f69'), 0.4),
      fabricSheen: new Color(traits.outfitColor).lerp(new Color('#ffffff'), 0.55),
    }),
    [traits.skinTone, traits.outfitColor],
  )
  const mouthScale = traits.beard ? BEARD_MOUTH_SCALE : 1
  const cut = useMemo(() => mouthCut(mouthScale), [mouthScale])
  useEffect(() => () => headGeometry.dispose(), [headGeometry])
  useEffect(() => () => torsoGeometry.dispose(), [torsoGeometry])
  useEffect(() => () => neckGeometry.dispose(), [neckGeometry])
  useEffect(() => () => eyeMap.dispose(), [eyeMap])
  useEffect(() => () => Object.values(outfit).forEach((t) => t.dispose()), [outfit])
  // Raw cursor position (viewport px) and the smoothed gaze (-1..1) the eyes read from.
  const cursor = useRef<{ x: number; y: number } | null>(null)
  const gaze = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const onMove = (e: PointerEvent) => (cursor.current = { x: e.clientX, y: e.clientY })
    const onLeave = () => (cursor.current = null)
    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  // Every solid part casts and receives soft shadows; decals and translucent layers only receive.
  useEffect(() => {
    root.current?.traverse((o) => {
      const mesh = o as Mesh
      if (!mesh.isMesh) return
      let noCast = false
      for (let p: typeof o | null = o; p; p = p.parent) if (p.userData.noCast) noCast = true
      mesh.castShadow = !noCast
      mesh.receiveShadow = true
    })
  }, [traits])

  useFrame(({ clock }, delta) => {
    if (!animate) return
    const t = clock.elapsedTime

    // Gaze: direction from the avatar's eyes to the cursor, eased in with distance so
    // the eyes glide smoothly and look straight ahead when the cursor is on the face.
    let tx = 0
    let ty = 0
    if (cursor.current) {
      const r = gl.domElement.getBoundingClientRect()
      const dx = cursor.current.x - (r.left + r.width / 2)
      const dy = cursor.current.y - (r.top + r.height * 0.4)
      const dist = Math.hypot(dx, dy)
      const strength = MathUtils.clamp(dist / (r.width * 0.6), 0, 1)
      if (dist > 0) {
        tx = (dx / dist) * strength
        ty = (-dy / dist) * strength
      }
    }
    gaze.current.x = MathUtils.damp(gaze.current.x, tx, 9, delta)
    gaze.current.y = MathUtils.damp(gaze.current.y, ty, 9, delta)

    // The body stays facing the front: only a slow breath, a blink and a tiny idle bob.
    // The eyes have no pupils, so the whole eye glances a little towards the cursor.
    if (chest.current) chest.current.scale.y = 1 + Math.sin(t * 1.6) * 0.02
    const blink = t % 4 > 3.85 ? 0.1 : 1
    for (const lid of lids.current) {
      if (!lid) continue
      lid.scale.y = blink
      lid.position.set(gaze.current.x * 0.01, gaze.current.y * 0.008, 0)
    }
    // No grow-in: the still this fades in over is already at full size.
    if (root.current) root.current.position.y = -0.15 + Math.sin(t * 0.8) * 0.03
  })

  // Skin: soft satin with a warm sheen that fakes light scattering under the surface.
  const skinProps = {
    color: traits.skinTone,
    roughness: 0.5,
    clearcoat: 0.12,
    clearcoatRoughness: 0.5,
    sheen: 0.35,
    sheenRoughness: 0.7,
    sheenColor: '#ff9e80',
  }
  const skin = <meshPhysicalMaterial {...skinProps} />
  const fabric = (
    <meshPhysicalMaterial
      {...outfit}
      bumpScale={1.5}
      roughness={0.78}
      sheen={0.8}
      sheenRoughness={0.6}
      sheenColor={tones.fabricSheen}
    />
  )
  const blush = surfaceFrame(0.3, -0.1)

  return (
    <group ref={root} position={[0, -0.15, 0]}>
      {/* chest: the torso (jacket or t-shirt cloth, with the shirt drawn in) and the layers on it breathe together */}
      <group ref={chest} position={[0, TORSO.y, 0]}>
        <group position={[0, -TORSO.y, 0]}>
          <mesh geometry={torsoGeometry} position={[0, TORSO.y, 0]} scale={TORSO.scale}>
            {fabric}
          </mesh>
          {blazer && <BlazerLayers fabric={fabric} skin={skin} shirtColor={traits.shirtColor} />}
        </group>
      </group>
      <mesh geometry={neckGeometry} scale={[1, 1, NECK.squash]}>
        {skin}
      </mesh>
      {!blazer && <CrewNeck color={traits.outfitColor} />}

      <group position={[0, 0.2, 0]}>
        {/* the mouth opening is cut out of the head's skin; keyed so a new cut recompiles */}
        <mesh geometry={headGeometry}>
          <meshPhysicalMaterial key={mouthScale} {...skinProps} {...cut} />
        </mesh>
        {/* ears, turned forward a little, with a soft inner bowl */}
        {([-1, 1] as const).map((s) => (
          <group
            key={s}
            position={[s * sideX(EAR.y, EAR.z), EAR.y, EAR.z]}
            rotation={[0, -s * EAR.yaw, -s * 0.1]}
          >
            <mesh scale={EAR.size}>
              <sphereGeometry args={[1, 96, 64]} />
              {skin}
            </mesh>
            <mesh position={[s * 0.032, -0.006, 0.012]} scale={[0.026, 0.095, 0.07]}>
              <sphereGeometry args={[1, 64, 48]} />
              <meshPhysicalMaterial color={tones.earInner} roughness={0.6} sheen={0.3} sheenColor="#ff9e80" />
            </mesh>
          </group>
        ))}
        {([-1, 1] as const).map((s, i) => (
          <Eye key={s} side={s} map={eyeMap} lid={(g) => (lids.current[i] = g)} />
        ))}
        {/* a hint of colour on the cheekbones */}
        {([-1, 1] as const).map((s) => (
          <mesh
            key={s}
            position={[s * 0.3, -0.1, blush.z - 0.004]}
            rotation={[blush.rx, s * blush.ry, 0]}
            scale={[0.085, 0.06, 0.012]}
            userData={NO_CAST}
          >
            <sphereGeometry args={[1, 48, 48]} />
            <meshBasicMaterial color="#e8806f" transparent opacity={traits.beard ? 0.12 : 0.18} depthWrite={false} />
          </mesh>
        ))}
        {/* soft, round nose */}
        <mesh position={[0, NOSE.y, frontZ(0, NOSE.y) - NOSE.sink]} scale={NOSE.size}>
          <sphereGeometry args={[1, 128, 96]} />
          {skin}
        </mesh>
        <Mouth scale={mouthScale} lipColor={tones.lips} />
        <HairShell traits={traits} />
        <HairExtras style={traits.hairStyle} color={traits.hairColor} />
        {traits.cap && <Cap color={traits.capColor} />}
        {traits.glasses && <Glasses />}
      </group>
    </group>
  )
}
