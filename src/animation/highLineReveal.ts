import { gsap } from 'gsap'

const CLIP_FROM = 'inset(0 100% 0 0)'
const CLIP_TO = 'inset(0 0% 0 0)'
const LINE_STAGGER = 0.15
const CLIP_DURATION = 0.6
const BAR_DURATION = 0.6

type HighLineRevealOptions = {
  synchronized?: boolean
  stagger?: number
  duration?: number
  trigger?: HTMLElement
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function linesFor(group: HTMLElement) {
  if (group.classList.contains('high-line')) return [group]
  return [...group.querySelectorAll<HTMLElement>('.high-line')]
}

function settle(lines: HTMLElement[]) {
  lines.forEach((line) => {
    line.classList.add('is-revealed')
    line.style.clipPath = ''
    const bar = line.querySelector<HTMLElement>('.high-line-reveal')
    if (bar) bar.style.transform = 'scaleX(0)'
  })
}

export function bindHighLineReveal(
  root: HTMLElement,
  {
    synchronized = false,
    stagger = LINE_STAGGER,
    duration = CLIP_DURATION,
    trigger = root,
  }: HighLineRevealOptions = {},
) {
  const groups = [...root.querySelectorAll<HTMLElement>('[data-high-line]')]
  const cleanups: Array<() => void> = []
  const synchronizedTimelines: Array<ReturnType<typeof gsap.timeline>> = []
  let synchronizedObserver: IntersectionObserver | null = null

  groups.forEach((group) => {
    if (group.dataset.highLineBound === 'true') return

    const lines = linesFor(group)
    if (!lines.length) return

    group.dataset.highLineBound = 'true'

    if (prefersReducedMotion()) {
      settle(lines)
      cleanups.push(() => {
        delete group.dataset.highLineBound
      })
      return
    }

    const bars = lines.map((line) => {
      line.style.position = 'relative'
      gsap.set(line, { clipPath: CLIP_FROM })
      let bar = line.querySelector<HTMLElement>('.high-line-reveal')
      if (!bar) {
        bar = document.createElement('span')
        bar.className = 'high-line-reveal'
        bar.setAttribute('aria-hidden', 'true')
        line.appendChild(bar)
      }
      gsap.set(bar, { scaleX: 1, transformOrigin: 'right center' })
      return bar
    })

    const timeline = gsap.timeline({
      paused: true,
      onComplete: () => settle(lines),
    })

    lines.forEach((line, index) => {
      const start = index * stagger
      const barDuration = (duration / CLIP_DURATION) * BAR_DURATION
      timeline.to(line, { clipPath: CLIP_TO, duration, ease: 'power2.out' }, start)
      timeline.to(bars[index], { scaleX: 0, duration: barDuration, ease: 'power2.inOut' }, start + duration / 2)
    })

    let observer: IntersectionObserver | null = null
    if (synchronized) {
      synchronizedTimelines.push(timeline)
    } else {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) return
          timeline.play()
          observer?.disconnect()
        },
        { rootMargin: '0px 0px -10% 0px', threshold: 0 },
      )
      observer.observe(group)
    }

    cleanups.push(() => {
      observer?.disconnect()
      timeline.kill()
      delete group.dataset.highLineBound
      lines.forEach((line) => {
        gsap.set(line, { clearProps: 'clipPath' })
        line.classList.remove('is-revealed')
      })
      bars.forEach((bar) => gsap.set(bar, { clearProps: 'transform' }))
    })
  })

  if (synchronized && synchronizedTimelines.length) {
    synchronizedObserver = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        synchronizedTimelines.forEach((timeline) => timeline.play())
        synchronizedObserver?.disconnect()
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0 },
    )
    synchronizedObserver.observe(trigger)
  }

  return () => {
    synchronizedObserver?.disconnect()
    cleanups.forEach((cleanup) => cleanup())
  }
}
