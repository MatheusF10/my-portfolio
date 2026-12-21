import { buildCollection, type MdxModule } from './collection'
import { profileSchema, schemas } from './schemas'

const includeDrafts = import.meta.env.DEV

const glob = {
  skills: import.meta.glob<MdxModule>('/content/skills/*.mdx', { eager: true }),
  projects: import.meta.glob<MdxModule>('/content/projects/*.mdx', { eager: true }),
  courses: import.meta.glob<MdxModule>('/content/courses/*.mdx', { eager: true }),
  articles: import.meta.glob<MdxModule>('/content/articles/*.mdx', { eager: true }),
}
const profileGlob = import.meta.glob<MdxModule>('/content/profile.mdx', { eager: true })

export const skills = buildCollection(glob.skills, schemas.skills, { includeDrafts })
export const projects = buildCollection(glob.projects, schemas.projects, { includeDrafts })
export const courses = buildCollection(glob.courses, schemas.courses, { includeDrafts })
export const articles = buildCollection(glob.articles, schemas.articles, { includeDrafts })

const profileEntries = buildCollection(profileGlob, profileSchema, { includeDrafts })
if (profileEntries.length !== 1) throw new Error('content/profile.mdx is required')
export const profile = profileEntries[0]
