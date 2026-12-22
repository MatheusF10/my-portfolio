import { useSearchParams } from 'react-router-dom'
import { PageShell } from '../../components/layout/PageShell'
import { Segmented } from '../../components/ui/segmented'
import { Badge } from '../../components/ui/badge'
import { Card, CardDescription, CardTitle } from '../../components/ui/card'
import { Link } from '../../lib/router'
import { articles } from '../../content'
import { useMeta } from '../../hooks/useMeta'

const ALL = '__all__'

export default function Articles() {
  useMeta('Articles', 'Articles and notes')
  const [params, setParams] = useSearchParams()
  const tag = params.get('tag')
  const tags = [...new Set(articles.flatMap((a) => a.data.tags))].sort()
  const list = tag ? articles.filter((a) => a.data.tags.includes(tag)) : articles
  return (
    <PageShell eyebrow="Writing" title="Articles" description="Notes on what I learn and build.">
      <Segmented
        label="Filter by tag"
        className="mb-8"
        value={tag ?? ALL}
        options={[{ value: ALL, label: 'All' }, ...tags.map((t) => ({ value: t, label: t }))]}
        onChange={(v) => setParams(v === ALL ? {} : { tag: v })}
      />
      <ul className="grid gap-4 md:grid-cols-2">
        {list.map(({ slug, data }) => (
          <li key={slug}>
            <Link to="/articles/:slug" params={{ slug }} className="group block h-full rounded-3xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
              <Card className="h-full transition-colors group-hover:border-border-hover group-hover:bg-surface-card-hover">
                <p className="text-xs text-muted-foreground">{data.date.toLocaleDateString()}</p>
                <CardTitle className="text-xl">{data.title}</CardTitle>
                <CardDescription className="flex-1">{data.summary}</CardDescription>
                <div className="flex flex-wrap gap-1.5">
                  {data.tags.map((t) => (
                    <Badge key={t} variant="outline">
                      {t}
                    </Badge>
                  ))}
                </div>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </PageShell>
  )
}
