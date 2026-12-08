import { useEffect } from 'react'
import { frameUrls } from './animation/frameAssets.ts'
import { startSmoothScroll } from './animation/smoothScroll.ts'
import AboutSection from './components/AboutSection.tsx'
import HeaderDissolve from './components/HeaderDissolve.tsx'
import HeroChrome from './components/HeroChrome.tsx'
import { OpeningReveal } from './components/OpeningReveal.tsx'
import ProjectsSection from './components/ProjectsSection.tsx'
import ScrollFrameSequence from './components/ScrollFrameSequence.tsx'
import SiteCursor from './components/SiteCursor.tsx'
import SiteNav from './components/SiteNav.tsx'
import SkillsSection from './components/SkillsSection.tsx'

const pages = [
  { id: 'contact', title: 'Contact' },
]

function App() {
  useEffect(() => startSmoothScroll(frameUrls.length), [])

  return (
    <main className="relative">
      <OpeningReveal />
      <ScrollFrameSequence />
      <AboutSection />
      <ProjectsSection />
      <SkillsSection />
      <HeroChrome />
      <HeaderDissolve />
      <SiteNav />
      <SiteCursor />
      {pages.map((page) => (
        <section key={page.id} id={page.id} className="page-section" aria-labelledby={`${page.id}-title`}>
          <h2 id={`${page.id}-title`}>{page.title}</h2>
        </section>
      ))}
    </main>
  )
}

export default App
