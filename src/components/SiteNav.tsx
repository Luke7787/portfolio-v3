import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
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

function SiteNav() {
  const reducedMotion = useReducedMotion()
  const scrollingRef = useRef(false)
  const [active, setActive] = useState<SectionId>('home')
  const [isScrolling, setIsScrolling] = useState(false)

  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0
      if (scrollingRef.current) return
      let current: SectionId = 'home'
      for (const section of sections) {
        const node = document.getElementById(section.id)
        if (!node) continue
        if (node.getBoundingClientRect().top <= headerLine) current = section.id
      }
      setActive((previous) => (previous === current ? previous : current))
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

  function goTo(id: SectionId) {
    scrollingRef.current = true
    setIsScrolling(true)
    setActive(id)
    scrollToTarget(sectionTop(id), () => {
      scrollingRef.current = false
      setIsScrolling(false)
      window.dispatchEvent(new Event('scroll'))
    })
  }

  return (
    <>
    <nav className="header-links" aria-label="Profiles">
      <a
        className="header-links__link"
        href="https://www.linkedin.com/in/zhuangluke/"
        target="_blank"
        rel="noreferrer"
      >
        LinkedIn
      </a>
      <a
        className="header-links__link"
        href="https://github.com/Luke7787"
        target="_blank"
        rel="noreferrer"
      >
        GitHub
      </a>
    </nav>
    <nav className="site-nav" aria-label="Sections">
      <ul className={isScrolling ? 'section-nav is-scrolling' : 'section-nav'}>
        {sections.map((section) => {
          const isActive = active === section.id
          return (
            <li key={section.id}>
              <button
                type="button"
                className="section-nav__link"
                aria-current={isActive ? 'true' : undefined}
                onClick={() => goTo(section.id)}
              >
                {isActive && (
                  <motion.span
                    layoutId="nav-pill"
                    className="section-nav__pill"
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 100, damping: 22, mass: 1.2 }
                    }
                    aria-hidden
                  />
                )}
                <span className="section-nav__label">{section.label}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
    </>
  )
}

export default SiteNav
