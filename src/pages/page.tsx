import { About } from '../components/sections/About'
import { ContactSection } from '../components/sections/ContactSection'
import { Hero } from '../components/sections/Hero'
import { LearningSection } from '../components/sections/LearningSection'
import { ProjectsSection } from '../components/sections/ProjectsSection'
import { SkillsSection } from '../components/sections/SkillsSection'
import { profile } from '../content'
import { AvatarCompanion } from '../features/avatar/view/AvatarCompanion'
import { useMeta } from '../hooks/useMeta'

export default function Home() {
  useMeta(undefined, profile.data.headline)
  // One avatar for the whole page: it docks beside each section in turn (see AvatarCompanion).
  return (
    <AvatarCompanion traits={profile.data.avatar}>
      <Hero />
      <About />
      <ProjectsSection />
      <SkillsSection />
      <LearningSection />
      <ContactSection />
    </AvatarCompanion>
  )
}
