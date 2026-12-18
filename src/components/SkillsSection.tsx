import { useEffect, useRef } from 'react'
import type { IconType } from 'react-icons'
import { bindSectionReveal, type RevealSpec } from '../animation/sectionReveal.ts'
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

    const pieces: RevealSpec[] = []
    const title = section.querySelector<HTMLElement>('.skills-section__title')
    if (title) pieces.push({ node: title, offset: 0, rise: 18 })
    section.querySelectorAll<HTMLElement>('.skill-row').forEach((node, index) => {
      pieces.push({ node, offset: 0.18 + index * 0.1, rise: 22 })
    })

    const stopReveal = bindSectionReveal(section, pieces)
    const observer = new IntersectionObserver(
      ([entry]) => {
        section.classList.toggle('is-inview', entry.isIntersecting)
      },
      { rootMargin: '120px 0px' },
    )
    observer.observe(section)

    return () => {
      stopReveal()
      observer.disconnect()
      section.classList.remove('is-inview')
    }
  }, [])

  return (
    <section ref={sectionRef} id="skills" className="skills-section" aria-labelledby="skills-title">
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
