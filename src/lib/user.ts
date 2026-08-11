function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase()
}

// Prefer `name` from API; fall back to a readable email prefix.
export function getDisplayName(user?: { name?: string; email?: string } | null): string {
  if (user?.name) return capitalize(user.name.trim().split(/\s+/)[0])
  if (!user?.email) return 'Usuário'
  const part = user.email.split('@')[0].split(/[._-]/)[0].replace(/\d+/g, '')
  return part ? capitalize(part) : 'Usuário'
}

const MONTHS_PT = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

export function formatDateLongPt(date = new Date()): string {
  return `${date.getDate()} ${MONTHS_PT[date.getMonth()]} de ${date.getFullYear()}`
}
