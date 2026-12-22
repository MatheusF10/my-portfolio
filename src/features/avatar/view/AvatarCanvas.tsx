import { Environment, Lightformer } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ACESFilmicToneMapping } from 'three'
import type { AvatarTraits } from '../../../content/schemas'
import { Avatar } from '../model/Avatar'
import { FpsGuard } from './FpsGuard'

const REVEAL_FRAMES = 3 // frames drawn (textures uploaded, shadow map filled) before the canvas is revealed

/**
 * Compiles every shader program off the main thread (KHR_parallel_shader_compile) while the render
 * loop is paused, then lets the loop run and reports once a few real frames are on screen. Without
 * this the first frame blocks the page for ~1 s while the driver links ~15 physical materials.
 */
function Warmup({ compiled, onCompiled, onReady }: { compiled: boolean; onCompiled: () => void; onReady: () => void }) {
  const { gl, scene, camera } = useThree()
  const frames = useRef(0)
  ;(window as any).__st = useThree() // DBG
  useEffect(() => {
    let live = true
    gl.compileAsync(scene, camera)
      .catch(() => {}) // only an optimisation: the first frame compiles whatever is left
      .then(() => live && onCompiled())
    return () => {
      live = false
    }
  }, [gl, scene, camera, onCompiled])
  useFrame(() => {
    if (compiled && ++frames.current === REVEAL_FRAMES) onReady()
  })
  return null
}

/**
 * Studio render of the avatar: filmic tone mapping, an image-based light built from local
 * softboxes (no HDR download), and a soft shadow-casting key light for contact shading.
 */
/** Phones and tablets: the section avatar is ~80 px, so a lower pixel ratio and shadow map are invisible there. */
const LIGHT_GPU = matchMedia('(pointer: coarse)').matches
const SHADOW_MAP = LIGHT_GPU ? 1024 : 2048

export default function AvatarCanvas({
  traits,
  active,
  onSlow,
  onReady,
}: {
  traits: AvatarTraits
  active: boolean
  onSlow: () => void
  onReady: () => void
}) {
  const [compiled, setCompiled] = useState(false)
  const onCompiled = useCallback(() => setCompiled(true), [])
  return (
    <Canvas
      frameloop={active && compiled ? 'always' : 'never'}
      camera={{ position: [0, 0, 3.6], fov: 35 }}
      dpr={[1, LIGHT_GPU ? 1.5 : 2]}
      // Measure layout size, not the transformed box: the hero animates this element's
      // scale on entry, and a canvas measured mid-animation would stay too small.
      resize={{ offsetSize: true }}
      shadows="percentage"
      gl={{ antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      className="pointer-events-none"
    >
      <ambientLight intensity={0.15} />
      <directionalLight
        position={[2, 3, 4]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[SHADOW_MAP, SHADOW_MAP]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
        shadow-radius={6}
        shadow-camera-left={-1.5}
        shadow-camera-right={1.5}
        shadow-camera-top={1.5}
        shadow-camera-bottom={-1.5}
        shadow-camera-near={1}
        shadow-camera-far={12}
      />
      <directionalLight position={[-3, 1, -2]} intensity={0.9} color="#a5b4fc" />
      <Environment resolution={512} frames={1}>
        {/* key softbox, upper front-left of camera */}
        <Lightformer form="rect" intensity={2.2} position={[2, 3, 4]} scale={[4, 3, 1]} target={[0, 0, 0]} />
        {/* broad fill from the other side */}
        <Lightformer form="rect" intensity={0.9} position={[-4, 0.5, 3]} scale={[3, 4, 1]} target={[0, 0, 0]} />
        {/* cool rim from behind for a clean silhouette */}
        <Lightformer form="ring" intensity={2.5} color="#a5b4fc" position={[-2.5, 2, -4]} scale={2} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.5} color="#c7d2fe" position={[3, 1, -3]} scale={[2, 4, 1]} target={[0, 0, 0]} />
        {/* warm bounce from below */}
        <Lightformer form="rect" intensity={0.5} color="#ffd9c0" position={[0, -4, 1]} scale={[6, 6, 1]} target={[0, 0, 0]} />
      </Environment>
      <FpsGuard onSlow={onSlow} />
      <Avatar traits={traits} />
      {/* after Avatar: its effects (shadow flags) must run before the shaders are compiled */}
      <Warmup compiled={compiled} onCompiled={onCompiled} onReady={onReady} />
    </Canvas>
  )
}
