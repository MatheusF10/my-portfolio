import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import {
  Color,
  DoubleSide,
  MathUtils,
  type Group,
  type IUniform,
  type Mesh,
  type Texture,
} from 'three'
import type { AvatarTraits } from '../../../content/schemas'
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
import { onAvatarEvent, type AvatarEvent } from '../behavior/avatarEvents'
import { createExpressions } from '../behavior/expressions'
import { makeGlassesGeometry } from './glasses'
import { frontZ, makeHeadGeometry, sideX, surfaceFrame } from './head'
import { BEARD_MOUTH_SCALE, makeMouthGeometry, mouthCut } from './mouth'
import { makeEyeMaps, makeHairMaps, makeOutfitMaps, makeTortoiseMap } from './textures'

const PI = Math.PI
/** Meshes tagged with this do not cast shadows (decals, highlights, translucent layers). */
const NO_CAST = { noCast: true }

// Face layout in head space (see head.ts): eye level is y = 0, +z points out of the face.
const EYE = { x: 0.235, y: 0.02, size: [0.078, 0.1, 0.044] as [number, number, number], sink: 0.013 }
const NOSE = { y: -0.098, size: [0.095, 0.078, 0.072] as [number, number, number], sink: 0.026 }
// Ears sit level with the silhouette (seen from the front, anything behind it is hidden by
// perspective) and turn forward so their outer face shows.
const EAR = { y: -0.04, z: 0.03, size: [0.06, 0.16, 0.13] as [number, number, number], yaw: 0.7 }

/**
 * Close-cropped hair, beard, moustache and eyebrows, painted on a shell just outside the
 * skin with procedural strand textures and real displacement (see textures.ts). `mouth` fades
 * the beard round the mouth as it opens (see mouthCut).
 */
function HairShell({ traits, mouth }: { traits: AvatarTraits; mouth: ReturnType<typeof mouthCut>['beard'] }) {
  const geometry = useMemo(() => makeHeadGeometry(0.002, 256), [])
  const maps = useMemo(
    () => makeHairMaps({ color: traits.hairColor, style: traits.hairStyle, beard: traits.beard }),
    [traits.hairColor, traits.hairStyle, traits.beard],
  )
  useEffect(() => () => Object.values(maps).forEach((t) => t.dispose()), [maps])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} userData={NO_CAST} renderOrder={1}>
      <meshPhysicalMaterial
        key={mouth.customProgramCacheKey()}
        {...maps}
        {...mouth}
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

/** Glasses: tortoiseshell acetate front with navy temples (geometry in glasses.ts). */
function Glasses() {
  const parts = useMemo(() => makeGlassesGeometry(EYE.x), [])
  useEffect(
    () => () => [parts.front, ...parts.lenses, ...parts.temples].forEach((g) => g.dispose()),
    [parts],
  )
  const tortoiseMap = useMemo(() => makeTortoiseMap(), [])
  useEffect(() => () => tortoiseMap.dispose(), [tortoiseMap])
  return (
    <group>
      <mesh geometry={parts.front}>
        <meshPhysicalMaterial map={tortoiseMap} color="#ffffff" roughness={0.22} clearcoat={1} clearcoatRoughness={0.05} />
      </mesh>
      {parts.lenses.map((g, i) => (
        <mesh key={i} geometry={g} userData={NO_CAST} renderOrder={2}>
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
      ))}
      {parts.temples.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshPhysicalMaterial color="#22336b" roughness={0.28} clearcoat={1} clearcoatRoughness={0.08} />
        </mesh>
      ))}
    </group>
  )
}

/**
 * Cartoon eye: a glossy brown oval with a fine solid grain and two catch-lights. `lid` receives the group that
 * blinks and glances towards the cursor.
 */
