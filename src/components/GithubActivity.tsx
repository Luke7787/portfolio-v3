import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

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

function AnimatedNumber({
  value,
  suffix = '',
  label,
}: {
  value: number
  suffix?: string
  label?: string
}) {
  const elementRef = useRef<HTMLElement>(null)
  const formattedValue = value.toLocaleString()
  const accessibleLabel = label ?? `${formattedValue}${suffix}`

  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    let animationFrame = 0
    let observer: IntersectionObserver | null = null
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    const showValue = () => {
      element.textContent = `${formattedValue}${suffix}`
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
        element.textContent = `${Math.round(value * eased).toLocaleString()}${suffix}`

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
  }, [formattedValue, suffix, value])

  return (
    <strong ref={elementRef} aria-label={accessibleLabel}>
      0
    </strong>
  )
}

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
  if (
    !isRecord(value) ||
    !isRecord(value.total) ||
    typeof value.total.lastYear !== 'number' ||
    !Number.isInteger(value.total.lastYear) ||
    value.total.lastYear < 0
  ) {
    throw new Error('GitHub returned an unexpected contribution response.')
  }

  const contributions = parseContributions(value.contributions)
  return { total: value.total.lastYear, contributions }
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

function localDateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function currentStreak(contributions: Contribution[]) {
  const counts = new Map(contributions.map(({ date, count }) => [date, count]))
  const currentDate = new Date()
  currentDate.setHours(0, 0, 0, 0)
  let dateKey = localDateKey(currentDate)

  if ((counts.get(dateKey) ?? 0) === 0) {
    currentDate.setDate(currentDate.getDate() - 1)
    dateKey = localDateKey(currentDate)
  }

  let streak = 0
  while ((counts.get(dateKey) ?? 0) > 0) {
    streak += 1
    currentDate.setDate(currentDate.getDate() - 1)
    dateKey = localDateKey(currentDate)
  }
  return streak
}

function formatRelativeTime(timestamp: string | null) {
  return relativeTimeDetails(timestamp)?.label ?? 'No public pushes yet'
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
  const label = relativeTimeFormatter.format(-value, unit)
  if (value === 0) return { value, suffix: '', label }

  const numberText = value.toLocaleString()
  const numberIndex = label.indexOf(numberText)
  const suffix =
    numberIndex === -1 ? '' : label.slice(numberIndex + numberText.length)
  return { value, suffix, label }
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
        <div
          className="github-activity__months"
          aria-hidden="true"
          style={{ gridTemplateColumns: weekColumns }}
        >
          {months.map(({ label, weekIndex }) => (
            <span
              key={`${label}-${weekIndex}`}
              style={{ gridColumn: `${weekIndex + 1}`, gridRow: 1 }}
            >
              {label}
            </span>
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
  const [activity, setActivity] = useState<ActivityState>({ status: 'loading' })
  const [githubMetrics, setGitHubMetrics] = useState<GitHubMetricsState>({ status: 'loading' })

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const pieces: { node: HTMLElement; offset: number; rise: number }[] = []
    const revealPieces: Array<[string, number, number]> = [
      ['.github-activity__eyebrow', 0, 14],
      ['.github-activity__title', 0.08, 18],
      ['.github-activity__card', 0.2, 22],
    ]
    revealPieces.forEach(([selector, offset, rise]) => {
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

  useEffect(() => {
    const controller = new AbortController()

    async function loadActivity() {
      try {
        const [response, currentYearResponse] = await Promise.all([
          fetch(contributionsUrl, { signal: controller.signal }),
          fetch(currentYearContributionsUrl, { signal: controller.signal }),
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
        const contributions = activity.contributions.map(
          (contribution) => currentYearByDate.get(contribution.date) ?? contribution,
        )
        if (!controller.signal.aborted) {
          setActivity({ status: 'loaded', data: { ...activity, contributions } })
        }
      } catch (error) {
        if (controller.signal.aborted) return
        console.error('Unable to load GitHub contributions.', error)
        setActivity({ status: 'error' })
      }
    }

    void loadActivity()
    return () => controller.abort()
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
  const lastPushDetails =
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
        <div className="github-activity__header">
          <div>
            <p className="github-activity__eyebrow">Last 12 months</p>
            <h2 id="github-activity-title" className="github-activity__title">
              Building, day by day.
            </h2>
          </div>
        </div>
        <div className="github-activity__card">
          <div className="github-activity__card-head">
            {activity.status === 'loaded' ? (
              <p className="github-activity__summary">
                <AnimatedNumber value={activity.data.total} />
                <span>contributions in the last year</span>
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
            >
              View GitHub
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M4 12 12 4M5 4h7v7" />
              </svg>
            </a>
          </div>
          {activity.status === 'loaded' && (
            <>
              <ContributionCalendar data={activity.data} />
              <dl className="github-activity__metrics" aria-busy={githubMetrics.status === 'loading'}>
                <div className="github-activity__metric">
                  <dt className="github-activity__metric-label">Current streak</dt>
                  <dd className="github-activity__metric-value">
                    <AnimatedNumber value={streak} />
                    <span>
                      {streak === 1 ? 'consecutive day' : 'consecutive days'}
                    </span>
                  </dd>
                </div>
                <div className="github-activity__metric">
                  <dt className="github-activity__metric-label">Public repos</dt>
                  <dd className="github-activity__metric-value">
                    {githubMetrics.status === 'loaded' ? (
                      <AnimatedNumber value={githubMetrics.data.publicRepos} />
                    ) : (
                      <strong>
                        {githubMetrics.status === 'loading' ? '…' : 'Unavailable'}
                      </strong>
                    )}
                  </dd>
                </div>
                <div className="github-activity__metric">
                  <dt className="github-activity__metric-label">Last push</dt>
                  <dd className="github-activity__metric-value">
                    {githubMetrics.status === 'loaded' &&
                    lastPushDetails &&
                    lastPushDetails.value > 0 ? (
                      <AnimatedNumber
                        value={lastPushDetails.value}
                        suffix={lastPushDetails.suffix}
                        label={lastPushDetails.label}
                      />
                    ) : (
                      <strong>
                        {githubMetrics.status === 'loaded'
                          ? formatRelativeTime(githubMetrics.data.lastPushAt)
                          : githubMetrics.status === 'loading'
                            ? 'Loading'
                            : 'Unavailable'}
                      </strong>
                    )}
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
