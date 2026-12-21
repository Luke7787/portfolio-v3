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

export type Skill = {
  name: string
  Icon: IconType
}

export const skillRows: Skill[][] = [
  [
    { name: 'TypeScript', Icon: SiTypescript },
    { name: 'Python', Icon: SiPython },
    { name: 'Java', Icon: SiOpenjdk },
    { name: 'C', Icon: SiC },
    { name: 'C++', Icon: SiCplusplus },
    { name: 'React.js', Icon: SiReact },
    { name: 'Next.js', Icon: SiNextdotjs },
    { name: 'Node.js', Icon: SiNodedotjs },
    { name: 'Express.js', Icon: SiExpress },
  ],
  [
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
  ],
  [
    { name: 'C#', Icon: SiSharp },
    { name: 'HTML', Icon: SiHtml5 },
    { name: 'CSS', Icon: SiCss },
    { name: 'JavaScript', Icon: SiJavascript },
    { name: 'React Native', Icon: SiReact },
    { name: 'Tailwind CSS', Icon: SiTailwindcss },
    { name: 'Postman', Icon: SiPostman },
    { name: 'Expo', Icon: SiExpo },
    { name: 'Figma', Icon: SiFigma },
  ],
]

export const allSkills = skillRows.flat()
