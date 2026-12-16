import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const projects = [
  {
    category: 'Product / Scheduling',
    title: 'Showroom Booking',
    description:
      'Book a private showroom visit, choose open times, and manage every appointment from the admin dashboard.',
    image: '/projects/showroom-booking.webp',
    position: 'center top',
    liveUrl: 'https://showroom-appointment-scheduler.onrender.com/',
    githubUrl: 'https://github.com/Luke7787/showroom-appointment-scheduler',
  },
  {
    category: 'Product / Inventory',
    title: 'Inventory Platform',
    description:
      'View, add, and edit inventory items through a responsive app built with React, Node.js, and MongoDB.',
    image: '/projects/inventory-platform.webp',
    liveUrl: 'https://delightful-wave-0026bfa0f.7.azurestaticapps.net',
    githubUrl: 'https://github.com/Luke7787/ImmaculateInventors',
  },
  {
    category: 'Product / Messaging',
    title: 'Real-Time Chat',
    description:
      'Live messaging with accounts, online status, image sharing, and conversation history that persists across sessions.',
    image: '/projects/real-time-chat.webp',
    liveUrl: 'https://chat-app-7v3r.onrender.com/login',
    githubUrl: 'https://github.com/Luke7787/chat-app',
  },
  {
    category: 'Systems / Network',
    title: 'Server & Client',
    description:
      'A concurrent web server in C that implements a subset of HTTP and handles multiple clients at once.',
    image: '/projects/server-client.webp',
    githubUrl: 'https://github.com/Luke7787/Server-and-Client',
  },
  {
    category: 'Web / Event',
    title: 'Wedding Site',
    description:
      'A wedding site where guests can follow the story and RSVP with their email, with responses saved to the database.',
    image: '/projects/wedding-site.webp',
    position: 'center top',
    liveUrl: 'https://luke-and-gizelle-wedding.onrender.com/',
    githubUrl: 'https://github.com/Luke7787/wedding-website',
  },
  {
    category: 'Game / Interface',
    title: 'Blackjack',
    description:
      'A JavaScript blackjack game with traditional rules, split and double-down options, accurate payouts, and a responsive interface.',
    image: '/projects/blackjack.webp',
    liveUrl: 'https://luke7787.github.io/Blackjack/',
    githubUrl: 'https://github.com/Luke7787/Blackjack',
  },
  {
    category: 'In Development',
    title: 'Coming Soon',
    description: 'A new project is in progress. Check back soon.',
  },
] as const

const slideEase = [0.16, 1, 0.3, 1] as const

const photoVariants = {
  enter: (direction: number) => ({ x: direction > 0 ? '100%' : '-100%' }),
  center: { x: '0%' },
  exit: (direction: number) => ({ x: direction > 0 ? '-100%' : '100%' }),
}

