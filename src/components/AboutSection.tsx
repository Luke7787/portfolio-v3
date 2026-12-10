import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { FaGithub, FaInstagram, FaLinkedin } from 'react-icons/fa'

gsap.registerPlugin(ScrollTrigger)

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

function smooth(value: number) {
  return value * value * (3 - 2 * value)
}

const socialLinks = [
  { href: 'https://github.com/Luke7787', label: 'GitHub', Icon: FaGithub },
  { href: 'https://www.linkedin.com/in/zhuangluke/', label: 'LinkedIn', Icon: FaLinkedin },
  { href: 'https://www.instagram.com/lukez7787/', label: 'Instagram', Icon: FaInstagram },
]

function sectionPresence(rect: DOMRect, view: number) {
  const entered = 1 - clamp(rect.top / (view * 0.72), 0, 1)
  const remaining = clamp(rect.bottom / (view * 0.62), 0, 1)
  return Math.min(entered, remaining)
}

function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const pieces: { node: HTMLElement; offset: number; rise: number; scale: number }[] = []
    const media = section.querySelector<HTMLElement>('.about-feature__media')
    if (media) pieces.push({ node: media, offset: 0, rise: 28, scale: 0.9 })

    const detailPieces: Array<[string, number, number]> = [
      ['.about-feature__copy h2', 0.08, 18],
      ['.about-feature__bio', 0.18, 16],
      ['.about-feature__link', 0.28, 14],
      ['.about-feature__social', 0.38, 12],
      ['.about-feature__contact', 0.46, 12],
    ]
    detailPieces.forEach(([selector, offset, rise]) => {
      const node = section.querySelector<HTMLElement>(selector)
      if (node) pieces.push({ node, offset, rise, scale: 1 })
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
          piece.scale === 1
            ? `translate3d(0, ${rise}px, 0)`
            : `translate3d(0, ${rise}px, 0) scale(${scale.toFixed(4)})`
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

  return (
    <section ref={sectionRef} id="about" className="about-feature" aria-labelledby="about-title">
      <div className="about-feature__media">
        <img
          src="/about.webp"
          alt="Luke Zhuang looking out over the city from a high window"
          width={1024}
          height={1024}
          decoding="async"
        />
      </div>
      <div className="about-feature__copy">
        <h2 id="about-title">Full stack engineer.</h2>
        <p className="about-feature__bio">
          Passionate about building web and mobile applications.
          <br />
          Always eager to take on new challenges and grow my skills.
        </p>
        <div className="about-feature__actions">
          <a
            className="about-feature__link resume-link"
            href="/Luke_Zhuang_Resume_2026.pdf"
            target="_blank"
            rel="noopener noreferrer"
          >
            Check out my resume
          </a>
          <ul className="about-feature__social">
            {socialLinks.map(({ href, label, Icon }) => (
              <li key={href}>
                <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
                  <Icon aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <p className="about-feature__contact">
          <span>
            Email: <a href="mailto:lukewzhuang@gmail.com">lukewzhuang@gmail.com</a>
          </span>
          <span>
            Phone: <a href="tel:+14158378686">(415) 837-8686</a>
          </span>
        </p>
      </div>
    </section>
  )
}

export default AboutSection
