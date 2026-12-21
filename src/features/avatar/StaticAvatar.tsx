/**
 * Fallback shown while the 3D chunk loads and on devices that can't afford WebGL (see capability.ts).
 * It is a still of the 3D avatar rendered with the traits in content/profile.mdx; re-capture
 * public/avatar.png whenever those traits or the 3D model change.
 */
export function StaticAvatar() {
  return (
    <img
      src={`${import.meta.env.BASE_URL}avatar.png`}
      width={640}
      height={640}
      alt="Avatar illustration"
      decoding="async"
      draggable={false}
      className="h-full w-full object-contain"
    />
  )
}
