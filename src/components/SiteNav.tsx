import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { scrollToTarget, setScrollLocked } from '../animation/smoothScroll.ts'
import {
  notifyPageScroll,
  onPageScroll,
  pageScrollTop,
  pageViewportHeight,
} from '../animation/pageScroll.ts'

const sections = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'projects', label: 'Projects' },
  { id: 'activity', label: 'Activity' },
  // { id: 'skills', label: 'Skills' },
  { id: 'contact', label: 'Contact' },
] as const

type SectionId = (typeof sections)[number]['id']

const narrowQuery = '(max-width: 1140px)'
const homeEvent = 'portfolio-home'
const sectionThemeColors: Record<SectionId, string> = {
  home: '#000000',
  about: '#ffffff',
  projects: '#ffffff',
  activity: '#ffffff',
  contact: '#1c2430',
}

function useNarrowViewport() {
  const [narrow, setNarrow] = useState(() => window.matchMedia(narrowQuery).matches)

  useEffect(() => {
    const media = window.matchMedia(narrowQuery)
    const onChange = () => setNarrow(media.matches)
    onChange()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  return narrow
}

function sectionTop(id: SectionId) {
  if (id === 'home') return 0
  const section = document.getElementById(id)
  if (!section) return 0
  const top = section.getBoundingClientRect().top + pageScrollTop()
  const isMobile = window.innerWidth <= 560

  if (isMobile && id === 'about') {
    return top + 64
  }

  if (id === 'projects' && window.innerWidth > 900) {
    const layout = section.querySelector<HTMLElement>('.project-showcase__layout')
    if (!layout) return top

    const layoutRect = layout.getBoundingClientRect()
    const view = pageViewportHeight()
    const desiredTop =
      layoutRect.top + pageScrollTop() - Math.max(48, (view - layoutRect.height) / 2)
    return Math.max(0, desiredTop)
  }
  if (isMobile && id === 'projects') {
    return top + 48
  }
  if (id === 'activity' && (window.innerWidth > 1140 || isMobile)) {
    const card = section.querySelector<HTMLElement>('.github-activity__card')
    if (!card) return top

    const cardRect = card.getBoundingClientRect()
    const view = pageViewportHeight()
    const edgeOffset = isMobile ? 20 : 48
    return cardRect.top + pageScrollTop() - Math.max(edgeOffset, (view - cardRect.height) / 2)
  }
  if (id !== 'contact') return top

  // Contact is a full-screen footer. If it runs taller than the viewport,
  // land on its bottom edge so the whole panel is on screen.
  const height = section.getBoundingClientRect().height
  const view = pageViewportHeight()
  if (height <= view) return top
  return top + height - view
}

function SiteNav() {
  const reducedMotion = useReducedMotion()
  const narrow = useNarrowViewport()
  const menuId = useId()
  const toggleRef = useRef<HTMLButtonElement>(null)
  const scrollingRef = useRef(false)
  const [active, setActive] = useState<SectionId>('home')
  const [isScrolling, setIsScrolling] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const themeColor = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    )
    themeColor?.setAttribute('content', sectionThemeColors[active])
  }, [active])

  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0
      if (scrollingRef.current) return
      const view = pageViewportHeight()
      let current: SectionId = 'home'
      let best = -1
      for (const section of sections) {
        const node = document.getElementById(section.id)
        if (!node) continue
        const rect = node.getBoundingClientRect()
        const visible = Math.min(rect.bottom, view) - Math.max(rect.top, 0)
        if (visible >= best) {
          best = visible
          current = section.id
        }
      }
      setActive((previous) => (previous === current ? previous : current))
    }

    const onScroll = () => {
      if (frame !== 0) return
      frame = window.requestAnimationFrame(update)
    }

    update()
    const stopScroll = onPageScroll(onScroll)
    window.addEventListener('resize', onScroll)

    return () => {
      stopScroll()
      window.removeEventListener('resize', onScroll)
      if (frame !== 0) window.cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    if (!narrow) setMenuOpen(false)
  }, [narrow])

  useEffect(() => {
    if (!menuOpen) return
    document.documentElement.dataset.menuOpen = 'true'
    setScrollLocked(true)
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      toggleRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      delete document.documentElement.dataset.menuOpen
      setScrollLocked(false)
      window.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const goToRef = useRef<(id: SectionId) => void>(() => {})

  function goTo(id: SectionId) {
    setMenuOpen(false)
    setScrollLocked(false)
    scrollingRef.current = true
    setIsScrolling(true)
    setActive(id)
    scrollToTarget(sectionTop(id), () => {
      scrollingRef.current = false
      setIsScrolling(false)
      notifyPageScroll()
    })
  }

  goToRef.current = goTo

  useEffect(() => {
    const onHome = () => goToRef.current('home')
    window.addEventListener(homeEvent, onHome)
    return () => window.removeEventListener(homeEvent, onHome)
  }, [])

  const linkList = (className: string) => (
    <ul className={className}>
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
              <span className="section-nav__index" aria-hidden="true">
                {String(sections.indexOf(section) + 1).padStart(2, '0')}
              </span>
              <span className="section-nav__label">{section.label}</span>
              <span className="section-nav__arrow" aria-hidden="true">
                <svg viewBox="0 0 20 20">
                  <path d="M4 10h11M11 6l4 4-4 4" />
                </svg>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )

  const listClass = isScrolling ? 'section-nav is-scrolling' : 'section-nav'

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
      {narrow ? (
        <button
          ref={toggleRef}
          type="button"
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-controls={menuId}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <svg className="menu-toggle__icon" viewBox="0 0 32 32" aria-hidden="true">
            <path
              className="menu-toggle__line menu-toggle__line--bars"
              d="M27 10 13 10C10.8 10 9 8.2 9 6 9 3.5 10.8 2 13 2 15.2 2 17 3.8 17 6L17 26C17 28.2 18.8 30 21 30 23.2 30 25 28.2 25 26 25 23.8 23.2 22 21 22L7 22"
            />
            <path className="menu-toggle__line" d="M7 16 27 16" />
          </svg>
          <span className="menu-toggle__name">{menuOpen ? 'Close menu' : 'Open menu'}</span>
        </button>
      ) : (
        linkList(listClass)
      )}
    </nav>
    <AnimatePresence>
      {narrow && menuOpen && (
        <motion.div
          id={menuId}
          className="section-menu"
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.35, ease: [0.4, 0, 0.2, 1] }}
        >
          <div className="section-menu__backdrop" onClick={() => setMenuOpen(false)} />
          <div className="section-menu__panel">
            <div className="section-menu__heading">
              <p className="section-menu__eyebrow">Navigate</p>
              <h2 className="section-menu__title">Explore</h2>
            </div>
            {linkList(`${listClass} section-nav--menu`)}
            <div className="section-menu__footer">
              <p>Luke Zhuang</p>
              <div className="section-menu__profiles">
                <a href="https://www.linkedin.com/in/zhuangluke/" target="_blank" rel="noreferrer">
                  LinkedIn
                </a>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
    </>
  )
}

export default SiteNav
