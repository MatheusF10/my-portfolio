import { z } from 'zod'

const url = z.url()
const isoDate = z
  .preprocess((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v), z.iso.date('Expected a date like 2026-01-31'))
  .transform((s) => new Date(s))

export const avatarTraitsSchema = z.object({
  skinTone: z.string().default('#e0ac84'),
  hairStyle: z.enum(['short', 'buzz', 'long', 'bun', 'bald']).default('short'),
  hairColor: z.string().default('#2b1b12'),
  eyeColor: z.string().default('#5b3a24'),
  glasses: z.boolean().default(true),
  beard: z.boolean().default(false),
  cap: z.boolean().default(false),
  capColor: z.string().default('#d1d5db'),
  outfitColor: z.string().default('#4f46e5'),
  outfit: z.enum(['tshirt', 'blazer']).default('tshirt'),
  shirtColor: z.string().default('#f5f5f4'),
})
export type AvatarTraits = z.infer<typeof avatarTraitsSchema>

export const profileSchema = z.object({
  name: z.string(),
  headline: z.string(),
  location: z.string().optional(),
  availability: z.string().optional(),
  cvUrl: url.optional(),
  email: z.email().optional(),
  links: z.array(z.object({ label: z.string(), url })).default([]),
  avatar: avatarTraitsSchema.default(avatarTraitsSchema.parse({})),
})
export type Profile = z.infer<typeof profileSchema>

export const skillSchema = z.object({
  name: z.string(),
  category: z.string(),
  level: z.number().int().min(1).max(5),
  years: z.number().min(0).optional(),
})

export const projectSchema = z.object({
  title: z.string(),
  summary: z.string(),
  date: isoDate,
  stack: z.array(z.string()).default([]),
  featured: z.boolean().default(false),
  repo: url.optional(),
  demo: url.optional(),
  cover: z.string().optional(),
  draft: z.boolean().default(false),
})

export const courseSchema = z.object({
  title: z.string(),
  provider: z.string(),
  // Optional: some credentials (e.g. on LinkedIn) carry no issue date. Undated entries sort last.
  date: isoDate.optional(),
  credentialUrl: url.optional(),
  // Higher shows first; ties fall back to date. Unset counts as 0.
  relevance: z.number().default(0),
  draft: z.boolean().default(false),
})

export const articleSchema = z.object({
  title: z.string(),
  summary: z.string(),
  date: isoDate,
  tags: z.array(z.string()).default([]),
  draft: z.boolean().default(false),
})

export const schemas = {
  skills: skillSchema,
  projects: projectSchema,
  courses: courseSchema,
  articles: articleSchema,
} as const

export type Skill = z.infer<typeof skillSchema>
export type Project = z.infer<typeof projectSchema>
export type Course = z.infer<typeof courseSchema>
export type Article = z.infer<typeof articleSchema>
