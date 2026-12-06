import { useEffect, useState, type PointerEvent } from 'react'
import { scrollToTarget } from '../animation/smoothScroll.ts'

const sections = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
  { id: 'contact', label: 'Contact' },
] as const

type SectionId = (typeof sections)[number]['id']

const headerLine = 80

function sectionTop(id: SectionId) {
  if (id === 'home') return 0
  const section = document.getElementById(id)
  if (!section) return 0
  return section.getBoundingClientRect().top + window.scrollY
}

function trackLight(event: PointerEvent<HTMLButtonElement>) {
  if (event.pointerType !== 'mouse') return
  const box = event.currentTarget.getBoundingClientRect()
  if (box.width < 1 || box.height < 1) return
  const x = ((event.clientX - box.left) / box.width) * 100
  const y = ((event.clientY - box.top) / box.height) * 100
  event.currentTarget.style.setProperty('--lx', `${x}%`)
  event.currentTarget.style.setProperty('--ly', `${y}%`)
}

function SiteNav() {
  const [active, setActive] = useState<SectionId>('home')
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0
      let current: SectionId = 'home'
      for (const section of sections) {
        const node = document.getElementById(section.id)
        if (!node) continue
        if (node.getBoundingClientRect().top <= headerLine) current = section.id
      }
      const about = document.getElementById('about')
      const nextRevealed = about !== null && about.getBoundingClientRect().top <= headerLine
      setActive((previous) => (previous === current ? previous : current))
      setRevealed((previous) => (previous === nextRevealed ? previous : nextRevealed))
    }

    const onScroll = () => {
      if (frame !== 0) return
      frame = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame !== 0) window.cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <nav className="site-nav" aria-label="Sections" data-hidden={revealed ? undefined : 'true'}>
      <div className="glass-nav" inert={revealed ? undefined : true}>
        {sections.map((section) => (
          <button
            key={section.id}
            type="button"
            className="glass-button"
            aria-current={active === section.id ? 'true' : undefined}
            onPointerEnter={trackLight}
            onPointerMove={trackLight}
            onClick={() => scrollToTarget(sectionTop(section.id))}
          >
            <span className="glass-button__body" aria-hidden="true">
              <span className="glass-button__surface">
                <span className="glass-button__tint" />
                <span className="glass-button__shoulder" />
                <span className="glass-button__reflection" />
                <span className="glass-button__pointer" />
                <span className="glass-button__caustic" />
              </span>
              <span className="glass-button__rim" />
              <span className="glass-button__bottom" />
            </span>
            <span className="glass-button__label">{section.label}</span>
          </button>
        ))}
      </div>
    </nav>
  )
}

export default SiteNav
