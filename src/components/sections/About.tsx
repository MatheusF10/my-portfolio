import { Clock, Download, Link2, Mail, MapPin, type LucideIcon } from 'lucide-react'
import { articles, courses, profile, projects, skills } from '../../content'
import { Container } from '../layout/Container'
import { Reveal } from '../Reveal'
import { SectionHeading } from '../SectionHeading'
import { Card, CardDescription, CardTitle } from '../ui/card'

/** Bento grid: bio, contact info and a few numbers computed from the content. */
export function About() {
  const { location, email, availability, cvUrl, links } = profile.data
  const details: { icon: LucideIcon; label: string; value: string; href?: string }[] = [
    ...(location ? [{ icon: MapPin, label: 'Location', value: location }] : []),
    ...(availability ? [{ icon: Clock, label: 'Availability', value: availability }] : []),
    ...(email ? [{ icon: Mail, label: 'Email', value: email, href: `mailto:${email}` }] : []),
    ...links.map((l) => ({
      icon: Link2,
      label: l.label,
      value: l.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''),
      href: l.url,
    })),
    ...(cvUrl ? [{ icon: Download, label: 'Résumé', value: 'Download CV', href: cvUrl }] : []),
  ]
  const Bio = profile.Body
  const stats = [
    { label: 'Projects', value: projects.length },
    { label: 'Skills', value: skills.length },
    { label: 'Courses', value: courses.length },
    { label: 'Articles', value: articles.length },
  ]
  return (
    <Container id="about" data-avatar-section className="scroll-mt-24 py-10 sm:py-14 lg:py-20">
      <SectionHeading eyebrow="About" title="A bit about me" avatar="about" />
      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-3">
        <Reveal className="md:col-span-2 md:row-span-2">
          <Card className="h-full min-w-0 justify-center p-5 sm:p-8">
            <div className="prose-mdx text-lg [&_p]:my-3 [&_p]:text-base [&_p]:sm:text-lg">
              <Bio />
            </div>
          </Card>
        </Reveal>
        <Reveal delay={100}>
          <Card className="h-full">
            <CardTitle>Details</CardTitle>
            <ul className="divide-y divide-border">
              {details.map(({ icon: Icon, label, value, href }) => (
                <li key={label} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-muted/40 text-muted-foreground">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">{label}</p>
                    {href ? (
                      <a
                        className="block truncate text-sm font-medium hover:underline"
                        href={href}
                        {...(href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}
                      >
                        {value}
                      </a>
                    ) : (
                      <p className="truncate text-sm font-medium">{value}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </Reveal>
        <Reveal delay={200}>
          <Card className="h-full">
            <CardTitle>At a glance</CardTitle>
            <CardDescription>What’s published on this site.</CardDescription>
            <dl className="grid flex-1 grid-cols-2 gap-3">
              {stats.map((s) => (
                <div key={s.label} className="flex flex-col justify-center rounded-xl border border-border bg-muted/30 px-4 py-3">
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
