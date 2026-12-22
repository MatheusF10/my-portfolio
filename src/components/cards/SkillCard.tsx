import type { Entry } from '../../content/collection'
import type { Skill } from '../../content/schemas'

const LEVELS = ['Beginner', 'Basic', 'Proficient', 'Advanced', 'Expert']

function levelLabel({ level, years }: Skill) {
  return `${LEVELS[level - 1]}${years !== undefined ? ` · ${years} yrs` : ''}`
}

/** Five-dot level indicator. */
function LevelDots({ level }: { level: number }) {
  return (
    <span className="flex gap-1" aria-hidden="true">
      {LEVELS.map((_, i) => (
        <span key={i} className={`size-1.5 rounded-full ${i < level ? 'bg-foreground' : 'bg-surface-strong'}`} />
      ))}
    </span>
  )
}

/** One category: title on the left, skills as chips with a level indicator on the right. */
export function SkillGroupRow({ category, items }: { category: string; items: Entry<Skill>[] }) {
  return (
    <div className="grid gap-4 py-7 first:pt-0 last:pb-0 md:grid-cols-[12rem_1fr] md:gap-10">
      <div>
        <h3 className="text-base font-semibold tracking-tight">{category}</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {items.length} {items.length === 1 ? 'skill' : 'skills'}
        </p>
      </div>
      <ul className="flex flex-wrap gap-2.5">
        {items.map(({ slug, data }) => (
          <li
            key={slug}
            title={levelLabel(data)}
            className="flex items-center gap-3 rounded-full border border-border bg-surface-subtle py-2 pr-4 pl-4 text-sm"
          >
            <span className="font-medium">{data.name}</span>
            <LevelDots level={data.level} />
            <span className="sr-only">{levelLabel(data)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** All categories in one divided panel, followed by the legend. */
export function SkillGroupList({ groups }: { groups: [string, Entry<Skill>[]][] }) {
  return (
    <div className="rounded-3xl border border-border bg-card p-6 text-card-foreground sm:p-8 md:px-10 md:py-9">
      <div className="divide-y divide-border">
        {groups.map(([category, items]) => (
          <SkillGroupRow key={category} category={category} items={items} />
        ))}
      </div>
      <div className="mt-7 border-t border-border pt-5">
        <SkillLegend />
      </div>
    </div>
  )
}

/** Legend explaining the dot scale. */
export function SkillLegend() {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
      <span>Level</span>
      <LevelDots level={1} />
      <span>{LEVELS[0]}</span>
      <span aria-hidden="true">→</span>
      <LevelDots level={5} />
      <span>{LEVELS[4]}</span>
      <span className="hidden sm:inline">· hover a skill for years of experience</span>
    </p>
  )
}
