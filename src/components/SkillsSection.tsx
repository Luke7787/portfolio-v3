import { useEffect, useRef } from 'react'
import { bindSectionReveal, type RevealSpec } from '../animation/sectionReveal.ts'
import { skillRows, type Skill } from '../data/skills.ts'
import SkillGlyph, { usesContainedGlyph } from './SkillGlyph.tsx'

function SkillCard({ skill }: { skill: Skill }) {
  return (
    <div className="skill-card-border">
      <div className="skill-card">
        <span className="skill-card__icon" aria-hidden="true">
          <SkillGlyph icon={skill.Icon} contained={usesContainedGlyph(skill.name)} />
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
        <SkillRow skills={skillRows[0]} direction="left" />
        <SkillRow skills={skillRows[1]} direction="right" />
        <SkillRow skills={skillRows[2]} direction="left-alt" />
      </div>
    </section>
  )
}

export default SkillsSection
