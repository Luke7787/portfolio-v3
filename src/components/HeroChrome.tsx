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
      let atHeader = false

      function measure() {
        title.style.transition = 'none'
        const previous = title.style.transform
        title.style.transform = 'translate(-50%, -50%) scale(1)'
        const start = title.getBoundingClientRect()
        title.style.transform = previous
        if (start.width < 1) return
        placement.scale = Math.min(164, window.innerWidth * 0.28) / start.width
      }

      function place(nextAtHeader: boolean, animate: boolean) {
        atHeader = nextAtHeader
        title.style.transition = animate ? '' : 'none'
        if (animate) void title.offsetWidth
        title.style.top = nextAtHeader ? `${headerBandHeight / 2}px` : '50%'
        const scale = nextAtHeader ? placement.scale : 1
        title.style.transform = `translate(-50%, -50%) scale(${scale})`
        setSettled(nextAtHeader)
      }

      // The pinned home section stays at the top of the screen. Once it
      // leaves, the name moves to the header and stays there until home
      // is back, instead of following the scroll position.
      function pastHome() {
        if (!(section instanceof HTMLElement)) return false
        const top = section.getBoundingClientRect().top
        return atHeader ? top < -8 : top < -72
      }

      function sync(animate: boolean) {
        const next = pastHome()
        if (next === atHeader) return
        place(next, animate)
      }

      measure()
      place(pastHome(), false)

      let scheduled = 0
      const onScroll = () => {
        if (scheduled !== 0) return
        scheduled = window.requestAnimationFrame(() => {
          scheduled = 0
          sync(true)
        })
      }
      const onResize = () => {
        measure()
        place(pastHome(), false)
      }

      window.addEventListener('scroll', onScroll, { passive: true })
      window.addEventListener('resize', onResize)
      window.visualViewport?.addEventListener('resize', onResize)

      const fontsReady = document.fonts?.ready.then(() => {
        measure()
        place(atHeader, false)
      })

      return () => {
        window.removeEventListener('scroll', onScroll)
        window.removeEventListener('resize', onResize)
        window.visualViewport?.removeEventListener('resize', onResize)
        if (scheduled !== 0) window.cancelAnimationFrame(scheduled)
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
