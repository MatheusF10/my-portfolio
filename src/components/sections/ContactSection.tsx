import { ArrowUpRight } from 'lucide-react'
import { profile } from '../../content'
import { ContactForm } from '../../features/contact/ContactForm'
import { contactKey } from '../../features/contact/submit'
import { AvatarAnchor } from '../../features/avatar/view/AvatarCompanion'
import { Container } from '../layout/Container'
import { Reveal } from '../common/Reveal'
import { Button } from '../ui/button'
import { Card } from '../ui/card'

export function ContactSection() {
  const { links } = profile.data
  return (
    <Container id="contact" data-avatar-section className="scroll-mt-24 py-10 sm:py-14 lg:py-20">
      <Reveal>
        <Card className="items-center gap-6 overflow-hidden bg-[radial-gradient(70%_100%_at_50%_0%,oklch(0.7_0.12_295/0.12),transparent)] p-10 text-center sm:p-16">
          <AvatarAnchor id="contact" inline={false} />
          <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">Contact</p>
          <h2 className="text-gradient max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
            Let’s build something together
          </h2>
          <p className="max-w-lg text-muted-foreground">
            Have a project, a question or just want to say hi? Send me a message{contactKey ? '' : ' on one of these channels'}.
          </p>
          {contactKey && <ContactForm />}
          <div className="flex flex-wrap justify-center gap-3">
            {links.map((l) => (
              <Button key={l.url} size="lg" variant="outline" asChild>
                <a href={l.url} target="_blank" rel="noreferrer">
                  {l.label} <ArrowUpRight />
                </a>
              </Button>
            ))}
          </div>
        </Card>
      </Reveal>
    </Container>
  )
}
