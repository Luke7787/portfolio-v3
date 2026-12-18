import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { FaGithub, FaInstagram, FaLinkedin, FaRegClipboard } from 'react-icons/fa'
import { bindSectionReveal, type RevealSpec } from '../animation/sectionReveal.ts'

const emailAddress = 'lukewzhuang@gmail.com'
const phoneNumber = '(415) 837-8686'

const socialLinks = [
  { href: 'https://github.com/Luke7787', label: 'GitHub', Icon: FaGithub },
  { href: 'https://www.linkedin.com/in/zhuangluke/', label: 'LinkedIn', Icon: FaLinkedin },
  { href: 'https://www.instagram.com/lukez7787/', label: 'Instagram', Icon: FaInstagram },
]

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

    const pieces: RevealSpec[] = []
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

    return bindSectionReveal(section, pieces)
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
        © {new Date().getFullYear()} All rights reserved <span aria-hidden="true">|</span> This website is made by{' '}
        <a href="https://github.com/Luke7787/portfolio-v3" target="_blank" rel="noopener noreferrer">
          Luke Zhuang
        </a>
      </p>
    </section>
  )
}

export default ContactSection
