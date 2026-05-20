export function getMonday(date) {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1)
  d.setDate(diff)
  d.setHours(0, 0, 0, 0)
  return d
}

export function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

export function formatDate(date, format = 'short') {
  if (format === 'day') return date.toLocaleDateString('en-GB', { day: 'numeric' })
  if (format === 'weekday') return date.toLocaleDateString('en-GB', { weekday: 'short' })
  if (format === 'full') return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  if (format === 'range') return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

export function getWeekDates(weekStart) {
  return Array.from({ length: 5 }, (_, i) => addDays(weekStart, i))
}

export function getWeekNumber(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7)
}

export function isCurrentWeek(weekStart) {
  const monday = getMonday(new Date())
  return weekStart.getTime() === monday.getTime()
}

export function weekKey(weekStart) {
  return weekStart.toISOString().slice(0, 10)
}
