import { ArrowUpRight, Award } from 'lucide-react'
import { PageShell } from '../../components/layout/PageShell'
import { Button } from '../../components/ui/button'
import { Card, CardDescription, CardTitle } from '../../components/ui/card'
import { courses } from '../../content'
import { useMeta } from '../../lib/useMeta'

export default function Courses() {
  useMeta('Courses', 'Courses and certifications')
  return (
    <PageShell eyebrow="Learning" title="Courses" description="Courses and certifications I’ve completed.">
      <ul className="grid gap-4 md:grid-cols-2">
        {courses.map(({ slug, data, Body }) => (
          <li key={slug}>
            <Card className="h-full">
              <Award className="size-5 text-muted-foreground" aria-hidden />
              <div>
                <CardTitle>{data.title}</CardTitle>
                <CardDescription className="mt-1">
                  {data.provider}
                  {data.date && ` · ${data.date.toLocaleDateString()}`}
                </CardDescription>
              </div>
              <div className="prose-mdx flex-1 text-sm [&_p]:my-0">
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
          </li>
        ))}
      </ul>
    </PageShell>
  )
}
