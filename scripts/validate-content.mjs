// Build-time frontmatter validation. Node strips TS types natively, so the
// same Zod schemas used by the app are reused here.
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parse } from 'yaml'
import { profileSchema, schemas } from '../src/content/schemas.ts'

const root = new URL('../content/', import.meta.url)
const targets = [['profile.mdx', profileSchema]]
for (const [name, schema] of Object.entries(schemas)) {
  for (const f of await readdir(new URL(`${name}/`, root))) {
    if (f.endsWith('.mdx')) targets.push([join(name, f), schema])
  }
}

let failed = 0
for (const [file, schema] of targets) {
  const src = await readFile(new URL(file, root), 'utf8')
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  const result = schema.safeParse(m ? parse(m[1]) : {})
  if (!result.success) {
    failed++
    console.error(`✖ content/${file.replaceAll('\\', '/')}`)
    for (const i of result.error.issues) console.error(`    ${i.path.join('.') || '(root)'}: ${i.message}`)
  }
}
if (failed) {
  console.error(`\n${failed} content file(s) have invalid frontmatter.`)
  process.exit(1)
}
console.log(`✔ ${targets.length} content files valid`)
