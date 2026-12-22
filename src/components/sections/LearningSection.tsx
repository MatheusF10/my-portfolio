import { ArrowUpRight, Award } from 'lucide-react'
import { Link } from '../../lib/router'
import { articles, courses } from '../../content'
import { Container } from '../layout/Container'
import { Reveal } from '../common/Reveal'
import { SectionHeading } from '../common/SectionHeading'
import { Badge } from '../ui/badge'
import { Card, CardDescription, CardTitle } from '../ui/card'
import { Button } from '../ui/button'

/** Latest courses and articles, side by side. */
export function LearningSection() {
  const latestCourses = courses.slice(0, 3)
  const latestArticles = articles.slice(0, 3)
  if (latestCourses.length === 0 && latestArticles.length === 0) return null
  return (
    <Container data-avatar-section className="py-10 sm:py-14 lg:py-20">
      <SectionHeading eyebrow="Learning & writing" title="Always learning" avatar="learning" />
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        {latestCourses.length > 0 && (
          <Reveal>
            <Card className="h-full">
              <div className="flex items-center justify-between gap-3">
                <CardTitle>Courses & certifications</CardTitle>
                <Button variant="outline" size="sm" asChild>
                  <Link to="/courses">
                    View all <ArrowUpRight />
                  </Link>
                </Button>
              </div>
              <ul className="divide-y divide-border">
                {latestCourses.map(({ slug, data }) => (
                  <li key={slug} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                    <Award className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                    <div>
                      <p className="text-sm font-medium">{data.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {data.provider}
                        {data.date && ` · ${data.date.getFullYear()}`}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </Reveal>
        )}
        {latestArticles.length > 0 && (
          <Reveal delay={100}>
            <Card className="h-full">
              <div className="flex items-center justify-between gap-3">
                <CardTitle>Latest articles</CardTitle>
                <Button variant="outline" size="sm" asChild>
                  <Link to="/articles">
                    View all <ArrowUpRight />
                  </Link>
                </Button>
              </div>
              <ul className="divide-y divide-border">
                {latestArticles.map(({ slug, data }) => (
                  <li key={slug} className="py-3 first:pt-0 last:pb-0">
                    <Link to="/articles/:slug" params={{ slug }} className="group flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium group-hover:underline">{data.title}</p>
                        <CardDescription className="mt-1 text-xs">{data.summary}</CardDescription>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {data.tags.map((t) => (
                            <Badge key={t} variant="outline">
                              {t}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          </Reveal>
        )}
      </div>
    </Container>
  )
}
