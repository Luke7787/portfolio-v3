import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { useReducedMotion } from 'framer-motion'
import { bindHighLineReveal } from '../animation/highLineReveal.ts'
import { bindSectionReveal, type RevealSpec } from '../animation/sectionReveal.ts'
import CtaArrow from './CtaArrow.tsx'

const githubCtaLabel = 'View GitHub'
const githubCtaChars = [...githubCtaLabel]

const profileUrl = 'https://github.com/Luke7787'
const contributionsUrl = 'https://github-contributions-api.jogruber.de/v4/Luke7787?y=last'
const currentYearContributionsUrl =
  `https://github-contributions-api.jogruber.de/v4/Luke7787?y=${new Date().getFullYear()}`
const githubProfileApiUrl = 'https://api.github.com/users/Luke7787'
const latestReposApiUrl = 'https://api.github.com/users/Luke7787/repos?sort=pushed&per_page=1'
const dayFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})
const monthFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  timeZone: 'UTC',
})
const relativeTimeFormatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

type Contribution = {
  date: string
  count: number
  level: number
}

type ActivityData = {
  total: number
  contributions: Contribution[]
}

type GitHubMetrics = {
  publicRepos: number
  lastPushAt: string | null
}

type ActivityState =
  | { status: 'loading' }
  | { status: 'loaded'; data: ActivityData }
  | { status: 'error' }

type GitHubMetricsState =
  | { status: 'loading' }
  | { status: 'loaded'; data: GitHubMetrics }
  | { status: 'error' }

function AnimatedNumber({ value }: { value: number }) {
  const elementRef = useRef<HTMLElement>(null)
  const formattedValue = value.toLocaleString()

  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    let animationFrame = 0
    let observer: IntersectionObserver | null = null
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    const showValue = () => {
      element.textContent = formattedValue
    }

    const animate = () => {
      if (reducedMotion.matches || value === 0) {
        showValue()
        return
      }

      const duration = 1100
      const start = performance.now()
      element.textContent = '0'

      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / duration)
        const eased = 1 - (1 - progress) ** 3
        element.textContent = Math.round(value * eased).toLocaleString()

        if (progress < 1) {
          animationFrame = window.requestAnimationFrame(tick)
        }
      }

      animationFrame = window.requestAnimationFrame(tick)
    }

    if (!('IntersectionObserver' in window)) {
      animate()
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return
          observer?.disconnect()
          animate()
        },
        { threshold: 0.35 },
      )
      observer.observe(element)
    }

    return () => {
      observer?.disconnect()
      if (animationFrame !== 0) window.cancelAnimationFrame(animationFrame)
    }
  }, [formattedValue, value])

  return (
    <strong ref={elementRef}>
      0
    </strong>
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function parseContributions(value: unknown): Contribution[] {
  if (!Array.isArray(value)) {
    throw new Error('GitHub returned an unexpected contribution response.')
  }

  const contributions = value.map((item): Contribution => {
    if (
      !isRecord(item) ||
      typeof item.date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(item.date) ||
      typeof item.count !== 'number' ||
      !Number.isInteger(item.count) ||
      item.count < 0 ||
      typeof item.level !== 'number' ||
      !Number.isInteger(item.level) ||
      item.level < 0 ||
      item.level > 4
    ) {
      throw new Error('GitHub returned an invalid contribution entry.')
    }

    const date = new Date(`${item.date}T00:00:00Z`)
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== item.date) {
      throw new Error('GitHub returned an invalid contribution date.')
    }

    return { date: item.date, count: item.count, level: item.level }
  })

  if (contributions.length === 0) {
    throw new Error('GitHub returned no contribution entries.')
  }

  return contributions
}

function parseActivityData(value: unknown): ActivityData {
  if (!isRecord(value)) {
    throw new Error('GitHub returned an unexpected contribution response.')
  }

  const contributions = parseContributions(value.contributions)
  const total = contributions.reduce((sum, contribution) => sum + contribution.count, 0)
  return { total, contributions }
}

