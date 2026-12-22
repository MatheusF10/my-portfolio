import { ArrowUpRight, Award } from 'lucide-react'
import { PageShell } from '../../components/layout/PageShell'
import { Reveal } from '../../components/common/Reveal'
import { Button } from '../../components/ui/button'
import { Card, CardTitle } from '../../components/ui/card'
import { courses } from '../../content'
import { useMeta } from '../../hooks/useMeta'

/** Dates are stored as UTC midnight; format in UTC so the month never shifts. */
const formatDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })

export default function Courses() {
  useMeta('Courses', 'Courses and certifications')
  return (
    <PageShell eyebrow="Learning" title="Courses" description="Courses and certifications I’ve completed.">
      <ul className="grid gap-4 sm:gap-6 md:grid-cols-2">
        {courses.map(({ slug, data, Body }, i) => (
          <li key={slug}>
            <Reveal className="h-full" delay={(i % 2) * 100}>
              <Card className="h-full p-8">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-muted/40 text-muted-foreground">
                    <Award className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <CardTitle>{data.title}</CardTitle>
                    <p className="text-xs text-muted-foreground">
                      {data.provider}
                      {data.date && ` · ${formatDate(data.date)}`}
                    </p>
                  </div>
                </div>
                <div className="prose-mdx flex-1 text-sm [&_li]:my-1.5 [&_li]:leading-6 [&_p]:my-3! [&_p]:leading-6! [&_ul]:my-3! [&>:first-child]:mt-0! [&>:last-child]:mb-0!">
                  <Body />
                </div>
                {data.credentialUrl && (
                  <Button variant="outline" size="sm" className="self-start" asChild>
                    <a href={data.credentialUrl} rel="noreferrer" target="_blank">
                      Credential <ArrowUpRight />
                    </a>
                  </Button>
                )}
              </Card>
            </Reveal>
          </li>
        ))}
      </ul>
    </PageShell>
  )
}
