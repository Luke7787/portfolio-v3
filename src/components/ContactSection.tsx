import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { FaGithub, FaInstagram, FaLinkedin, FaRegClipboard } from 'react-icons/fa'

gsap.registerPlugin(ScrollTrigger)

const emailAddress = 'lukewzhuang@gmail.com'
const phoneNumber = '(415) 837-8686'

const socialLinks = [
  { href: 'https://github.com/Luke7787', label: 'GitHub', Icon: FaGithub },
  { href: 'https://www.linkedin.com/in/zhuangluke/', label: 'LinkedIn', Icon: FaLinkedin },
  { href: 'https://www.instagram.com/lukez7787/', label: 'Instagram', Icon: FaInstagram },
]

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

function ContactSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const reducedMotion = useReducedMotion()
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | null>(null)
  const copyTimer = useRef(0)

  useEffect(() => {
    return () => window.clearTimeout(copyTimer.current)
  }, [])

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const pieces: { node: HTMLElement; offset: number; rise: number }[] = []
    const detailPieces: Array<[string, number, number]> = [
      ['.contact-section__title', 0, 20],
      ['.contact-section__lede', 0.1, 16],
      ['.contact-section__details', 0.2, 14],
      ['.contact-section__social', 0.34, 12],
      ['.contact-section__colophon', 0.5, 10],
    ]
    detailPieces.forEach(([selector, offset, rise]) => {
      const node = section.querySelector<HTMLElement>(selector)
      if (node) pieces.push({ node, offset, rise })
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
        piece.node.style.opacity = amount.toFixed(3)
        piece.node.style.transform = `translate3d(0, ${rise}px, 0)`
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

  async function copyValue(value: string, field: 'email' | 'phone') {
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      const input = document.createElement('textarea')
      input.value = value
      input.setAttribute('readonly', '')
      input.style.position = 'fixed'
      input.style.left = '-9999px'
      document.body.appendChild(input)
      input.select()
      document.execCommand('copy')
      input.remove()
    }

    setCopiedField(field)
    window.clearTimeout(copyTimer.current)
    copyTimer.current = window.setTimeout(() => setCopiedField(null), 1600)
  }

  return (
    <section ref={sectionRef} id="contact" className="contact-section" aria-labelledby="contact-title">
      <div className="contact-section__main">
        <h2 id="contact-title" className="contact-section__title">
          Let's connect.
        </h2>
        <p className="contact-section__lede">For a role, a collaboration, or a hello.</p>
        <div className="contact-section__details">
          {([
            ['email', emailAddress, 'contact-section__email'],
            ['phone', phoneNumber, 'contact-section__phone'],
          ] as const).map(([field, value, className]) => (
            <div key={field} className="contact-section__detail">
              <button type="button" className={className} onClick={() => copyValue(value, field)}>
                {value}
              </button>
              <AnimatePresence>
                {copiedField === field ? (
                  <motion.span
                    className="contact-section__copied"
                    role="status"
                    initial={reducedMotion ? false : { opacity: 0, y: 8, x: '-50%', scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, x: '-50%', scale: 1 }}
                    exit={reducedMotion ? undefined : { opacity: 0, y: -4, x: '-50%', scale: 0.98 }}
                    transition={
                      reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 24, mass: 0.75 }
                    }
                  >
                    <FaRegClipboard aria-hidden="true" />
                    Copied to Clipboard
                  </motion.span>
                ) : null}
              </AnimatePresence>
            </div>
          ))}
        </div>
        <ul className="contact-section__social">
          {socialLinks.map(({ href, label, Icon }) => (
            <li key={href}>
              <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
                <Icon aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </div>
      <p className="contact-section__colophon">
        © {new Date().getFullYear()} All rights reserved <span aria-hidden="true">·</span> This website is made by{' '}
        <a href="https://github.com/Luke7787/portfolio-v3" target="_blank" rel="noopener noreferrer">
          Luke Zhuang
        </a>
      </p>
    </section>
  )
}

export default ContactSection
