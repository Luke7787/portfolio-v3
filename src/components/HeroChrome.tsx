import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { startParticleText } from '../animation/particleText.ts'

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
  const labelRef = useRef<HTMLSpanElement>(null)
  const homeRef = useRef<HTMLButtonElement>(null)
  const fieldRef = useRef<HTMLCanvasElement>(null)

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

    const home = homeRef.current

    function apply(progress: number) {
      const amount = Math.min(1, Math.max(0, progress))
      const scale = 1 + (placement.scale - 1) * amount
      const settled = amount >= 0.995
      title.style.transform = `translate(calc(-50% + ${placement.x * amount}px), calc(-50% + ${placement.y * amount}px)) scale(${scale})`
      title.dataset.settled = settled ? 'true' : 'false'
      if (home) {
        home.tabIndex = settled ? 0 : -1
        home.setAttribute('aria-hidden', settled ? 'false' : 'true')
      }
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
      void fontsReady
    }
  }, [])

  useEffect(() => {
    const title = titleRef.current
    const label = labelRef.current
    const field = fieldRef.current
    if (!title || !label || !field) return
    const control = startParticleText(title, label, field)
    return () => control.stop()
  }, [])

  return (
    <h1 className="hero-mark" ref={titleRef}>
      <span className="hero-mark__label" ref={labelRef}>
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
      <canvas className="hero-mark__field" ref={fieldRef} aria-hidden="true" />
    </h1>
  )
}

export default HeroChrome
