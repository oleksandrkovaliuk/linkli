export type SnoozeOption = { label: string; key: string; until: () => number }

function at(daysFromNow: number, hour: number): number {
  const date = new Date()
  date.setDate(date.getDate() + daysFromNow)
  date.setHours(hour, 0, 0, 0)
  return date.getTime()
}

function nextMonday(): number {
  const date = new Date()
  const days = (8 - date.getDay()) % 7 || 7
  return at(days, 9)
}

export const SNOOZE_OPTIONS: SnoozeOption[] = [
  { label: 'Later today', key: '1', until: () => Date.now() + 3 * 3_600_000 },
  { label: 'Tomorrow morning', key: '2', until: () => at(1, 9) },
  { label: 'Next week', key: '3', until: nextMonday },
  { label: 'In a month', key: '4', until: () => at(30, 9) },
]
