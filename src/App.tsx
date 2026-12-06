import { useEffect } from 'react'
import { frameUrls } from './animation/frameAssets.ts'
import { startSmoothScroll } from './animation/smoothScroll.ts'
import ScrollFrameSequence from './components/ScrollFrameSequence.tsx'

function App() {
  useEffect(() => startSmoothScroll(frameUrls.length), [])

  return (
    <main>
      <ScrollFrameSequence />
      <section className="next-section" aria-labelledby="next-section-title">
        <h1 id="next-section-title">Next section</h1>
      </section>
    </main>
  )
}

export default App
