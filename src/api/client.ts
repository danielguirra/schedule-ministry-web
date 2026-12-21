import type { Blockout, Member, Ministry, Role, Schedule, User } from './types'
import { demo } from './demo'

/**
 * Camada de API tipada do painel — contrato REAL da API schedule-ministry
 * (controllers em danielguirra/schedule-ministry):
 *   POST /api/user/login { userName, password } -> { token }
 *   GET  /api/user/me    -> { id, name, role, memberId }   (sem username)
 *   GET  /member?page&pageSize   -> { items, total, page, pageSize }
 *   POST /member { name, phone? } -> Member                (admin)
 *   GET  /ministry?page&pageSize -> { items, total, page, pageSize }
 *   POST /ministry { name, description?, coordinatorId: [] } (admin)
 *   GET  /schedule?from&to       -> ScheduleReadDto[]
 *   GET  /schedule/mine          -> ScheduleReadDto[]      (membro escalável)
 *   PUT  /schedule/member/confirm?scheduleId&confirmed=true|false
 *
 * Diferenças para o modelo da tela, resolvidas aqui:
 * - ScheduleReadDto.members[].confirmed é bool: true = confirmado,
 *   false = aguardando (a API ainda não distingue recusa de pendente;
 *   "Não posso neste dia" grava confirmed=false).
 * - Ministério não tem lista de funções (função é por atribuição na escala);
 *   as funções digitadas no cadastro vão para a descrição.
 * - Membro não tem e-mail; o segundo campo do cadastro é telefone.
 * - Bloqueio de datas (blockout) ainda não existe na API: fora do modo
 *   demonstração a seção fica oculta e as chamadas retornam vazio/erro claro.
 *
 * CORS: a API só libera origens configuradas em Cors__Origins__0 etc.
 * Ex.: Cors__Origins__0=http://localhost:5173
 */
const baseUrl = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
export const demoMode = import.meta.env.VITE_DEMO_MODE === 'true'

let token: string | null = localStorage.getItem('sm-token')

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init?.headers,
      },
    })
  } catch {
    throw new Error(`Sem conexão com a API em ${baseUrl || '(mesma origem)'}. Confira se ela está no ar e o CORS (Cors__Origins).`)
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`A API respondeu ${res.status}${detail ? `: ${detail.slice(0, 200)}` : ''}`)
  }
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}

interface ApiMember { id: string; name: string; phone?: string; active: boolean }
interface ApiMinistry { id: string; name: string; description?: string; active: boolean }
interface ApiScheduleMember { memberId: string; memberName: string; function: string; observation?: string; confirmed: boolean }
interface ApiSchedule {
  id: string; date: string; eventName: string; ministryId: string
  ministryName?: string; notes?: string; members: ApiScheduleMember[]
}
interface Paged<T> { items: T[]; total: number; page: number; pageSize: number }

const toSchedule = (s: ApiSchedule): Schedule => ({
  id: s.id,
  ministryId: s.ministryId,
  ministryName: s.ministryName ?? '',
  title: s.eventName,
  startsAt: s.date,
  published: true,
  assignments: s.members.map(m => ({
    // A confirmação na API é por escala+membro logado; o id carrega a escala.
    id: s.id,
    scheduleId: s.id,
    memberId: m.memberId,
    memberName: m.memberName,
    role: m.function,
    status: m.confirmed ? 'confirmed' : 'pending',
    declineReason: m.observation,
  })),
})

const range = () => {
  const from = new Date(); from.setDate(from.getDate() - 7)
  const to = new Date(); to.setDate(to.getDate() + 90)
  return `from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`
}

export const api = {
  async login(username: string, password: string): Promise<User> {
    if (demoMode) { token = 'demo'; return demo.login(username) }
    const data = await request<{ token: string }>('/api/user/login', {
      method: 'POST', body: JSON.stringify({ userName: username, password }),
    })
    token = data.token
    localStorage.setItem('sm-token', token)
    const me = await request<{ id: string; name: string; role: string; memberId?: string }>('/api/user/me')
    return {
      id: me.id,
      name: me.name,
      username,
      role: (me.role === 'admin' ? 'admin' : 'member') as Role,
      memberId: me.memberId ?? undefined,
    }
  },
  logout() { token = null; localStorage.removeItem('sm-token') },
  hasSession: () => demoMode || Boolean(token),
  members: async (): Promise<Member[]> => {
    if (demoMode) return demo.members()
    const page = await request<Paged<ApiMember>>('/member?page=1&pageSize=100')
    return page.items.map(m => ({ id: m.id, name: m.name, phone: m.phone ?? undefined, active: m.active }))
  },
  createMember: async (name: string, phone?: string): Promise<Member> => {
    if (demoMode) return demo.createMember(name, phone)
    const m = await request<ApiMember>('/member', {
      method: 'POST', body: JSON.stringify({ name, phone: phone || null }),
    })
    return { id: m.id, name: m.name, phone: m.phone ?? undefined, active: m.active }
  },
  ministries: async (): Promise<Ministry[]> => {
    if (demoMode) return demo.ministries()
    const page = await request<Paged<ApiMinistry>>('/ministry?page=1&pageSize=100')
    return page.items.map(m => ({
      id: m.id, name: m.name, active: m.active,
      roles: m.description ? m.description.split(',').map(r => r.trim()).filter(Boolean) : [],
    }))
  },
  createMinistry: async (name: string, roles: string[]): Promise<Ministry> => {
    if (demoMode) return demo.createMinistry(name, roles)
    const m = await request<ApiMinistry>('/ministry', {
      method: 'POST',
      body: JSON.stringify({ name, description: roles.join(', ') || null, coordinatorId: [] }),
    })
    return { id: m.id, name: m.name, roles, active: m.active }
  },
  schedules: async (): Promise<Schedule[]> => {
    if (demoMode) return demo.schedules()
    const list = await request<ApiSchedule[]>(`/schedule?${range()}`)
    return list.map(toSchedule)
  },
  mySchedules: async (): Promise<Schedule[]> => {
    if (demoMode) return demo.mySchedules()
    const list = await request<ApiSchedule[]>(`/schedule/mine?${range()}`)
    return list.map(toSchedule)
  },
  setAssignmentStatus: async (scheduleId: string, status: 'confirmed' | 'declined', declineReason?: string): Promise<void> => {
    if (demoMode) return demo.setAssignmentStatus(scheduleId, status, declineReason)
    await request<void>(`/schedule/member/confirm?scheduleId=${encodeURIComponent(scheduleId)}&confirmed=${status === 'confirmed'}`, { method: 'PUT' })
  },
  // Blockout ainda não existe na API real (só no modo demonstração).
  blockouts: (): Promise<Blockout[]> => demoMode ? demo.blockouts() : Promise.resolve([]),
  addBlockout: (date: string, reason?: string): Promise<Blockout> => demoMode
    ? demo.addBlockout(date, reason)
    : Promise.reject(new Error('Bloqueio de datas ainda não existe na API.')),
  removeBlockout: (id: string): Promise<void> => demoMode
    ? demo.removeBlockout(id)
    : Promise.reject(new Error('Bloqueio de datas ainda não existe na API.')),
}
