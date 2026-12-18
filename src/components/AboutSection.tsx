import { useEffect, useRef } from 'react'
import { FaGithub, FaInstagram, FaLinkedin } from 'react-icons/fa'
import { bindSectionReveal, type RevealSpec } from '../animation/sectionReveal.ts'

const socialLinks = [
  { href: 'https://github.com/Luke7787', label: 'GitHub', Icon: FaGithub },
  { href: 'https://www.linkedin.com/in/zhuangluke/', label: 'LinkedIn', Icon: FaLinkedin },
  { href: 'https://www.instagram.com/lukez7787/', label: 'Instagram', Icon: FaInstagram },
]

function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const pieces: RevealSpec[] = []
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
      if (node) pieces.push({ node, offset, rise })
    })

    return bindSectionReveal(section, pieces)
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
