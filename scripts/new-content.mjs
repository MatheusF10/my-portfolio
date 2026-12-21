// Usage: npm run new -- <projects|articles|courses|skills> <slug>
import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'

const today = new Date().toISOString().slice(0, 10)
const templates = {
  projects: `---\ntitle: TITLE\nsummary: One-line summary\ndate: ${today}\nstack: []\nfeatured: false\ndraft: true\n---\n\nWrite about the project.\n`,
  articles: `---\ntitle: TITLE\nsummary: One-line summary\ndate: ${today}\ntags: []\ndraft: true\n---\n\nWrite your article.\n`,
  courses: `---\ntitle: TITLE\nprovider: Provider\ndate: ${today}\ndraft: true\n---\n`,
  skills: `---\nname: TITLE\ncategory: Category\nlevel: 3\n---\n`,
}
const [kind, slug] = process.argv.slice(2)
if (!templates[kind] || !slug || !/^[a-z0-9-]+$/.test(slug)) {
  console.error('Usage: npm run new -- <projects|articles|courses|skills> <kebab-case-slug>')
  process.exit(1)
}
const path = new URL(`../content/${kind}/${slug}.mdx`, import.meta.url)
if (existsSync(path)) {
  console.error(`content/${kind}/${slug}.mdx already exists`)
  process.exit(1)
}
await writeFile(path, templates[kind].replace('TITLE', slug))
console.log(`Created content/${kind}/${slug}.mdx`)
