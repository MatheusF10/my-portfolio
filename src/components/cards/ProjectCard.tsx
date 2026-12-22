import { ArrowUpRight } from 'lucide-react'
import { Link } from '../../lib/router'
import type { Entry } from '../../content/collection'
import type { Project } from '../../content/schemas'
import { Badge } from '../ui/badge'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../ui/card'

export function ProjectCard({ project }: { project: Entry<Project> }) {
  const { title, summary, stack, date } = project.data
  return (
    <Link
      to="/projects/:slug"
      params={{ slug: project.slug }}
      className="group block h-full rounded-3xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <Card className="h-full transition-colors group-hover:border-border-hover group-hover:bg-surface-card-hover">
        <CardHeader>
          <p className="text-xs text-muted-foreground">{date.getFullYear()}</p>
          <CardTitle className="text-xl">{title}</CardTitle>
          <CardDescription>{summary}</CardDescription>
        </CardHeader>
        <CardContent />
        <CardFooter className="justify-between">
          <ul className="flex flex-wrap gap-1.5">
            {stack.map((s) => (
              <li key={s}>
                <Badge variant="outline">{s}</Badge>
              </li>
            ))}
          </ul>
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform group-hover:rotate-45">
            <ArrowUpRight className="size-4" aria-hidden />
          </span>
        </CardFooter>
      </Card>
    </Link>
  )
}
