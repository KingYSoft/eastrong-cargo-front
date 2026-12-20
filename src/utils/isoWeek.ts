export type IsoWeekKey = string // YYYY-Www

export function toIsoWeekKey(year: number, week: number): IsoWeekKey {
  return `${year}-W${String(week).padStart(2, '0')}`
}

export function parseIsoWeekKey(key: string): { year: number, week: number } | null {
  const match = /^(\d{4})-W(\d{1,2})$/.exec(key)
  if (!match) {
    return null
  }
  const year = Number(match[1])
  const week = Number(match[2])
  if (!year || week < 1 || week > 53 || (week === 53 && weeksInYear(year) !== 53)) {
    return null
  }
  return { year, week }
}

/** ISO-8601 week date (Mon–Sun, week with year's first Thursday). */
export function getIsoWeekInfo(input: Date | string): { year: number, week: number } {
  // 日期字符串代表本地日历日，不能按 UTC 午夜解析后再读取本地年月日。
  const date = typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)
    ? new Date(`${input}T00:00:00`)
    : new Date(input)
  if (Number.isNaN(date.getTime())) {
    throw new RangeError('Invalid ISO week date')
  }
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = utc.getUTCDay() || 7
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7)
  return { year: utc.getUTCFullYear(), week }
}

export function getIsoWeekKey(input: Date | string): IsoWeekKey {
  const info = getIsoWeekInfo(input)
  return toIsoWeekKey(info.year, info.week)
}

/** Monday 00:00 local of the ISO week. */
export function getIsoWeekStartDate(year: number, week: number): Date {
  // Jan 4 is always in ISO week 1.
  const jan4 = new Date(year, 0, 4)
  const jan4Day = jan4.getDay() || 7
  const mondayWeek1 = new Date(jan4)
  mondayWeek1.setDate(jan4.getDate() - jan4Day + 1)
  mondayWeek1.setHours(0, 0, 0, 0)

  const monday = new Date(mondayWeek1)
  monday.setDate(mondayWeek1.getDate() + (week - 1) * 7)
  return monday
}

export function getIsoWeekDates(year: number, week: number): Date[] {
  const start = getIsoWeekStartDate(year, week)
  return Array.from({ length: 7 }, (_, index) => {
    const d = new Date(start)
    d.setDate(start.getDate() + index)
    return d
  })
}

export function formatWeekLabel(key: IsoWeekKey, prefix = 'Week'): string {
  const parsed = parseIsoWeekKey(key)
  if (!parsed) {
    return key
  }
  return `${prefix} ${parsed.week}`
}

/** 项目内语言标识与 BCP-47 区域标识的对应关系，避免日期中出现英文月份 */
function toDateLocale(locale: string): string {
  if (locale.startsWith('zhHant')) {
    return 'zh-Hant-TW'
  }
  if (locale.startsWith('zhHans')) {
    return 'zh-CN'
  }
  if (locale.startsWith('vi')) {
    return 'vi-VN'
  }
  return 'en-US'
}

function formatShortMd(date: Date, locale = 'en-US'): string {
  return date.toLocaleDateString(toDateLocale(locale), { month: 'short', day: 'numeric' })
}

/** e.g. Week 49 (Dec 11 – Dec 17) */
export function formatWeekChipLabel(key: IsoWeekKey, prefix = 'Week', locale = 'en-US'): string {
  const parsed = parseIsoWeekKey(key)
  if (!parsed) {
    return key
  }
  const dates = getIsoWeekDates(parsed.year, parsed.week)
  const start = dates[0]
  const end = dates[6]
  return `${prefix} ${parsed.week} (${formatShortMd(start, locale)} – ${formatShortMd(end, locale)})`
}

/** ISO week keys that intersect the given calendar month. */
export function listIsoWeeksInMonth(year: number, monthIndex: number): IsoWeekKey[] {
  const first = new Date(year, monthIndex, 1)
  const last = new Date(year, monthIndex + 1, 0)
  const keys: IsoWeekKey[] = []
  const seen = new Set<string>()

  const cursor = new Date(first)
  while (cursor <= last) {
    const key = getIsoWeekKey(cursor)
    if (!seen.has(key)) {
      seen.add(key)
      keys.push(key)
    }
    cursor.setDate(cursor.getDate() + 1)
  }

  return keys
}

function weeksInYear(year: number): number {
  // 12 月 28 日一定在本 ISO 年的最后一周。
  return getIsoWeekInfo(new Date(year, 11, 28)).week
}

export function listIsoWeeksForYear(year: number): IsoWeekKey[] {
  return Array.from({ length: weeksInYear(year) }, (_, index) => toIsoWeekKey(year, index + 1))
}

/** Weeks for nearby ISO years in chronological order. */
export function listIsoWeeksAround(yearsBack = 1, yearsForward = 1): IsoWeekKey[] {
  const { year: currentYear } = getIsoWeekInfo(new Date())
  const keys: IsoWeekKey[] = []
  for (let year = currentYear - yearsBack; year <= currentYear + yearsForward; year++) {
    keys.push(...listIsoWeeksForYear(year))
  }
  return keys
}

export function listIsoWeekWindow(input: Date, weeksBack: number, weeksForward: number): IsoWeekKey[] {
  const { year, week } = getIsoWeekInfo(input)
  const monday = getIsoWeekStartDate(year, week)
  return Array.from({ length: weeksBack + 1 + weeksForward }, (_, index) => {
    const date = new Date(monday)
    date.setDate(monday.getDate() + (index - weeksBack) * 7)
    return getIsoWeekKey(date)
  })
}

/**
 * Fuzzy week search:
 * - `5` / `wk5` / `WK05` / `week 5` → week 5, 15, 25, 51, 52…
 * - also matches title / key text
 */
export function matchIsoWeekQuery(
  query: string,
  week: number,
  title: string,
  key: IsoWeekKey,
): boolean {
  const raw = query.trim().toLowerCase()
  if (!raw) {
    return true
  }

  const compact = raw.replaceAll(/\s+/g, '')
  const stripped = compact.replace(/^(wk|week)/, '')
  const weekStr = String(week)
  const weekPadded = weekStr.padStart(2, '0')

  if (stripped === '') {
    return true
  }
  // 一两位数字只匹配周次，避免年份、日期使几乎所有选项都命中。
  if (/^\d{1,2}$/.test(stripped)) {
    return weekStr.includes(String(Number(stripped))) || weekPadded.includes(stripped)
  }
  return title.toLowerCase().includes(raw) || key.toLowerCase().includes(raw)
}
