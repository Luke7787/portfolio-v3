import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    const frame = frameRef.current
    if (!section || !frame) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frameRequest = 0

    const apply = () => {
      frameRequest = 0
      if (reducedMotion.matches) {
        frame.style.transform = ''
        frame.style.opacity = ''
        return
      }

      const height = section.offsetHeight || window.innerHeight
      const top = section.getBoundingClientRect().top
      let scale = 1
      if (top > 0) {
        scale = 1 - Math.min(1, top / height)
      } else {
        const lifted = -top
        scale = lifted < 1 ? 1 : 1 - Math.min(1, lifted / height)
      }

      if (scale > 0.999) {
        frame.style.transform = ''
        frame.style.opacity = ''
        return
      }

      frame.style.transform = `scale(${scale})`
      frame.style.opacity = String(Math.max(0, scale))
    }

    const onScroll = () => {
      if (frameRequest !== 0) return
      frameRequest = window.requestAnimationFrame(apply)
    }

    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const trigger = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: () => `+=${Math.round(window.innerHeight)}`,
        pin: true,
        invalidateOnRefresh: true,
        onUpdate: apply,
      })

      return () => {
        trigger.kill()
      }
    })

    apply()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    reducedMotion.addEventListener('change', onScroll)

    return () => {
      media.revert()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      reducedMotion.removeEventListener('change', onScroll)
      if (frameRequest !== 0) window.cancelAnimationFrame(frameRequest)
      frame.style.transform = ''
      frame.style.opacity = ''
    }
  }, [])

  return (
    <section
      ref={sectionRef}
      id="about"
      className="about-feature"
      aria-labelledby="about-title"
    >
      <div className="about-feature__frame" ref={frameRef}>
        <img
          className="about-feature__photo"
          src="/about.webp"
          alt="Luke Zhuang looking out over the city from a high window"
          width={1024}
          height={1024}
          decoding="async"
        />
        <h2 id="about-title">About</h2>
      </div>
    </section>
  )
}

export default AboutSection
