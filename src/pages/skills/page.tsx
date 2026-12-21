import { PageShell } from '../../components/layout/PageShell'
import { SkillGroupList } from '../../components/SkillCard'
import { groupSkills } from '../../lib/groupSkills'
import { useMeta } from '../../lib/useMeta'

export default function Skills() {
  useMeta('Skills', 'Technical skills')
  return (
    <PageShell eyebrow="Expertise" title="Skills" description="Technologies grouped by area, with level and experience.">
      <SkillGroupList groups={groupSkills()} />
    </PageShell>
  )
}