function parseCurrentYearContributions(value: unknown): Contribution[] {
  if (!isRecord(value)) {
    throw new Error('GitHub returned an unexpected contribution response.')
  }
  return parseContributions(value.contributions)
}

function parseGitHubMetrics(profile: unknown, repositories: unknown): GitHubMetrics {
  if (
    !isRecord(profile) ||
    typeof profile.public_repos !== 'number' ||
    !Number.isInteger(profile.public_repos) ||
    profile.public_repos < 0 ||
    !Array.isArray(repositories)
  ) {
    throw new Error('GitHub returned an unexpected public repository response.')
  }

  const latestRepository = repositories[0]
  if (latestRepository === undefined) {
    return { publicRepos: profile.public_repos, lastPushAt: null }
  }

  if (
    !isRecord(latestRepository) ||
    (latestRepository.pushed_at !== null && typeof latestRepository.pushed_at !== 'string')
  ) {
    throw new Error('GitHub returned an invalid repository push date.')
  }

  const lastPushAt = latestRepository.pushed_at
  if (typeof lastPushAt === 'string' && Number.isNaN(Date.parse(lastPushAt))) {
    throw new Error('GitHub returned an invalid repository push date.')
  }

  return { publicRepos: profile.public_repos, lastPushAt }
}

function buildWeeks(contributions: Contribution[]) {
  const firstDate = new Date(`${contributions[0].date}T00:00:00Z`)
  const cells: Array<Contribution | null> = [
    ...Array.from({ length: firstDate.getUTCDay() }, () => null),
    ...contributions,
  ]

  const weeks: Array<Array<Contribution | null>> = []
  for (let index = 0; index < cells.length; index += 7) {
    weeks.push(cells.slice(index, index + 7))
  }
  return weeks
}

function currentStreak(contributions: Contribution[]) {
  const counts = new Map(contributions.map(({ date, count }) => [date, count]))
  const currentDate = new Date()
  currentDate.setHours(0, 0, 0, 0)
  const dateKey = () =>
    `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`

  if ((counts.get(dateKey()) ?? 0) === 0) {
    currentDate.setDate(currentDate.getDate() - 1)
  }

  let streak = 0
  while ((counts.get(dateKey()) ?? 0) > 0) {
    streak += 1
    currentDate.setDate(currentDate.getDate() - 1)
  }
  return streak
}

function relativeTimeDetails(timestamp: string | null) {
  if (!timestamp) return null

  const elapsedSeconds = Math.max(0, (Date.now() - Date.parse(timestamp)) / 1000)
  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ['year', 60 * 60 * 24 * 365],
    ['month', 60 * 60 * 24 * 30],
    ['day', 60 * 60 * 24],
    ['hour', 60 * 60],
    ['minute', 60],
    ['second', 1],
  ]
  const [unit, secondsPerUnit] = units.find(([, seconds]) => elapsedSeconds >= seconds) ?? [
    'second',
    1,
  ]
  const value = Math.floor(elapsedSeconds / secondsPerUnit)
  return relativeTimeFormatter.format(-value, unit)
}

function contributionTitle(contribution: Contribution) {
  const date = new Date(`${contribution.date}T00:00:00Z`)
  const label = contribution.count === 1 ? 'contribution' : 'contributions'
  return `${dayFormatter.format(date)}: ${contribution.count} ${label}`
}

