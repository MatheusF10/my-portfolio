import { profile } from '../../content'
import { Container } from './Container'
import { Separator } from '../ui/separator'

const year = new Date().getFullYear()

export function Footer() {
  const { name, links } = profile.data
  return (
    <footer className="mt-24">
      <Separator />
      <Container className="flex flex-col items-center justify-between gap-4 py-8 text-sm text-muted-foreground sm:flex-row">
        <p>
          © {year} {name}. All rights reserved.
        </p>
        <ul className="flex gap-5">
          {links.map((l) => (
            <li key={l.url}>
              <a className="transition-colors hover:text-foreground" href={l.url} rel="noreferrer" target="_blank">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </Container>
    </footer>
  )
}
