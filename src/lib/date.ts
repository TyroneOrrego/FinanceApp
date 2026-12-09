import { Language } from '../types'

function getLocale(lang: Language): string {
  return lang === 'es' ? 'es-CO' : 'en-US'
}

export function parseMonthKey(monthKey: string): {
  year: number
  monthIndex: number
  date: Date
} {
  const year = Number(monthKey.slice(0, 4))
  const monthIndex = Number(monthKey.slice(5, 7)) - 1
  return {
    year,
    monthIndex,
    date: new Date(year, monthIndex, 1),
  }
}

/**
 * Returns today's local date in YYYY-MM-DD format (avoids UTC midnight shifts).
 */
export function getTodayIsoDate(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Returns month key in YYYY-MM format.
 */
export function getMonthKey(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

/**
 * Shifts a YYYY-MM month key by a given offset of months.
 */
export function shiftMonthKey(currentKey: string, offset: number): string {
  const { year, monthIndex } = parseMonthKey(currentKey)
  return getMonthKey(new Date(year, monthIndex + offset, 1))
}

function formatMonth(
  monthKey: string,
  lang: Language,
  monthStyle: 'long' | 'short'
): string {
  const { date } = parseMonthKey(monthKey)
  const formatted = date.toLocaleDateString(getLocale(lang), {
    month: monthStyle,
    year: 'numeric',
  })
  return formatted.charAt(0).toUpperCase() + formatted.slice(1)
}

/**
 * Formats a localized long month label (e.g., "Noviembre de 2026" / "November 2026").
 */
export function formatMonthLabel(monthKey: string, lang: Language = 'es'): string {
  return formatMonth(monthKey, lang, 'long')
}

/**
 * Formats a localized short month label (e.g., "Nov 2026").
 */
export function formatShortMonthLabel(monthKey: string, lang: Language = 'es'): string {
  return formatMonth(monthKey, lang, 'short')
}

/**
 * Formats an ISO date string (YYYY-MM-DD) into a localized readable date.
 */
export function formatExpenseDate(isoDateStr: string, lang: Language = 'es'): string {
  // Use T12:00:00 to avoid timezone date shifts across GMT offsets
  const date = new Date(`${isoDateStr}T12:00:00`)
  return date.toLocaleDateString(getLocale(lang), { month: 'short', day: 'numeric' })
}

/**
 * Calculates days remaining in the month (for current month, days from today to month-end;
 * for past/future, total days in month).
 */
export function getDaysLeftInMonth(monthKeyStr: string): number {
  const now = new Date()
  if (monthKeyStr === getMonthKey(now)) {
    const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    return Math.max(1, lastDayOfMonth - now.getDate() + 1)
  }

  const { year, monthIndex } = parseMonthKey(monthKeyStr)
  return new Date(year, monthIndex + 1, 0).getDate()
}