function ContributionCalendar({ data }: { data: ActivityData }) {
  const [tooltip, setTooltip] = useState<{
    label: string
    left: number
    top: number
    below: boolean
  } | null>(null)
  const weeks = buildWeeks(data.contributions)
  const weekColumns = `repeat(${weeks.length}, var(--github-cell-size))`
  const months = weeks.flatMap((week, weekIndex) => {
    const dates = week.filter((contribution): contribution is Contribution => contribution !== null)
    if (dates.length === 0) return []

    const firstOfMonth = dates.find(
      (contribution) => new Date(`${contribution.date}T00:00:00Z`).getUTCDate() === 1,
    )
    const labelDate = weekIndex === 0 ? dates[0] : firstOfMonth
    if (!labelDate) return []

    return [{
      label: monthFormatter.format(new Date(`${labelDate.date}T00:00:00Z`)),
      weekIndex,
    }]
  })
  return (
    <div
      className="github-activity__calendar-scroll"
      role="region"
      aria-label="GitHub contribution calendar"
      tabIndex={0}
    >
      <div
        className="github-activity__calendar"
        role="img"
        aria-label={`${data.total.toLocaleString()} GitHub contributions in the last year`}
      >
        <div className="github-activity__months" aria-hidden="true">
          {months.map(({ label, weekIndex }) => (
            <span key={`${label}-${weekIndex}`}>{label}</span>
          ))}
        </div>
        <div className="github-activity__weekdays" aria-hidden="true">
          <span />
          <span>Mon</span>
          <span />
          <span>Wed</span>
          <span />
          <span>Fri</span>
          <span />
        </div>
        <div
          className="github-activity__weeks"
          aria-hidden="true"
          style={{ gridTemplateColumns: weekColumns }}
        >
          {weeks.map((week, weekIndex) => (
            <div className="github-activity__week" key={weekIndex}>
              {week.map((contribution, dayIndex) => (
                <span
                  className="github-activity__day"
                  data-level={contribution?.level ?? 0}
                  key={contribution?.date ?? `empty-${weekIndex}-${dayIndex}`}
                  onPointerEnter={(event) => {
                    if (!contribution) return
                    const rect = event.currentTarget.getBoundingClientRect()
                    const halfWidth = Math.min(130, window.innerWidth / 2 - 12)
                    const center = rect.left + rect.width / 2
                    const left = Math.min(
                      Math.max(center, halfWidth + 12),
                      window.innerWidth - halfWidth - 12,
                    )
                    const below = rect.top < 56
                    setTooltip({
                      label: contributionTitle(contribution),
                      left,
                      top: below ? rect.bottom + 8 : rect.top - 8,
                      below,
                    })
                  }}
                  onPointerLeave={() => setTooltip(null)}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      {tooltip &&
        createPortal(
          <span
            className={`github-activity__tooltip${tooltip.below ? ' github-activity__tooltip--below' : ''}`}
            role="tooltip"
            aria-hidden="true"
            style={{ left: tooltip.left, top: tooltip.top }}
          >
            {tooltip.label}
          </span>,
          document.body,
        )}
    </div>
  )
}

function GithubActivity() {
  const sectionRef = useRef<HTMLElement>(null)
  const highLineCleanups = useRef<Array<() => void>>([])
  const [activity, setActivity] = useState<ActivityState>({ status: 'loading' })
  const [githubMetrics, setGitHubMetrics] = useState<GitHubMetricsState>({ status: 'loading' })
  const [githubCtaHovered, setGithubCtaHovered] = useState(false)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const pieces: RevealSpec[] = []
    const revealPieces: Array<[string, number, number]> = [
      ['.github-activity__card', 0, 22],
    ]
    revealPieces.forEach(([selector, offset, rise]) => {
      const node = section.querySelector<HTMLElement>(selector)
      if (node) pieces.push({ node, offset, rise })
    })

    return bindSectionReveal(section, pieces)
  }, [])

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    highLineCleanups.current.push(bindHighLineReveal(section))
  }, [activity.status, githubMetrics.status])

  useEffect(() => {
    return () => {
      highLineCleanups.current.forEach((cleanup) => cleanup())
      highLineCleanups.current = []
    }
  }, [])

  useEffect(() => {
    let controller: AbortController | null = null

    async function loadActivity() {
      controller?.abort()
      const requestController = new AbortController()
      controller = requestController

      try {
        const [response, currentYearResponse] = await Promise.all([
          fetch(contributionsUrl, { signal: requestController.signal, cache: 'no-store' }),
          fetch(currentYearContributionsUrl, {
            signal: requestController.signal,
            cache: 'no-store',
          }),
        ])
        if (!response.ok || !currentYearResponse.ok) {
          const status = !response.ok ? response.status : currentYearResponse.status
          throw new Error(`GitHub contribution request failed with status ${status}.`)
        }

        const [data, currentYearData] = await Promise.all([
          response.json(),
          currentYearResponse.json(),
        ])
        const activity = parseActivityData(data)
        const currentYear = parseCurrentYearContributions(currentYearData)
        const currentYearByDate = new Map(
          currentYear.map((contribution) => [contribution.date, contribution]),
        )
        const contributions = activity.contributions.map((contribution) => {
          const currentYearContribution = currentYearByDate.get(contribution.date)
          return currentYearContribution
            ? { ...contribution, count: currentYearContribution.count }
            : contribution
        })
        const total = contributions.reduce((sum, contribution) => sum + contribution.count, 0)
        if (!requestController.signal.aborted) {
          setActivity({ status: 'loaded', data: { total, contributions } })
        }
      } catch (error) {
        if (requestController.signal.aborted) return
        console.error('Unable to load GitHub contributions.', error)
        setActivity((current) =>
          current.status === 'loaded' ? current : { status: 'error' },
        )
      }
    }

    void loadActivity()

    const refreshActivity = () => {
      if (document.visibilityState === 'visible') void loadActivity()
    }
    const refreshInterval = window.setInterval(refreshActivity, 5 * 60 * 1000)
    document.addEventListener('visibilitychange', refreshActivity)

    return () => {
      window.clearInterval(refreshInterval)
      document.removeEventListener('visibilitychange', refreshActivity)
      controller?.abort()
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function loadGitHubMetrics() {
      try {
        const options = {
          signal: controller.signal,
          headers: { Accept: 'application/vnd.github+json' },
        }
        const [profileResponse, repositoriesResponse] = await Promise.all([
          fetch(githubProfileApiUrl, options),
          fetch(latestReposApiUrl, options),
        ])
        if (!profileResponse.ok || !repositoriesResponse.ok) {
          throw new Error(
            `GitHub metrics request failed with statuses ${profileResponse.status} and ${repositoriesResponse.status}.`,
          )
        }

        const [profile, repositories] = await Promise.all([
          profileResponse.json(),
          repositoriesResponse.json(),
        ])
        const data = parseGitHubMetrics(profile, repositories)
        if (!controller.signal.aborted) setGitHubMetrics({ status: 'loaded', data })
      } catch (error) {
        if (controller.signal.aborted) return
        console.error('Unable to load public GitHub metrics.', error)
        setGitHubMetrics({ status: 'error' })
      }
    }

    void loadGitHubMetrics()
    return () => controller.abort()
  }, [])

  const streak =
    activity.status === 'loaded' ? currentStreak(activity.data.contributions) : 0
  const lastPush =
    githubMetrics.status === 'loaded'
      ? relativeTimeDetails(githubMetrics.data.lastPushAt)
      : null

  return (
    <section
      ref={sectionRef}
      id="activity"
      className="github-activity"
      aria-labelledby="github-activity-title"
    >
      <div className="github-activity__inner">
        <div className="github-activity__card">
          <div className="github-activity__pattern" aria-hidden="true">
            <img src="/contact-panel-pattern.svg" alt="" draggable={false} />
          </div>
          <div className="github-activity__header">
            <p className="github-activity__eyebrow">
              <span className="high-line" data-high-line="">
                Last 12 months
                <span className="high-line-reveal" aria-hidden="true" />
              </span>
            </p>
            <h2
              id="github-activity-title"
              className="github-activity__title"
              aria-label="Building, day by day."
            >
              <span className="high-line" data-high-line="">
                Building,
                <span className="high-line-reveal" aria-hidden="true" />
              </span>
              <span className="high-line" data-high-line="">
                <span className="github-activity__title-accent">day</span> by{' '}
                <span className="github-activity__title-accent">day.</span>
                <span className="high-line-reveal" aria-hidden="true" />
              </span>
            </h2>
          </div>
          <div className="github-activity__card-head">
            {activity.status === 'loaded' ? (
              <p className="github-activity__summary">
                <span className="high-line" data-high-line="">
                  <AnimatedNumber value={activity.data.total} />
                  <span>contributions in the last year</span>
                  <span className="high-line-reveal" aria-hidden="true" />
                </span>
              </p>
            ) : activity.status === 'loading' ? (
              <p className="github-activity__message" role="status">
                Loading contribution history…
              </p>
            ) : (
              <p className="github-activity__message" role="alert">
                Contribution data is unavailable right now.
              </p>
            )}
            <a
              className="github-activity__link"
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              onMouseEnter={() => setGithubCtaHovered(true)}
              onMouseLeave={() => setGithubCtaHovered(false)}
              onFocus={() => setGithubCtaHovered(true)}
              onBlur={() => setGithubCtaHovered(false)}
            >
              <span className="github-activity__link-text">
                <span className="visually-hidden">View GitHub</span>
                <span className="github-activity__link-label" aria-hidden="true">
                  {githubCtaChars.map((char, i) => (
                    <span
                      key={`${char}-${i}`}
                      className="github-activity__link-char"
                      style={{ ['--cta-i' as string]: i } as CSSProperties}
                    >
                      {char === ' ' ? '\u00A0' : char}
                    </span>
                  ))}
                </span>
              </span>
              <span className="github-activity__link-icon" aria-hidden="true">
                <CtaArrow hovered={githubCtaHovered} reducedMotion={reducedMotion} />
              </span>
            </a>
          </div>
          {activity.status === 'loaded' && (
            <>
              <ContributionCalendar data={activity.data} />
              <dl
                className="github-activity__metrics"
                aria-busy={githubMetrics.status === 'loading'}
              >
                <div className="github-activity__metric">
                  <dt className="github-activity__metric-label">
                    <span className="high-line" data-high-line="">
                      Current streak
                      <span className="high-line-reveal" aria-hidden="true" />
                    </span>
                  </dt>
                  <dd className="github-activity__metric-value">
                    <span className="high-line" data-high-line="">
                      {streak > 0 ? (
                        <AnimatedNumber value={streak} />
                      ) : (
                        <strong aria-label="No active streak">—</strong>
                      )}
                      <span>{streak === 1 ? 'consecutive day' : 'consecutive days'}</span>
                      <span className="high-line-reveal" aria-hidden="true" />
                    </span>
                  </dd>
                </div>
                <div className="github-activity__metric">
                  <dt className="github-activity__metric-label">
                    <span className="high-line" data-high-line="">
                      Public repos
                      <span className="high-line-reveal" aria-hidden="true" />
                    </span>
                  </dt>
                  <dd className="github-activity__metric-value">
                    <span className="high-line" data-high-line="">
                      {githubMetrics.status === 'loaded' ? (
                        <AnimatedNumber value={githubMetrics.data.publicRepos} />
                      ) : (
                        <strong>
                          {githubMetrics.status === 'loading' ? '…' : 'Unavailable'}
                        </strong>
                      )}
                      {githubMetrics.status === 'loaded' && <span>public repos</span>}
                      <span className="high-line-reveal" aria-hidden="true" />
                    </span>
                  </dd>
                </div>
                <div className="github-activity__metric">
                  <dt className="github-activity__metric-label">
                    <span className="high-line" data-high-line="">
                      Last push
                      <span className="high-line-reveal" aria-hidden="true" />
                    </span>
                  </dt>
                  <dd className="github-activity__metric-value">
                    <span className="high-line" data-high-line="">
                      {githubMetrics.status === 'loaded' ? (
                        <strong>{lastPush ?? 'No public pushes yet'}</strong>
                      ) : (
                        <strong>
                          {githubMetrics.status === 'loading' ? 'Loading' : 'Unavailable'}
                        </strong>
                      )}
                      <span className="high-line-reveal" aria-hidden="true" />
                    </span>
                  </dd>
                </div>
              </dl>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

export default GithubActivity
