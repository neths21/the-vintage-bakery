// Pure staff rules, shared by the mock adapter and unit-tested.
import type { User } from '../types'

/** The app must always keep at least one active owner, or nobody can manage staff. */
export const hasActiveOwner = (users: User[]) => users.some((u) => u.role === 'owner' && u.active)
