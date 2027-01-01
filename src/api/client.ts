import type {
  Blockout, EditUserInput, Member, MemberInput, Ministry, MinistryInput, Paged,
  Role, Schedule, ScheduleInput, User, UserInput,
} from './types'
import { demo } from './demo'

/**
 * Camada de API tipada — contrato REAL da API schedule-ministry:
 *   POST /api/user/login { userName, password } -> { token }
 *   GET  /api/user/me -> { id, name, role, memberId }
 *   POST /api/user · PUT /api/user · DELETE /api/user/{id}/inactive (sem listagem na API)
 *   /member e /ministry: GET {id}, GET paginado, POST, PUT, DELETE {id} (inativa),
 *     DELETE delete/{id} (exclui)
 *   /schedule: GET ?from&to, GET mine, POST, PUT, DELETE ?scheduleId (inativa),
 *     POST member, PUT member, DELETE member?scheduleId&memberId,
 *     PUT member/confirm?scheduleId&confirmed
 *
 * confirmed=false significa aguardando (a API não distingue recusa de pendente).
 * Blockout ainda não existe na API: só no modo demonstração.
 * Erro para a pessoa usuária é sempre linguagem simples, sem detalhe técnico.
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
    throw new Error('Sistema fora do ar no momento. Tente novamente em alguns minutos.')
  }
  if (!res.ok) {
    console.error('Falha na chamada à API', path, res.status)
    throw new Error(res.status === 401 || res.status === 403
      ? 'Você não tem permissão para isso ou a sessão expirou. Entre de novo e tente outra vez.'
      : res.status === 404
        ? 'Não foi encontrado. Atualize a página e tente de novo.'
        : res.status === 409
          ? 'Já existe um cadastro assim. Confira os dados e tente de novo.'
          : 'Não foi possível concluir agora. Confira os dados e tente de novo.')
  }
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}
const send = (method: string, body?: unknown): RequestInit => ({
  method, body: body === undefined ? undefined : JSON.stringify(body),
})

interface ApiMember {
  id: string; name: string; role?: string; ministryRole?: string
  phone?: string; dateOfBirth?: string; active: boolean
}
interface ApiMinistry {
  id: string; name: string; description?: string; coordinatorsId?: string[]; active: boolean
}
interface ApiScheduleMember {
  memberId: string; memberName: string; function: string; observation?: string; confirmed: boolean
}
interface ApiSchedule {
  id: string; date: string; eventName: string; ministryId: string
  ministryName?: string; notes?: string; members: ApiScheduleMember[]
}
const toMember = (m: ApiMember): Member => ({
  id: m.id, name: m.name, role: m.role ?? undefined, ministryRole: m.ministryRole ?? undefined,
  phone: m.phone ?? undefined,
  dateOfBirth: m.dateOfBirth ? m.dateOfBirth.slice(0, 10) : undefined, active: m.active,
})
const toMinistry = (m: ApiMinistry): Ministry => ({
  id: m.id, name: m.name, description: m.description ?? undefined, active: m.active,
  coordinatorIds: m.coordinatorsId ?? [],
  roles: m.description ? m.description.split(',').map(r => r.trim()).filter(Boolean) : [],
})
const toSchedule = (s: ApiSchedule): Schedule => ({
  id: s.id, ministryId: s.ministryId, ministryName: s.ministryName ?? '',
  title: s.eventName, startsAt: s.date, notes: s.notes ?? undefined, published: true,
  assignments: s.members.map(m => ({
    id: s.id, scheduleId: s.id, memberId: m.memberId, memberName: m.memberName,
    role: m.function, status: m.confirmed ? 'confirmed' : 'pending', declineReason: m.observation,
  })),
})
const memberBody = (i: MemberInput) => ({
  name: i.name, role: i.role || null, ministryRole: i.ministryRole || null,
  phone: i.phone || null, dateOfBirth: i.dateOfBirth ? `${i.dateOfBirth}T12:00:00Z` : null,
})
const range = () => {
  const from = new Date(); from.setDate(from.getDate() - 30)
  const to = new Date(); to.setDate(to.getDate() + 180)
  return `from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`
}

export const api = {
  async login(username: string, password: string): Promise<User> {
    if (demoMode) { token = 'demo'; return demo.login(username) }
    const data = await request<{ token: string }>('/api/user/login', send('POST', { userName: username, password }))
    token = data.token
    localStorage.setItem('sm-token', token)
    const me = await request<{ id: string; name: string; role: string; memberId?: string }>('/api/user/me')
    return {
      id: me.id, name: me.name, username,
      role: (me.role === 'admin' ? 'admin' : 'member') as Role,
      memberId: me.memberId ?? undefined,
    }
  },
  logout() { token = null; localStorage.removeItem('sm-token') },
  hasSession: () => demoMode || Boolean(token),

  createUser: async (input: UserInput): Promise<string> => {
    if (demoMode) return demo.createUser(input)
    const r = await request<{ id: string }>('/api/user', send('POST', {
      name: input.name, userName: input.userName, password: input.password,
      role: input.role, memberId: input.memberId || null,
    }))
    return r.id
  },
  editUser: async (input: EditUserInput): Promise<void> => {
    if (demoMode) return demo.editUser(input)
    await request('/api/user', send('PUT', {
      id: input.id, name: input.name || null, userName: input.userName || null,
      role: input.role || null, memberId: input.memberId || null,
      password: input.password || null, newPassword: input.newPassword || null,
    }))
  },
  inactivateUser: async (id: string): Promise<void> => {
    if (demoMode) return demo.inactivateUser(id)
    await request(`/api/user/${encodeURIComponent(id)}/inactive`, send('DELETE'))
  },

  members: async (): Promise<Member[]> => (await api.membersPaged(1, 100)).items,
  membersPaged: async (page: number, pageSize: number): Promise<Paged<Member>> => {
    if (demoMode) return demo.membersPaged(page, pageSize)
    const p = await request<Paged<ApiMember>>(`/member?page=${page}&pageSize=${pageSize}`)
    return { ...p, items: p.items.map(toMember) }
  },
  member: async (id: string): Promise<Member> =>
    demoMode ? demo.member(id) : toMember(await request<ApiMember>(`/member/${encodeURIComponent(id)}`)),
  createMember: async (input: MemberInput): Promise<Member> => {
    if (demoMode) return demo.createMember(input)
    return toMember(await request<ApiMember>('/member', send('POST', memberBody(input))))
  },
  editMember: async (id: string, input: MemberInput): Promise<void> => {
    if (demoMode) return demo.editMember(id, input)
    await request('/member', send('PUT', { id, ...memberBody(input) }))
  },
  inactivateMember: async (id: string): Promise<void> => {
    if (demoMode) return demo.inactivateMember(id)
    await request(`/member/${encodeURIComponent(id)}`, send('DELETE'))
  },
  deleteMember: async (id: string): Promise<void> => {
    if (demoMode) return demo.deleteMember(id)
    await request(`/member/delete/${encodeURIComponent(id)}`, send('DELETE'))
  },

  ministries: async (): Promise<Ministry[]> => (await api.ministriesPaged(1, 100)).items,
  ministriesPaged: async (page: number, pageSize: number): Promise<Paged<Ministry>> => {
    if (demoMode) return demo.ministriesPaged(page, pageSize)
    const p = await request<Paged<ApiMinistry>>(`/ministry?page=${page}&pageSize=${pageSize}`)
    return { ...p, items: p.items.map(toMinistry) }
  },
  ministry: async (id: string): Promise<Ministry> =>
    demoMode ? demo.ministry(id) : toMinistry(await request<ApiMinistry>(`/ministry/${encodeURIComponent(id)}`)),
  createMinistry: async (input: MinistryInput): Promise<Ministry> => {
    if (demoMode) return demo.createMinistry(input)
    return toMinistry(await request<ApiMinistry>('/ministry', send('POST', {
      name: input.name, description: input.roles.join(', ') || null, coordinatorId: input.coordinatorIds,
    })))
  },
  editMinistry: async (id: string, input: MinistryInput): Promise<void> => {
    if (demoMode) return demo.editMinistry(id, input)
    await request('/ministry', send('PUT', {
      id, name: input.name, description: input.roles.join(', ') || null,
      coordinatorsId: input.coordinatorIds,
    }))
  },
  inactivateMinistry: async (id: string): Promise<void> => {
    if (demoMode) return demo.inactivateMinistry(id)
    await request(`/ministry/${encodeURIComponent(id)}`, send('DELETE'))
  },
  deleteMinistry: async (id: string): Promise<void> => {
    if (demoMode) return demo.deleteMinistry(id)
    await request(`/ministry/delete/${encodeURIComponent(id)}`, send('DELETE'))
  },

  schedules: async (): Promise<Schedule[]> => {
    if (demoMode) return demo.schedules()
    return (await request<ApiSchedule[]>(`/schedule?${range()}`)).map(toSchedule)
  },
  mySchedules: async (): Promise<Schedule[]> => {
    if (demoMode) return demo.mySchedules()
    return (await request<ApiSchedule[]>(`/schedule/mine?${range()}`)).map(toSchedule)
  },
  createSchedule: async (input: ScheduleInput): Promise<string> => {
    if (demoMode) return demo.createSchedule(input)
    const r = await request<{ id: string }>('/schedule', send('POST', {
      date: input.date, eventName: input.eventName, ministryId: input.ministryId, notes: input.notes || null,
    }))
    return r.id
  },
  editSchedule: async (id: string, date: string, eventName: string): Promise<void> => {
    if (demoMode) return demo.editSchedule(id, date, eventName)
    await request('/schedule', send('PUT', { scheduleId: id, date, eventName }))
  },
  inactivateSchedule: async (id: string): Promise<void> => {
    if (demoMode) return demo.inactivateSchedule(id)
    await request(`/schedule?scheduleId=${encodeURIComponent(id)}`, send('DELETE'))
  },
  addScheduleMembers: async (scheduleId: string, memberIds: string[], role: string, observation?: string): Promise<void> => {
    if (demoMode) return demo.addScheduleMembers(scheduleId, memberIds, role, observation)
    await request('/schedule/member', send('POST', {
      scheduleId, membersId: memberIds, function: role, observation: observation || null,
    }))
  },
  editScheduleMember: async (
    scheduleId: string, memberId: string, role: string, observation?: string, confirmed?: boolean,
  ): Promise<void> => {
    if (demoMode) return demo.editScheduleMember(scheduleId, memberId, role, observation, confirmed)
    await request('/schedule/member', send('PUT', {
      scheduleId, memberId, function: role, observation: observation || null, confirmed: confirmed ?? null,
    }))
  },
  removeScheduleMember: async (scheduleId: string, memberId: string): Promise<void> => {
    if (demoMode) return demo.removeScheduleMember(scheduleId, memberId)
    await request(
      `/schedule/member?scheduleId=${encodeURIComponent(scheduleId)}&memberId=${encodeURIComponent(memberId)}`,
      send('DELETE'))
  },
  setAssignmentStatus: async (scheduleId: string, status: 'confirmed' | 'declined', declineReason?: string): Promise<void> => {
    if (demoMode) return demo.setAssignmentStatus(scheduleId, status, declineReason)
    await request(
      `/schedule/member/confirm?scheduleId=${encodeURIComponent(scheduleId)}&confirmed=${status === 'confirmed'}`,
      send('PUT'))
  },

  blockouts: (): Promise<Blockout[]> => demoMode ? demo.blockouts() : Promise.resolve([]),
  addBlockout: (date: string, reason?: string): Promise<Blockout> => demoMode
    ? demo.addBlockout(date, reason)
    : Promise.reject(new Error('Bloqueio de datas ainda não existe no sistema. Avise a liderança.')),
  removeBlockout: (id: string): Promise<void> => demoMode
    ? demo.removeBlockout(id)
    : Promise.reject(new Error('Bloqueio de datas ainda não existe no sistema. Avise a liderança.')),
}
