import type { IconType } from 'react-icons'
import { FaAws, FaJava } from 'react-icons/fa'
import {
  SiAxios,
  SiDocker,
  SiExpo,
  SiExpress,
  SiFigma,
  SiGithub,
  SiHtml5,
  SiLinux,
  SiMongodb,
  SiNextdotjs,
  SiNodedotjs,
  SiPostgresql,
  SiPostman,
  SiPrisma,
  SiPython,
  SiReact,
  SiRender,
  SiSharp,
  SiTailwindcss,
} from 'react-icons/si'
import { TbBrandAzure } from 'react-icons/tb'
import {
  CMark,
  CplusplusMark,
  CssMark,
  JavascriptMark,
  TypescriptMark,
} from '../components/skillMarkIcons.tsx'

export type Skill = {
  name: string
  Icon: IconType
}

export const skillRows: Skill[][] = [
  [
    { name: 'TypeScript', Icon: TypescriptMark },
    { name: 'Python', Icon: SiPython },
    { name: 'Java', Icon: FaJava },
    { name: 'C', Icon: CMark },
    { name: 'C++', Icon: CplusplusMark },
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
    { name: 'CSS', Icon: CssMark },
    { name: 'JavaScript', Icon: JavascriptMark },
    { name: 'React Native', Icon: SiReact },
    { name: 'Tailwind CSS', Icon: SiTailwindcss },
    { name: 'Postman', Icon: SiPostman },
    { name: 'Expo', Icon: SiExpo },
    { name: 'Figma', Icon: SiFigma },
  ],
]

export const allSkills = skillRows.flat()
