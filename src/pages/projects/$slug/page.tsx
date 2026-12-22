import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { useParams } from 'react-router-dom'
import NotFound from '../../../components/routing/NotFound'
import { Container } from '../../../components/layout/Container'
import { Badge } from '../../../components/ui/badge'
import { Button } from '../../../components/ui/button'
import { Link } from '../../../lib/router'
import { projects } from '../../../content'
import { useMeta } from '../../../hooks/useMeta'

export default function ProjectDetail() {
  const { slug } = useParams()
  const project = projects.find((p) => p.slug === slug)
  useMeta(project?.data.title, project?.data.summary)
  if (!project) return <NotFound />
  const { title, summary, date, stack, repo, demo } = project.data
  const Body = project.Body
  return (
    <Container className="max-w-3xl pt-32">
      <Button variant="ghost" size="sm" className="mb-8 -ml-3" asChild>
        <Link to="/projects">
          <ArrowLeft /> All projects
        </Link>
      </Button>
      <article>
        <p className="text-sm text-muted-foreground">{date.toLocaleDateString()}</p>
        <h1 className="text-gradient mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{summary}</p>
        <ul className="mt-5 flex flex-wrap gap-2">
          {stack.map((s) => (
            <li key={s}>
              <Badge variant="outline">{s}</Badge>
            </li>
          ))}
        </ul>
        {(repo || demo) && (
          <div className="mt-6 flex gap-3">
            {demo && (
              <Button asChild>
                <a href={demo} rel="noreferrer" target="_blank">
                  Live demo <ArrowUpRight />
                </a>
              </Button>
            )}
            {repo && (
              <Button variant="outline" asChild>
                <a href={repo} rel="noreferrer" target="_blank">
                  Source code <ArrowUpRight />
                </a>
              </Button>
            )}
          </div>
        )}
        <div className="prose-mdx mt-10 border-t border-border pt-2">
          <Body />
        </div>
      </article>
    </Container>
  )
}
