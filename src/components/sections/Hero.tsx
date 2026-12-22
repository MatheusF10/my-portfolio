import { ArrowDown, ArrowUpRight, Download, MapPin } from 'lucide-react'
import { Link } from '../../lib/router'
import { AvatarAnchor } from '../../features/avatar/view/AvatarCompanion'
import { profile } from '../../content'
import { Badge } from '../ui/badge'
import { BrandIcon, hasBrandIcon } from '../ui/brand-icon'
import { Button } from '../ui/button'
import { Container } from '../layout/Container'

/**
 * Left-aligned hero on the same max-w-6xl grid as the other sections. The avatar flies in from the left, settles beside the text and keeps
 * looking at the mouse; this column only reserves its room: the home page's AvatarCompanion docks it here and then takes it
 * along to the other sections (see features/avatar).
 */
export function Hero() {
  const { name, headline, links, availability, location, cvUrl } = profile.data
  return (
    <section data-avatar-section className="relative isolate flex min-h-svh items-center overflow-hidden pt-28 pb-4 sm:pb-6 xl:py-24">
      {/* one soft lavender glow from the top */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,oklch(0.7_0.12_295/0.16),transparent_70%)]" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(var(--dots)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]"
      />

      {/* One column on small screens (avatar under the text); on wide ones the avatar gets
          its own column so a long name or headline never runs under it. */}
      <Container className="relative flex flex-col xl:grid xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-center xl:gap-12 2xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="flex max-w-2xl flex-col items-start text-left xl:max-w-none">
          {availability && (
            <Badge variant="outline" className="animate-fade-up gap-2 bg-surface px-3 py-1 text-sm text-foreground">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
              </span>
              {availability}
            </Badge>
          )}
          <p className="mt-6 animate-fade-up text-lg xl:mt-8 xl:first:mt-0 text-muted-foreground [animation-delay:80ms]">Hi, I’m</p>
          <h1 className="text-gradient mt-1 animate-fade-up pb-2 text-6xl font-semibold tracking-tighter [animation-delay:140ms] sm:text-7xl xl:text-[5.5rem] xl:leading-[1.05]">
            {name}
          </h1>
          <h2 className="mt-4 animate-fade-up text-xl font-medium text-foreground/90 [animation-delay:220ms] sm:text-2xl">
            {headline}
          </h2>
          {location && (
            <p className="mt-3 flex animate-fade-up items-center gap-1.5 text-sm text-muted-foreground [animation-delay:280ms]">
              <MapPin className="size-4" aria-hidden /> {location}
            </p>
          )}

          <div className="mt-10 flex animate-fade-up flex-wrap items-center gap-3 [animation-delay:340ms]">
            <Button size="lg" asChild>
              <Link to="/projects">
                View projects <ArrowUpRight />
              </Link>
            </Button>
            {cvUrl ? (
              <Button size="lg" variant="outline" asChild>
                <a href={cvUrl} target="_blank" rel="noreferrer">
                  <Download /> Download CV
                </a>
              </Button>
            ) : (
              <Button size="lg" variant="outline" asChild>
                <a href="#contact">Get in touch</a>
              </Button>
            )}
            {/* Profile links sit in the CTA row: round logo buttons when we have the brand icon, ghost text otherwise. */}
            {links.map((l) =>
              hasBrandIcon(l.label) ? (
                <Button key={l.url} size="icon" variant="outline" className="size-12" asChild>
                  <a href={l.url} target="_blank" rel="noreferrer" aria-label={l.label} title={l.label}>
                    <BrandIcon name={l.label} className="size-5" />
                  </a>
                </Button>
              ) : (
                <Button key={l.url} size="lg" variant="ghost" asChild>
                  <a href={l.url} target="_blank" rel="noreferrer">
                    {l.label} <ArrowUpRight />
                  </a>
                </Button>
              ),
            )}
          </div>
        </div>

        {/* Avatar: above the text on small screens (visible without scrolling, fading into the name),
            beside it on wide ones. */}
        <div className="pointer-events-none order-first mx-auto -mt-6 mb-2 w-64 sm:w-72 xl:order-none xl:mt-0 xl:mb-0 xl:w-full">
          <AvatarAnchor id="hero" variant="hero" />
        </div>
      </Container>

      <a
        href="#about"
        onClick={(e) => {
          const about = document.getElementById('about')
          if (!about) return
          e.preventDefault()
          // Centre the whole About block in the viewport (falls back to top-aligned if taller than the screen).
          about.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }}
        aria-label="Scroll to content"
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 animate-bounce text-muted-foreground transition-colors hover:text-foreground sm:block"
      >
        <ArrowDown className="size-5" />
      </a>
    </section>
  )
}
