import { skills } from '../content'

/** Skills grouped by category, in content order. */
export function groupSkills() {
  return Object.entries(Object.groupBy(skills, (s) => s.data.category)) as [string, typeof skills][]
}
