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
