import type { ApiClient } from './api'
import { mockApi } from './mockAdapter'

// Swap here (or via VITE_API_MODE) for a real REST client implementing ApiClient.
export const api: ApiClient = import.meta.env.VITE_API_MODE === 'rest'
  ? (() => { throw new Error('REST adapter not implemented yet — see README') })()
  : mockApi
