import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

const homeEvent = 'portfolio-home'

gsap.registerPlugin(ScrollTrigger)

const heroTitle = 'Luke Zhuang'
const headerBandHeight = 64

function requireElement<T extends Element>(value: T | null, message: string): T {
  if (value === null) throw new Error(message)
  return value
}

function HeroChrome() {
  const titleRef = useRef<HTMLHeadingElement>(null)
  const homeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const title = requireElement(titleRef.current, 'Unable to find the hero title.')
    const section = document.querySelector('.scroll-sequence')
    if (!(section instanceof HTMLElement)) return
    const pinnedParent = section.parentElement
    const scrollTarget =
      pinnedParent instanceof HTMLElement &&
      pinnedParent.classList.contains('pin-spacer')
        ? pinnedParent
        : section

    const home = homeRef.current

    function setSettled(settled: boolean) {
      title.dataset.settled = settled ? 'true' : 'false'
      if (!home) return
      home.tabIndex = settled ? 0 : -1
      home.setAttribute('aria-hidden', settled ? 'false' : 'true')
    }

    const media = gsap.matchMedia()

    // Desktop keeps the title tied to scroll through the hero. A phone
    // viewport changes height as the browser bar shows and hides, so that
    // same link makes the name drift after the home section is gone.
    media.add('(min-width: 769px) and (pointer: fine)', () => {
      const placement = { scale: 1, x: 0, y: 0 }

      function measure() {
        title.style.transform = 'translate(-50%, -50%)'
        const start = title.getBoundingClientRect()
        if (start.width < 1) return

        const endWidth = Math.min(164, window.innerWidth * 0.28)
        const scale = endWidth / start.width
        const startCenterX = start.left + start.width / 2
        const startCenterY = start.top + start.height / 2
        const endCenterX = window.innerWidth / 2
        const endCenterY = headerBandHeight / 2

        placement.scale = scale
        placement.x = endCenterX - startCenterX
        placement.y = endCenterY - startCenterY
      }

      function apply(progress: number) {
        const amount = Math.min(1, Math.max(0, progress))
        const scale = 1 + (placement.scale - 1) * amount
        const settled = amount >= 0.995
        title.style.transform = `translate(calc(-50% + ${placement.x * amount}px), calc(-50% + ${placement.y * amount}px)) scale(${scale})`
        setSettled(settled)
      }

      measure()
      apply(0)

      let shownProgress = 0
      const trigger = ScrollTrigger.create({
        trigger: scrollTarget,
        start: 'top top',
        end: () => `+=${Math.round(window.innerHeight * 0.9)}`,
        invalidateOnRefresh: true,
        onRefresh: () => {
          measure()
          apply(shownProgress)
        },
        onUpdate: (self) => {
          shownProgress = 1 - (1 - self.progress) ** 3
          apply(shownProgress)
        },
      })

      measure()
      apply(shownProgress)

      const fontsReady = document.fonts?.ready.then(() => {
        measure()
        apply(shownProgress)
      })

      return () => {
        trigger.kill()
        title.style.transform = ''
        title.style.top = ''
        setSettled(false)
        void fontsReady
      }
    })

    media.add('(max-width: 768px), (pointer: coarse)', () => {
      const placement = { scale: 1 }
      // Frozen when the page opens. A later toolbar resize must not drag
      // the name down while the home frame is still on screen.
      const homeY = (window.visualViewport?.height ?? window.innerHeight) / 2
      let shown = 0
      let followId = 0

      function measure() {
        const previous = title.style.transform
        title.style.transform = 'translate(-50%, -50%) scale(1)'
        const start = title.getBoundingClientRect()
        title.style.transform = previous
        if (start.width < 1) return
        placement.scale = Math.min(164, window.innerWidth * 0.28) / start.width
      }

      function apply(progress: number) {
        const amount = Math.min(1, Math.max(0, progress))
        shown = amount
        const scale = 1 + (placement.scale - 1) * amount
        const y = homeY + (headerBandHeight / 2 - homeY) * amount
        title.style.transition = 'none'
        title.style.top = `${y}px`
        title.style.transform = `translate(-50%, -50%) scale(${scale})`
        setSettled(amount >= 0.995)
      }

      // Same deceleration desktop uses. Phone scroll positions arrive in
      // jumps, so the name glides toward that curve instead of snapping.
      function easeOut(progress: number) {
        const amount = Math.min(1, Math.max(0, progress))
        return 1 - (1 - amount) ** 3
      }

      // The name stays put through the pinned frames. It travels to the
      // header only while the home section itself is leaving, then holds.
      function exitProgress() {
        if (!(section instanceof HTMLElement)) return shown
        const view = window.visualViewport?.height ?? window.innerHeight
        // The phone frame is taller than the screen so it can run under the
        // toolbar. The name still finishes over the visible height.
        const height = Math.min(section.offsetHeight || view, view) || view
        const lifted = Math.max(0, -section.getBoundingClientRect().top)
        return Math.min(1, lifted / height)
      }

      function follow() {
        followId = 0
        const target = easeOut(exitProgress())
        const delta = target - shown
        if (Math.abs(delta) < 0.0008) {
          if (shown !== target) apply(target)
          return
        }
        // Phone scroll ticks jump. Cap the name so one tick cannot throw it
        // across the screen; small movements still stay with the finger.
        const maxStep = 0.04
        const step = Math.abs(delta) > maxStep ? Math.sign(delta) * maxStep : delta
        apply(shown + step)
        followId = window.requestAnimationFrame(follow)
      }

      function onScroll() {
        if (followId === 0) followId = window.requestAnimationFrame(follow)
      }

      measure()
      apply(easeOut(exitProgress()))

      const onResize = () => {
        measure()
        apply(shown)
      }

      window.addEventListener('scroll', onScroll, { passive: true })
      window.addEventListener('resize', onResize)

      const fontsReady = document.fonts?.ready.then(() => {
        measure()
        apply(shown)
      })

      return () => {
        window.removeEventListener('scroll', onScroll)
        window.removeEventListener('resize', onResize)
        if (followId !== 0) window.cancelAnimationFrame(followId)
        title.style.transition = ''
        title.style.transform = ''
        title.style.top = ''
        setSettled(false)
        void fontsReady
      }
    })

    return () => {
      media.revert()
    }
  }, [])

  return (
    <h1 className="hero-mark" ref={titleRef}>
      <span className="hero-mark__label">
        {heroTitle}
      </span>
      <button
        ref={homeRef}
        type="button"
        className="hero-mark__home"
        tabIndex={-1}
        aria-hidden="true"
        aria-label="Back to home"
        onClick={(event) => {
          if (titleRef.current?.dataset.settled !== 'true') return
          event.currentTarget.blur()
          window.dispatchEvent(new Event(homeEvent))
        }}
      />
    </h1>
  )
}

export default HeroChrome
