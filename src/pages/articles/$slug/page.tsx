import { ArrowLeft } from 'lucide-react'
import { useParams } from 'react-router-dom'
import NotFound from '../../../components/routing/NotFound'
import { Container } from '../../../components/layout/Container'
import { Badge } from '../../../components/ui/badge'
import { Button } from '../../../components/ui/button'
import { Link } from '../../../lib/router'
import { articles } from '../../../content'
import { useMeta } from '../../../hooks/useMeta'

export default function ArticleDetail() {
  const { slug } = useParams()
  const article = articles.find((a) => a.slug === slug)
  useMeta(article?.data.title, article?.data.summary)
  if (!article) return <NotFound />
  const { title, date, tags } = article.data
  const Body = article.Body
  return (
    <Container className="max-w-3xl pt-32">
      <Button variant="ghost" size="sm" className="mb-8 -ml-3" asChild>
        <Link to="/articles">
          <ArrowLeft /> All articles
        </Link>
      </Button>
      <article>
        <p className="text-sm text-muted-foreground">{date.toLocaleDateString()}</p>
        <h1 className="text-gradient mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
        <ul className="mt-5 flex flex-wrap gap-2">
          {tags.map((t) => (
            <li key={t}>
              <Badge variant="outline">{t}</Badge>
            </li>
          ))}
        </ul>
        <div className="prose-mdx mt-10 border-t border-border pt-2">
          <Body />
        </div>
      </article>
    </Container>
  )
}
