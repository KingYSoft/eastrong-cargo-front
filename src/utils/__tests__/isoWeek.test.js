import { describe, expect, it } from 'vitest'
import {
  getIsoWeekKey,
  listIsoWeeksForYear,
  listIsoWeekWindow,
  matchIsoWeekQuery,
  parseIsoWeekKey,
} from '@/utils/isoWeek'

describe('ISO 周', () => {
  it('按本地日历日处理跨年周一和周日', () => {
    expect(getIsoWeekKey('2024-12-30')).toBe('2025-W01')
    expect(getIsoWeekKey('2027-01-03')).toBe('2026-W53')
    expect(getIsoWeekKey('2027-01-04')).toBe('2027-W01')
    expect(() => getIsoWeekKey('invalid')).toThrow(RangeError)
  })

  it('第 53 周只在实际存在的年份有效', () => {
    expect(parseIsoWeekKey('2025-W53')).toBeNull()
    expect(parseIsoWeekKey('2026-W53')).toEqual({ year: 2026, week: 53 })
    expect(listIsoWeeksForYear(2025)).toHaveLength(52)
    expect(listIsoWeeksForYear(2026)).toHaveLength(53)
  })

  it('上传窗口包含本周和之前六周，默认上周可以跨年', () => {
    const weeks = listIsoWeekWindow(new Date(2027, 0, 4), 6, 0)
    expect(weeks).toHaveLength(7)
    expect(weeks.slice(-2)).toEqual(['2026-W53', '2027-W01'])
  })

  it('按周次搜索时不误匹配年份或日期', () => {
    expect(matchIsoWeekQuery('2', 5, 'Week 5 (Feb 2 – Feb 8)', '2026-W05')).toBe(false)
    expect(matchIsoWeekQuery('WK05', 15, 'Week 15', '2026-W15')).toBe(true)
    expect(matchIsoWeekQuery('2026-W05', 5, 'Week 5', '2026-W05')).toBe(true)
  })
})
