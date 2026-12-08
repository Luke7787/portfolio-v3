import type { IconType } from 'react-icons'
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
  return (
    <section id="skills" className="skills-section" aria-labelledby="skills-title">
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