function pad(value: number) {
  return String(value).padStart(2, '0')
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

function smooth(value: number) {
  return value * value * (3 - 2 * value)
}

function sectionPresence(rect: DOMRect, view: number) {
  const entered = 1 - clamp(rect.top / (view * 0.72), 0, 1)
  const remaining = clamp(rect.bottom / (view * 0.62), 0, 1)
  return Math.min(entered, remaining)
}

function MacBookFrame() {
  return (
    <svg className="macbook__frame" viewBox="0 0 1000 650" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="macbook-edge" x1="64" y1="6" x2="936" y2="586" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.6" />
          <stop offset="0.13" stopColor="#FFFFFF" stopOpacity="0.13" />
          <stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0.04" />
          <stop offset="0.8" stopColor="#000000" stopOpacity="0.3" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id="macbook-bezel" x1="500" y1="11" x2="500" y2="581" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.045" />
          <stop offset="0.15" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="0.94" stopColor="#000000" stopOpacity="0" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.035" />
        </linearGradient>
        <linearGradient id="macbook-base" x1="500" y1="582" x2="500" y2="630" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.13" />
          <stop offset="0.33" stopColor="#FFFFFF" stopOpacity="0.025" />
          <stop offset="0.38" stopColor="#FFFFFF" stopOpacity="0.21" />
          <stop offset="0.48" stopColor="#FFFFFF" stopOpacity="0.075" />
          <stop offset="0.68" stopColor="#000000" stopOpacity="0.15" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.66" />
        </linearGradient>
        <linearGradient id="macbook-front" x1="6" y1="607" x2="994" y2="607" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#000000" stopOpacity="0.65" />
          <stop offset="0.045" stopColor="#FFFFFF" stopOpacity="0.24" />
          <stop offset="0.14" stopColor="#FFFFFF" stopOpacity="0.02" />
          <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.1" />
          <stop offset="0.86" stopColor="#FFFFFF" stopOpacity="0.02" />
          <stop offset="0.955" stopColor="#FFFFFF" stopOpacity="0.24" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id="macbook-scoop" x1="500" y1="600" x2="500" y2="612" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#000000" stopOpacity="0.72" />
          <stop offset="0.5" stopColor="#000000" stopOpacity="0.32" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.08" />
        </linearGradient>
        <linearGradient id="macbook-glass" x1="100" y1="24" x2="780" y2="567" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.72" />
          <stop offset="0.42" stopColor="#FFFFFF" stopOpacity="0.1" />
          <stop offset="0.63" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="macbook-lens">
          <stop offset="0" stopColor="#234555" />
          <stop offset="0.48" stopColor="#10212C" />
          <stop offset="0.8" stopColor="#05080D" />
          <stop offset="1" stopColor="#1B1E24" />
        </radialGradient>
      </defs>
      <path d="M87 6H913Q936 6 936 29V574Q936 586 924 586H76Q64 586 64 574V29Q64 6 87 6Z M92 24H908Q918 24 918 34V557Q918 567 908 567H92Q82 567 82 557V34Q82 24 92 24Z" fill="rgb(41, 42, 45)" fillRule="evenodd" />
      <path d="M87 6H913Q936 6 936 29V574Q936 586 924 586H76Q64 586 64 574V29Q64 6 87 6Z M92 24H908Q918 24 918 34V557Q918 567 908 567H92Q82 567 82 557V34Q82 24 92 24Z" fill="url(#macbook-edge)" fillRule="evenodd" />
      <path d="M88 11H912Q931 11 931 30V575Q931 581 925 581H75Q69 581 69 575V30Q69 11 88 11Z M92 24H908Q918 24 918 34V557Q918 567 908 567H92Q82 567 82 557V34Q82 24 92 24Z" fill="rgb(8, 9, 11)" fillRule="evenodd" />
      <path d="M88 11H912Q931 11 931 30V575Q931 581 925 581H75Q69 581 69 575V30Q69 11 88 11Z M92 24H908Q918 24 918 34V557Q918 567 908 567H92Q82 567 82 557V34Q82 24 92 24Z" fill="url(#macbook-bezel)" fillRule="evenodd" />
      <path d="M65 572V29Q65 7 87 7H913Q935 7 935 29V572" fill="none" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="0.8" />
      <path d="M70 571V30Q70 12 88 12H912Q930 12 930 30V571" fill="none" stroke="#000000" strokeOpacity="0.8" strokeWidth="1.2" />
      <rect x="81.6" y="23.6" width="836.8" height="543.8" rx="10.4" fill="none" stroke="#000000" strokeOpacity="0.9" strokeWidth="0.8" />
      <rect x="82" y="24" width="836" height="543" rx="10" fill="url(#macbook-glass)" opacity="0.06" />
      <path d="M448 23H552V35Q552 44 543 44H457Q448 44 448 35Z" fill="rgb(8, 9, 11)" />
      <circle cx="500" cy="31.5" r="3.6" fill="#030405" />
      <circle cx="500" cy="31.5" r="2.5" fill="url(#macbook-lens)" />
      <circle cx="499.4" cy="30.8" r="0.55" fill="#91ACBA" opacity="0.4" />
      <path d="M64 582H936L990 596Q994 597 994 602V608Q975 628 943 630H57Q25 628 6 608V602Q6 597 10 596Z" fill="rgb(41, 42, 45)" />
      <path d="M64 582H936L990 596Q994 597 994 602V608Q975 628 943 630H57Q25 628 6 608V602Q6 597 10 596Z" fill="url(#macbook-base)" />
      <path d="M75 582H925L941 587H59Z" fill="#000000" opacity="0.4" />
      <path d="M72 584H928" stroke="#FFFFFF" strokeOpacity="0.075" strokeWidth="0.7" />
      <path d="M6 602H994V608Q975 628 943 630H57Q25 628 6 608Z" fill="url(#macbook-front)" />
      <path d="M11 600H428M572 600H989" fill="none" stroke="#FFFFFF" strokeOpacity="0.23" strokeWidth="0.9" />
      <path d="M428 600H572L567 606Q565 612 556 612H444Q435 612 433 606Z" fill="url(#macbook-scoop)" />
      <path d="M434 607Q436 612 444 612H556Q564 612 566 607" fill="none" stroke="#FFFFFF" strokeOpacity="0.17" strokeWidth="0.7" />
      <path d="M34 621Q47 627 60 628H940Q953 627 966 621" fill="none" stroke="#000000" strokeOpacity="0.55" strokeWidth="1.2" />
    </svg>
  )
}

function ArrowIcon({ flip = false }: { flip?: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={flip ? { transform: 'rotate(180deg)' } : undefined}>
      <path d="M4 12H20M14 6L20 12L14 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ExternalLinkIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M9 3H13V7M13 3L7 9" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M11 9V12.25C11 12.6642 10.6642 13 10.25 13H3.75C3.33579 13 3 12.6642 3 12.25V5.75C3 5.33579 3.33579 5 3.75 5H7" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  )
}

function ProjectsSection() {
  const reducedMotion = useReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)
  const macbookRef = useRef<HTMLDivElement>(null)
  const railRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const project = projects[index]
  const projectScreenLink =
    'liveUrl' in project
      ? { href: project.liveUrl, label: 'Open live site' }
      : 'githubUrl' in project
        ? { href: project.githubUrl, label: 'View on GitHub' }
        : undefined
  const count = projects.length
  const motionDuration = reducedMotion ? 0 : 0.85

  function show(next: number, travel: number) {
    const normalized = (next + count) % count
    if (normalized === index) return
    setDirection(travel)
    setIndex(normalized)
  }

  function step(travel: number) {
    show(index + travel, travel)
  }

  function choose(next: number) {
    if (next === index) return
    const forward = (next - index + count) % count
    const backward = (index - next + count) % count
    show(next, forward <= backward ? 1 : -1)
  }

  useEffect(() => {
    const section = sectionRef.current
    const macbook = macbookRef.current
    if (!section || !macbook) return

    const pieces: { node: HTMLElement; offset: number; rise: number; scale: number }[] = [
      { node: macbook, offset: 0, rise: 28, scale: 0.9 },
    ]
    const detailPieces: Array<[string, number, number]> = [
      ['.project-copy__category', 0.08, 16],
      ['.project-copy__title', 0.15, 18],
      ['.project-copy__description', 0.22, 16],
      ['.project-count', 0.36, 12],
      ['.project-progress', 0.42, 10],
    ]
    detailPieces.forEach(([selector, offset, rise]) => {
      const node = section.querySelector<HTMLElement>(selector)
      if (node) pieces.push({ node, offset, rise, scale: 1 })
    })
    section.querySelectorAll<HTMLElement>('.project-arrow').forEach((node, itemIndex) => {
      pieces.push({ node, offset: 0.28 + itemIndex * 0.04, rise: 12, scale: 1 })
    })
    section.querySelectorAll<HTMLElement>('.project-thumb').forEach((node, itemIndex) => {
      pieces.push({ node, offset: 0.52 + itemIndex * 0.045, rise: 12, scale: 1 })
    })

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frameRequest = 0

    const apply = () => {
      frameRequest = 0
      if (motionQuery.matches) {
        pieces.forEach((piece) => {
          piece.node.style.opacity = ''
          piece.node.style.transform = ''
        })
        return
      }

      const presence = sectionPresence(section.getBoundingClientRect(), window.innerHeight)
      pieces.forEach((piece) => {
        const amount = smooth(clamp((presence - piece.offset) / (1 - piece.offset), 0, 1))
        if (amount > 0.999) {
          piece.node.style.opacity = ''
          piece.node.style.transform = ''
          return
        }

        const rise = (piece.rise * (1 - amount)).toFixed(2)
        const scale = piece.scale + (1 - piece.scale) * amount
        piece.node.style.opacity = amount.toFixed(3)
        piece.node.style.transform =
          piece.scale === 1 ? `translate3d(0, ${rise}px, 0)` : `translate3d(0, ${rise}px, 0) scale(${scale.toFixed(4)})`
      })
    }

    const onScroll = () => {
      if (frameRequest !== 0) return
      frameRequest = window.requestAnimationFrame(apply)
    }

    const trigger = ScrollTrigger.create({
      trigger: section,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: onScroll,
    })

    apply()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    motionQuery.addEventListener('change', onScroll)

    return () => {
      trigger.kill()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      motionQuery.removeEventListener('change', onScroll)
      if (frameRequest !== 0) window.cancelAnimationFrame(frameRequest)
      pieces.forEach((piece) => {
        piece.node.style.opacity = ''
        piece.node.style.transform = ''
      })
    }
  }, [])

  useEffect(() => {
    const rail = railRef.current
    const button = rail?.querySelector<HTMLButtonElement>('[aria-current="true"]')
    if (!rail || !button) return
    const railRect = rail.getBoundingClientRect()
    const buttonRect = button.getBoundingClientRect()
    if (buttonRect.left < railRect.left) {
      rail.scrollBy({ left: buttonRect.left - railRect.left, behavior: reducedMotion ? 'auto' : 'smooth' })
    } else if (buttonRect.right > railRect.right) {
      rail.scrollBy({ left: buttonRect.right - railRect.right, behavior: reducedMotion ? 'auto' : 'smooth' })
    }
  }, [index, reducedMotion])

  return (
    <section
      ref={sectionRef}
      id="projects"
      className="project-showcase"
      aria-roledescription="carousel"
      aria-label="Projects"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') {
          event.preventDefault()
          step(1)
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault()
          step(-1)
        }
      }}
    >
      <h2 id="projects-title" className="project-showcase__heading">
        Projects
      </h2>
      <div className="project-showcase__layout">
        <div className="project-showcase__stage">
          <div className="macbook" ref={macbookRef}>
            <div className="macbook__shadow" aria-hidden="true" />
            <div className="macbook__screen">
              <AnimatePresence initial={false} custom={direction}>
                {'image' in project ? (
                  <motion.div
                    key={project.title}
                    className="macbook__photo-frame"
                    custom={direction}
                    variants={photoVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: motionDuration, ease: slideEase }}
                  >
                    {projectScreenLink ? (
                      <a
                        className="macbook__live-link"
                        href={projectScreenLink.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${projectScreenLink.label}: ${project.title} (opens in a new tab)`}
                      >
                        <img
                          className="macbook__photo"
                          src={project.image}
                          alt=""
                          draggable={false}
                          style={{ objectPosition: 'position' in project ? project.position : 'center' }}
                        />
                        <span className="macbook__link-hint" aria-hidden="true">
                          <span>{projectScreenLink.label}</span>
                          <ExternalLinkIcon />
                        </span>
                      </a>
                    ) : (
                      <img
                        className="macbook__photo"
                        src={project.image}
                        alt=""
                        draggable={false}
                        style={{ objectPosition: 'position' in project ? project.position : 'center' }}
                      />
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key={project.title}
                    className="macbook__placeholder"
                    custom={direction}
                    variants={photoVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: motionDuration, ease: slideEase }}
                  >
                    <span>IN DEVELOPMENT</span>
                    <strong>A new project is taking shape.</strong>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <MacBookFrame />
          </div>

          <div className="project-detail">
            <div className="project-copy">
              <p className="project-copy__category">{project.category}</p>
              <p className="project-copy__title">{project.title}</p>
              <p className="project-copy__description">{project.description}</p>
              {('liveUrl' in project || 'githubUrl' in project) && (
                <div className="project-copy__links">
                  {'liveUrl' in project && (
                    <a
                      className="project-copy__link project-copy__link--live"
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Live site <ExternalLinkIcon />
                    </a>
                  )}
                  {'githubUrl' in project && (
                    <a
                      className="project-copy__link"
                      href={project.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      GitHub <ExternalLinkIcon />
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="project-controls">
              <div className="project-controls__arrows">
                <button type="button" className="project-arrow" aria-label="Previous project" onClick={() => step(-1)}>
                  <ArrowIcon flip />
                </button>
                <button type="button" className="project-arrow" aria-label="Next project" onClick={() => step(1)}>
                  <ArrowIcon />
                </button>
              </div>
              <p className="project-count" aria-hidden="true">
                <span className="project-count__current">{pad(index + 1)}</span>
                <span className="project-count__slash">/</span>
                <span className="project-count__total">{pad(count)}</span>
              </p>
            </div>
            <div className="project-progress" aria-hidden="true">
              <span className="project-progress__fill" style={{ transform: `scaleX(${(index + 1) / count})` }} />
            </div>
          </div>

          <div className="project-rail" ref={railRef} data-thumbnail-rail>
          {projects.map((item, itemIndex) => {
            const selected = itemIndex === index
            return (
              <button
                key={item.title}
                type="button"
                className="project-thumb"
                aria-label={`Show project ${itemIndex + 1}: ${item.title}`}
                aria-current={selected ? 'true' : undefined}
                onClick={() => choose(itemIndex)}
              >
                <span className="project-thumb__media">
                  {'image' in item ? (
                    <img
                      src={item.image}
                      alt=""
                      draggable={false}
                      style={{ objectPosition: 'position' in item ? item.position : 'center' }}
                    />
                  ) : (
                    <span className="project-thumb__placeholder">IN PROGRESS</span>
                  )}
                </span>
                <span className="project-thumb__meta">
                  <span className="project-thumb__index">{pad(itemIndex + 1)}</span>
                  <span className="project-thumb__name">{item.title}</span>
                </span>
                <span className="project-thumb__track">
                  <span className="project-thumb__fill" />
                </span>
              </button>
            )
          })}
          </div>
        </div>
      </div>
      <p className="project-showcase__status" aria-live="polite">
        {index + 1} of {count}. {project.title}
      </p>
    </section>
  )
}

export default ProjectsSection
