import { PageShell } from '../../components/layout/PageShell'
import { ProjectCard } from '../../components/cards/ProjectCard'
import { projects } from '../../content'
import { useMeta } from '../../hooks/useMeta'

export default function Projects() {
  useMeta('Projects', 'Selected projects')
  return (
    <PageShell eyebrow="Work" title="Projects" description="Things I’ve designed, built and shipped.">
      <div className="grid gap-4 md:grid-cols-2">
        {projects.map((p) => (
          <ProjectCard key={p.slug} project={p} />
        ))}
      </div>
    </PageShell>
  )
}
