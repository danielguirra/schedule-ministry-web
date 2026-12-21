import type { Blockout, Member, Ministry, Schedule, User } from './types'
import { demo } from './demo'

/**
 * Camada de API tipada do painel.
 *
 * Contrato esperado da API schedule-ministry (issue #6 daquele repositório):
 *   POST   /api/auth/login                 { username, password } -> { token, user }
 *   GET    /api/auth/me                    -> user
 *   GET    /api/members                    -> Member[]        (admin)
 *   POST   /api/members                    -> Member          (admin)
 *   GET    /api/ministries                 -> Ministry[]
 *   POST   /api/ministries                 -> Ministry        (admin)
 *   GET    /api/schedules?from&to          -> Schedule[]
 *   GET    /api/schedules/mine             -> Schedule[]      (membro escalável)
 *   POST   /api/schedules                  -> Schedule        (admin)
 *   POST   /api/schedules/:id/assignments  { memberId, role } (admin)
 *   PATCH  /api/assignments/:id            { status, declineReason? }
 *   GET    /api/members/me/blockouts       -> Blockout[]
 *   POST   /api/members/me/blockouts       { date, reason? }
 *   DELETE /api/members/me/blockouts/:id
 *
 * Enquanto a API não fecha esse contrato, VITE_DEMO_MODE=true usa dados
 * locais de demonstração. Ao integrar, ajuste apenas este arquivo.
 */
const baseUrl = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
export const demoMode = import.meta.env.VITE_DEMO_MODE === 'true'

let token: string | null = localStorage.getItem('sm-token')

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  })
  if (!res.ok) throw new Error(`A API respondeu ${res.status}. Tente novamente.`)
  return res.status === 204 ? (undefined as T) : res.json()
}

export const api = {
  async login(username: string, password: string): Promise<User> {
    if (demoMode) { token = 'demo'; return demo.login(username) }
    const data = await request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST', body: JSON.stringify({ username, password }),
    })
    token = data.token
    localStorage.setItem('sm-token', token)
    return data.user
  },
  logout() { token = null; localStorage.removeItem('sm-token') },
  hasSession: () => demoMode || Boolean(token),
  members: () => demoMode ? demo.members() : request<Member[]>('/api/members'),
  createMember: (name: string, email?: string) => demoMode
    ? demo.createMember(name, email)
    : request<Member>('/api/members', { method: 'POST', body: JSON.stringify({ name, email }) }),
  ministries: () => demoMode ? demo.ministries() : request<Ministry[]>('/api/ministries'),
  createMinistry: (name: string, roles: string[]) => demoMode
    ? demo.createMinistry(name, roles)
    : request<Ministry>('/api/ministries', { method: 'POST', body: JSON.stringify({ name, roles }) }),
  schedules: () => demoMode ? demo.schedules() : request<Schedule[]>('/api/schedules'),
  mySchedules: () => demoMode ? demo.mySchedules() : request<Schedule[]>('/api/schedules/mine'),
  setAssignmentStatus: (id: string, status: 'confirmed' | 'declined', declineReason?: string) => demoMode
    ? demo.setAssignmentStatus(id, status, declineReason)
    : request<void>(`/api/assignments/${id}`, { method: 'PATCH', body: JSON.stringify({ status, declineReason }) }),
  blockouts: () => demoMode ? demo.blockouts() : request<Blockout[]>('/api/members/me/blockouts'),
  addBlockout: (date: string, reason?: string) => demoMode
    ? demo.addBlockout(date, reason)
    : request<Blockout>('/api/members/me/blockouts', { method: 'POST', body: JSON.stringify({ date, reason }) }),
  removeBlockout: (id: string) => demoMode
    ? demo.removeBlockout(id)
    : request<void>(`/api/members/me/blockouts/${id}`, { method: 'DELETE' }),
}
