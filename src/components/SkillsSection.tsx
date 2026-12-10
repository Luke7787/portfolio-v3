import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { IconType } from 'react-icons'

gsap.registerPlugin(ScrollTrigger)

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
import { FaAws } from 'react-icons/fa'
import {
  SiAxios,
  SiC,
  SiCplusplus,
  SiCss,
  SiDocker,
  SiExpo,
  SiExpress,
  SiFigma,
  SiGithub,
  SiHtml5,
  SiJavascript,
  SiLinux,
  SiMongodb,
  SiNextdotjs,
  SiNodedotjs,
  SiOpenjdk,
  SiPostgresql,
  SiPostman,
  SiPrisma,
  SiPython,
  SiReact,
  SiRender,
  SiSharp,
  SiTailwindcss,
  SiTypescript,
} from 'react-icons/si'
import { TbBrandAzure } from 'react-icons/tb'

type Skill = {
  name: string
  Icon: IconType
}

const rowOne: Skill[] = [
  { name: 'TypeScript', Icon: SiTypescript },
  { name: 'JavaScript', Icon: SiJavascript },
  { name: 'Python', Icon: SiPython },
  { name: 'Java', Icon: SiOpenjdk },
  { name: 'C', Icon: SiC },
  { name: 'C++', Icon: SiCplusplus },
  { name: 'React.js', Icon: SiReact },
  { name: 'Next.js', Icon: SiNextdotjs },
  { name: 'Node.js', Icon: SiNodedotjs },
  { name: 'Express.js', Icon: SiExpress },
]

const rowTwo: Skill[] = [
  { name: 'Prisma ORM', Icon: SiPrisma },
  { name: 'Axios', Icon: SiAxios },
  { name: 'PostgreSQL', Icon: SiPostgresql },
  { name: 'MongoDB', Icon: SiMongodb },
  { name: 'AWS', Icon: FaAws },
  { name: 'Azure', Icon: TbBrandAzure },
  { name: 'Docker', Icon: SiDocker },
  { name: 'GitHub', Icon: SiGithub },
  { name: 'Render', Icon: SiRender },
  { name: 'Linux', Icon: SiLinux },
]

const rowThree: Skill[] = [
  { name: 'C#', Icon: SiSharp },
  { name: 'HTML', Icon: SiHtml5 },
  { name: 'CSS', Icon: SiCss },
  { name: 'React Native', Icon: SiReact },
  { name: 'Tailwind CSS', Icon: SiTailwindcss },
  { name: 'Postman', Icon: SiPostman },
  { name: 'Expo', Icon: SiExpo },
  { name: 'Figma', Icon: SiFigma },
]

function SkillCard({ skill }: { skill: Skill }) {
  const Icon = skill.Icon
  return (
    <div className="skill-card-border">
      <div className="skill-card">
        <span className="skill-card__icon" aria-hidden="true">
          <Icon />
        </span>
        <h3 className="skill-card__name">{skill.name}</h3>
      </div>
    </div>
  )
}

function SkillRow({
  skills,
  direction,
}: {
  skills: Skill[]
  direction: 'left' | 'left-alt' | 'right'
}) {
  const copies = [0, 1]
  return (
    <div className="skill-row">
      <ul className={`skill-marquee skill-marquee--${direction}`}>
        {copies.map((copy) => (
          <li key={copy} className="skill-marquee__set" aria-hidden={copy === 1}>
            {skills.map((skill) => (
              <SkillCard key={`${copy}-${skill.name}`} skill={skill} />
            ))}
          </li>
        ))}
      </ul>
    </div>
  )
}

function SkillsSection() {
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const pieces: { node: HTMLElement; offset: number; rise: number }[] = []
    const detailPieces: Array<[string, number, number]> = [
      ['.skills-section__eyebrow', 0, 16],
      ['.skills-section__title', 0.1, 18],
    ]
    detailPieces.forEach(([selector, offset, rise]) => {
      const node = section.querySelector<HTMLElement>(selector)
      if (node) pieces.push({ node, offset, rise })
    })
    section.querySelectorAll<HTMLElement>('.skill-row').forEach((node, index) => {
      pieces.push({ node, offset: 0.18 + index * 0.1, rise: 22 })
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

  return (
    <section ref={sectionRef} id="skills" className="skills-section" aria-labelledby="skills-title">
      <p className="skills-section__eyebrow">Expertise</p>
      <h2 id="skills-title" className="skills-section__title">
        Technical Skills
      </h2>
      <div className="skills-section__rows">
        <SkillRow skills={rowOne} direction="left" />
        <SkillRow skills={rowTwo} direction="right" />
        <SkillRow skills={rowThree} direction="left-alt" />
      </div>
    </section>
  )
}

export default SkillsSection
