import type { User } from '@/services/auth'

/** Post-login / default home path by role. */
export function getHomePath(user?: Pick<User, 'role'> | null): string {
  if (user?.role === 'superadmin') return '/admin'
  return '/dashboard'
}
