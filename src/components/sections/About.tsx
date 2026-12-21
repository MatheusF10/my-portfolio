import { Mail, MapPin } from 'lucide-react'
import { articles, courses, profile, projects, skills } from '../../content'
import { Container } from '../layout/Container'
import { Reveal } from '../Reveal'
import { SectionHeading } from '../SectionHeading'
import { Card, CardDescription, CardTitle } from '../ui/card'

/** Bento grid: bio, contact info and a few numbers computed from the content. */
export function About() {
  const { location, email } = profile.data
  const Bio = profile.Body
  const stats = [
    { label: 'Projects', value: projects.length },
    { label: 'Skills', value: skills.length },
    { label: 'Courses', value: courses.length },
    { label: 'Articles', value: articles.length },
  ]
  return (
    <Container id="about" className="scroll-mt-24 py-10 sm:py-14 lg:py-20">
      <SectionHeading eyebrow="About" title="A bit about me" />
      <div className="grid gap-4 sm:gap-6 md:grid-cols-3">
        <Reveal className="md:col-span-2 md:row-span-2">
          <Card className="h-full justify-center p-8">
            <div className="prose-mdx text-lg [&_p]:my-3 [&_p]:text-base [&_p]:sm:text-lg">
              <Bio />
            </div>
          </Card>
        </Reveal>
        <Reveal delay={100}>
          <Card className="h-full">
            <CardTitle>Details</CardTitle>
            <ul className="space-y-3 text-sm text-muted-foreground">
              {location && (
                <li className="flex items-center gap-2">
                  <MapPin className="size-4" aria-hidden /> {location}
                </li>
              )}
              {email && (
                <li className="flex items-center gap-2">
                  <Mail className="size-4" aria-hidden />
                  <a className="hover:text-foreground" href={`mailto:${email}`}>
                    {email}
                  </a>
                </li>
              )}
            </ul>
          </Card>
        </Reveal>
        <Reveal delay={200}>
          <Card className="h-full">
            <CardTitle>At a glance</CardTitle>
            <CardDescription>What’s published on this site.</CardDescription>
            <dl className="grid grid-cols-2 gap-4">
              {stats.map((s) => (
                <div key={s.label}>
                  <dd className="text-gradient text-3xl font-semibold tracking-tight">{s.value}</dd>
                  <dt className="text-xs text-muted-foreground">{s.label}</dt>
                </div>
              ))}
            </dl>
          </Card>
        </Reveal>
      </div>
    </Container>
  )
}
