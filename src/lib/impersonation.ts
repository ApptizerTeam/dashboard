export interface ImpersonationState {
  sessionId: string
  restaurantId: string
  restaurantName: string
  restaurantCode: string | null
  startedAt: string
}

const STORAGE_KEY = 'impersonation'

export function loadImpersonation(): ImpersonationState | null {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as ImpersonationState
  } catch {
    localStorage.removeItem(STORAGE_KEY)
    return null
  }
}

export function saveImpersonation(state: ImpersonationState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function clearImpersonation(): void {
  localStorage.removeItem(STORAGE_KEY)
}
