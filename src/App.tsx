import { useCallback, useEffect, useState } from 'react'
import { frameUrls } from './animation/frameAssets.ts'
import { startSmoothScroll } from './animation/smoothScroll.ts'
import AboutSection from './components/AboutSection.tsx'
import ContactSection from './components/ContactSection.tsx'
import GithubActivity from './components/GithubActivity.tsx'
import HeaderDissolve from './components/HeaderDissolve.tsx'
import HeroChrome from './components/HeroChrome.tsx'
import { OpeningReveal } from './components/OpeningReveal.tsx'
import ProjectsSection from './components/ProjectsSection.tsx'
import ScrollFrameSequence from './components/ScrollFrameSequence.tsx'
import ScrollIndicator from './components/ScrollIndicator.tsx'
import SiteCursor from './components/SiteCursor.tsx'
import SiteNav from './components/SiteNav.tsx'
// import SkillsSection from './components/SkillsSection.tsx'

function App() {
  const [isHomeImageReady, setIsHomeImageReady] = useState(false)
  const markHomeImageReady = useCallback(() => {
    document.documentElement.classList.remove('is-loading')
    setIsHomeImageReady(true)
  }, [])

  useEffect(() => startSmoothScroll(frameUrls.length), [])

  return (
    <main className="relative">
      <OpeningReveal isReady={isHomeImageReady} />
      <ScrollFrameSequence onFirstFrameReady={markHomeImageReady} />
      <AboutSection />
      <ProjectsSection />
      <GithubActivity />
      {/* <SkillsSection /> */}
      <ContactSection />
      <HeroChrome />
      <HeaderDissolve />
      <SiteNav />
      <ScrollIndicator />
      <SiteCursor />
    </main>
  )
}

export default App
