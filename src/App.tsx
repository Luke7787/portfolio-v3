import { useEffect } from 'react'
import { frameUrls } from './animation/frameAssets.ts'
import { startSmoothScroll } from './animation/smoothScroll.ts'
import HeroChrome from './components/HeroChrome.tsx'
import { OpeningReveal } from './components/OpeningReveal.tsx'
import ScrollFrameSequence from './components/ScrollFrameSequence.tsx'

function App() {
  useEffect(() => startSmoothScroll(frameUrls.length), [])

  return (
    <main className="relative">
      <OpeningReveal />
      <ScrollFrameSequence />
      <HeroChrome />
      <section className="next-section" aria-labelledby="next-section-title">
        <h2 id="next-section-title">Next section</h2>
      </section>
    </main>
  )
}

export default App