function Eye({ side, maps, lid }: { side: 1 | -1; maps: { map: Texture; bump: Texture }; lid: (g: Group | null) => void }) {
  const x = side * EYE.x
  const f = surfaceFrame(x, EYE.y)
  const [, , rz] = EYE.size
  return (
    <group position={[x, EYE.y, f.z - EYE.sink]} rotation={[f.rx, f.ry, 0]}>
      <group ref={lid}>
        <mesh scale={EYE.size}>
          <sphereGeometry args={[1, 128, 96]} />
          <meshPhysicalMaterial
            map={maps.map}
            bumpMap={maps.bump}
            bumpScale={0.6}
            roughness={0.55}
            envMapIntensity={0.5}
            clearcoat={0.35}
            clearcoatRoughness={0.12}
          />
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
 * Mouth set into the face (see mouth.ts), from closed lips (open = 0) to an open smile (1): the
 * head's skin is cut away behind the lips, showing a cavity that darkens as it goes in, glossy
 * upper teeth tucked under the upper lip and a rounded tongue. The lips and teeth cast soft
 * shadows into the mouth. `open` is the same uniform that drives the skin cut.
 */
function Mouth({ scale, lipColor, open }: { scale: number; lipColor: Color; open: IUniform<number> }) {
  const parts = useMemo(() => makeMouthGeometry(scale), [scale])
  useEffect(() => () => Object.values(parts).forEach((g) => g.dispose()), [parts])
  const lips = useRef<Mesh>(null)
  const inside = useRef<(Mesh | null)[]>([])
  const apply = () => {
    const closed = 1 - open.value
    for (const m of [lips.current, ...inside.current]) if (m?.morphTargetInfluences) m.morphTargetInfluences[0] = closed
    // the inside is tucked behind the skin while sealed: skip it entirely
    for (const m of inside.current) if (m) m.visible = open.value > 0.02
  }
  useLayoutEffect(() => {
    for (const m of [lips.current, ...inside.current]) m?.updateMorphTargets()
    apply()
  })
  useFrame(apply)
  return (
    <group>
      {/* enclosed, so it takes little of the surrounding light */}
      <mesh ref={(m) => void (inside.current[0] = m)} geometry={parts.cavity} userData={NO_CAST}>
        <meshStandardMaterial vertexColors roughness={0.65} envMapIntensity={0.35} />
      </mesh>
      <mesh ref={(m) => void (inside.current[1] = m)} geometry={parts.teeth}>
        <meshPhysicalMaterial
          vertexColors
          color="#fffaf3"
          roughness={0.22}
          clearcoat={0.8}
          clearcoatRoughness={0.12}
          envMapIntensity={1.3}
        />
      </mesh>
      <mesh ref={(m) => void (inside.current[2] = m)} geometry={parts.tongue}>
        <meshPhysicalMaterial vertexColors roughness={0.38} clearcoat={0.45} clearcoatRoughness={0.25} />
      </mesh>
      <mesh ref={lips} geometry={parts.lips}>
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

/**
 * `mouthOpen` (0 closed, 1 open smile) only applies when `animate` is false, for stills and visual
 * checks; animated, the face's expressions drive the mouth.
 */
export function Avatar({
  traits,
  animate = true,
  mouthOpen = 0,
}: {
  traits: AvatarTraits
  animate?: boolean
  mouthOpen?: number
}) {
  const chest = useRef<Group>(null)
  const lids = useRef<(Group | null)[]>([])
  const root = useRef<Group>(null)
  const gl = useThree((s) => s.gl)
  const headGeometry = useMemo(() => makeHeadGeometry(0, 192), [])
  const torsoGeometry = useMemo(() => makeTorsoGeometry(), [])
  const neckGeometry = useMemo(() => makeNeckGeometry(), [])
  const eyeMaps = useMemo(() => makeEyeMaps(traits.eyeColor), [traits.eyeColor])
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
  useLayoutEffect(() => {
    if (!animate) cut.setOpen(mouthOpen)
  }, [animate, mouthOpen, cut])
  useEffect(() => () => headGeometry.dispose(), [headGeometry])
  useEffect(() => () => torsoGeometry.dispose(), [torsoGeometry])
  useEffect(() => () => neckGeometry.dispose(), [neckGeometry])
  useEffect(() => () => Object.values(eyeMaps).forEach((t) => t.dispose()), [eyeMaps])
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

  // Smiles, winks and blinks. Page events are applied on the next frame, and only while frames
  // run: an avatar paused off-screen drops them rather than replaying them all when it returns.
  const face = useMemo(() => createExpressions(), [])
  const pending = useRef<AvatarEvent[]>([])
  const lastFrame = useRef(-Infinity)
  useEffect(() => {
    if (!animate) return
    return onAvatarEvent((e) => {
      if (performance.now() - lastFrame.current < 250) pending.current.push(e)
    })
  }, [animate])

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

    // Expressions (see expressions.ts): page events since the last frame, then the face now.
    lastFrame.current = performance.now()
    for (const e of pending.current) face.trigger(e, t)
    pending.current.length = 0
    const f = face.sample(t)
    cut.setOpen(f.open)

    // The body stays facing the front: only a slow breath, blinks and a tiny idle bob.
    // The eyes have no pupils, so the whole eye glances a little towards the cursor.
    if (chest.current) chest.current.scale.y = 1 + Math.sin(t * 1.6) * 0.02
    lids.current.forEach((lid, i) => {
      if (!lid) return
      lid.scale.y = f.lids[i]
      lid.position.set(gaze.current.x * 0.01, gaze.current.y * 0.008, 0)
    })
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
          <meshPhysicalMaterial key={mouthScale} {...skinProps} {...cut.material} />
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
          <Eye key={s} side={s} maps={eyeMaps} lid={(g) => (lids.current[i] = g)} />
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
        <Mouth scale={mouthScale} lipColor={tones.lips} open={cut.open} />
        <HairShell traits={traits} mouth={cut.beard} />
        <HairExtras style={traits.hairStyle} color={traits.hairColor} />
        {traits.cap && <Cap color={traits.capColor} />}
        {traits.glasses && <Glasses />}
      </group>
    </group>
  )
}
