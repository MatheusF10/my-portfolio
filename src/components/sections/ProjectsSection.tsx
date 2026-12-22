import { ArrowUpRight } from 'lucide-react'
import { Link } from '../../lib/router'
import { projects } from '../../content'
import { Container } from '../layout/Container'
import { ProjectCard } from '../cards/ProjectCard'
import { Reveal } from '../common/Reveal'
import { SectionHeading } from '../common/SectionHeading'
import { Button } from '../ui/button'

export function ProjectsSection() {
  const featured = projects.filter((p) => p.data.featured)
  if (featured.length === 0) return null
  return (
    <Container data-avatar-section className="py-10 sm:py-14 lg:py-20">
      <SectionHeading
        avatar="projects"
        eyebrow="Selected work"
        title="Featured projects"
        description="A few things I’ve built recently."
        action={
          <Button variant="outline" size="sm" asChild>
            <Link to="/projects">
              All projects <ArrowUpRight />
            </Link>
          </Button>
        }
      />
      <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
        {featured.map((p, i) => (
          <Reveal key={p.slug} delay={i * 80}>
            <ProjectCard project={p} />
          </Reveal>
        ))}
      </div>
    </Container>
  )
}
