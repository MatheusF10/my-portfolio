import { ArrowUpRight } from 'lucide-react'
import { Link } from '../../lib/router'
import { groupSkills } from '../../lib/groupSkills'
import { Container } from '../layout/Container'
import { Reveal } from '../common/Reveal'
import { SectionHeading } from '../common/SectionHeading'
import { SkillGroupList } from '../cards/SkillCard'
import { Button } from '../ui/button'


export function SkillsSection() {
  const groups = groupSkills()
  if (groups.length === 0) return null
  return (
    <Container data-avatar-section className="py-10 sm:py-14 lg:py-20">
      <SectionHeading
        avatar="skills"
        eyebrow="Expertise"
        title="Tools I work with"
        description="Grouped by area, with my level and years of experience."
        action={
          <Button variant="outline" size="sm" asChild>
            <Link to="/skills">
              All skills <ArrowUpRight />
            </Link>
          </Button>
        }
      />
      <Reveal>
        <SkillGroupList groups={groups} />
      </Reveal>
    </Container>
  )
}
