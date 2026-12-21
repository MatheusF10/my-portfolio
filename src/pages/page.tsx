import { About } from '../components/sections/About'
import { ContactSection } from '../components/sections/ContactSection'
import { Hero } from '../components/sections/Hero'
import { LearningSection } from '../components/sections/LearningSection'
import { ProjectsSection } from '../components/sections/ProjectsSection'
import { SkillsSection } from '../components/sections/SkillsSection'
import { profile } from '../content'
import { useMeta } from '../lib/useMeta'

export default function Home() {
  useMeta(undefined, profile.data.headline)
  return (
    <>
      <Hero />
      <About />
      <ProjectsSection />
      <SkillsSection />
      <LearningSection />
      <ContactSection />
    </>
  )
}
