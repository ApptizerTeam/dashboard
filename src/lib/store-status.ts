/** Converte "HH:MM" ou "HH:MM:SS" em minutos desde 00:00. */
function toMinutes(time: string): number {
  const [h, m] = time.slice(0, 5).split(':').map(Number)
  return h * 60 + m
}

/**
 * Verifica se a loja está aberta agora, com base no horário presencial.
 * Assume horário no mesmo dia (abertura < fechamento).
 */
export function isStoreOpen(
  openTime: string,
  closeTime: string,
  now: Date = new Date()
): boolean {
  const current = now.getHours() * 60 + now.getMinutes()
  const open = toMinutes(openTime)
  const close = toMinutes(closeTime)
  if (Number.isNaN(open) || Number.isNaN(close)) return false
  return current >= open && current < close
}

export interface DaySchedule {
  weekday: number
  is_closed: boolean
  open_time: string
  close_time: string
}

/** Usa o dia da semana atual (0=Dom … 6=Sáb) para decidir se a loja está aberta. */
export function isStoreOpenToday(
  days: DaySchedule[],
  now: Date = new Date()
): boolean {
  const today = days.find((day) => day.weekday === now.getDay())
  if (!today || today.is_closed) return false
  return isStoreOpen(today.open_time, today.close_time, now)
}
