import ScrollFrameSequence from './components/ScrollFrameSequence.tsx'
import ScrollVideoSequence from './components/ScrollVideoSequence.tsx'

function App() {
  const animation = new URLSearchParams(window.location.search).get('animation')
  const Animation =
    animation === 'video' ? ScrollVideoSequence : ScrollFrameSequence

  return (
    <main>
      <Animation />
      <section className="next-section" aria-labelledby="next-section-title">
        <h1 id="next-section-title">Next section</h1>
      </section>
    </main>
  )
}

export default App
