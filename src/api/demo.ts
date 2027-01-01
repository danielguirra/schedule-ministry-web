import type {
  Blockout, EditUserInput, Member, MemberInput, Ministry, MinistryInput,
  Paged, Schedule, ScheduleInput, User, UserInput,
} from './types'

/** Dados locais só para demonstração das telas (VITE_DEMO_MODE=true). */
const day = (offset: number, hour = 18) => {
  const d = new Date(); d.setDate(d.getDate() + offset); d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}
let members: Member[] = [
  { id: 'm1', name: 'Ana Souza', role: 'Voluntária', ministryRole: 'Vocal', active: true },
  { id: 'm2', name: 'Bruno Lima', ministryRole: 'Violão', active: true },
  { id: 'm3', name: 'Carla Mendes', ministryRole: 'Apoio', active: true },
  { id: 'm4', name: 'Diego Rocha', ministryRole: 'Teclado', active: true },
]
let ministries: Ministry[] = [
  { id: 'min1', name: 'Louvor', roles: ['Vocal', 'Violão', 'Teclado', 'Bateria'], coordinatorIds: ['m1'], active: true },
  { id: 'min2', name: 'Recepção', roles: ['Porta', 'Apoio'], coordinatorIds: ['m3'], active: true },
]
let schedules: Schedule[] = [
  { id: 's1', ministryId: 'min1', ministryName: 'Louvor', title: 'Culto de domingo', startsAt: day(3), published: true,
    assignments: [
      { id: 's1', scheduleId: 's1', memberId: 'm1', memberName: 'Ana Souza', role: 'Vocal', status: 'pending' },
      { id: 's1', scheduleId: 's1', memberId: 'm2', memberName: 'Bruno Lima', role: 'Violão', status: 'confirmed' },
    ] },
  { id: 's2', ministryId: 'min2', ministryName: 'Recepção', title: 'Culto de quarta', startsAt: day(6, 19), published: true,
    assignments: [
      { id: 's2', scheduleId: 's2', memberId: 'm1', memberName: 'Ana Souza', role: 'Porta', status: 'pending' },
      { id: 's2', scheduleId: 's2', memberId: 'm3', memberName: 'Carla Mendes', role: 'Apoio', status: 'declined', declineReason: 'Viagem' },
    ] },
]
let blockouts: Blockout[] = [{ id: 'b1', date: day(14).slice(0, 10), reason: 'Compromisso familiar' }]
let users: User[] = [
  { id: 'u1', name: 'Administrador', username: 'admin', role: 'admin' },
  { id: 'u2', name: 'Ana Souza', username: 'ana', role: 'member', memberId: 'm1' },
]
const ok = <T,>(v: T) => Promise.resolve(structuredClone(v))
const page = <T,>(items: T[], p: number, size: number): Paged<T> => ({
  items: structuredClone(items.slice((p - 1) * size, p * size)),
  total: items.length, page: p, pageSize: size,
})
const ministryName = (id: string) => ministries.find(m => m.id === id)?.name ?? ''
const memberName = (id: string) => members.find(m => m.id === id)?.name ?? ''

export const demo = {
  login: (username: string): Promise<User> => ok(
    username.toLowerCase().includes('admin')
      ? { id: 'u1', name: 'Administrador', username, role: 'admin' }
      : { id: 'u2', name: 'Ana Souza', username, role: 'member', memberId: 'm1' }),
  createUser: (input: UserInput) => {
    const u: User = { id: crypto.randomUUID(), name: input.name, username: input.userName, role: input.role, memberId: input.memberId }
    users = [...users, u]; return ok(u.id)
  },
  editUser: (input: EditUserInput) => {
    users = users.map(u => u.id === input.id ? {
      ...u, name: input.name ?? u.name, username: input.userName ?? u.username,
      role: input.role ?? u.role, memberId: input.memberId ?? u.memberId,
    } : u)
    return ok(undefined)
  },
  inactivateUser: (id: string) => { users = users.filter(u => u.id !== id); return ok(undefined) },
  members: () => ok(members),
  membersPaged: (p: number, size: number) => ok(page(members, p, size)),
  member: (id: string) => ok(members.find(m => m.id === id) as Member),
  createMember: (input: MemberInput) => {
    const m: Member = { id: crypto.randomUUID(), ...input, active: true }
    members = [...members, m]; return ok(m)
  },
  editMember: (id: string, input: MemberInput) => {
    members = members.map(m => m.id === id ? { ...m, ...input } : m); return ok(undefined)
  },
  inactivateMember: (id: string) => {
    members = members.map(m => m.id === id ? { ...m, active: false } : m); return ok(undefined)
  },
  deleteMember: (id: string) => { members = members.filter(m => m.id !== id); return ok(undefined) },
  ministries: () => ok(ministries),
  ministriesPaged: (p: number, size: number) => ok(page(ministries, p, size)),
  ministry: (id: string) => ok(ministries.find(m => m.id === id) as Ministry),
  createMinistry: (input: MinistryInput) => {
    const m: Ministry = { id: crypto.randomUUID(), ...input, description: input.roles.join(', '), active: true }
    ministries = [...ministries, m]; return ok(m)
  },
  editMinistry: (id: string, input: MinistryInput) => {
    ministries = ministries.map(m => m.id === id
      ? { ...m, ...input, description: input.roles.join(', ') } : m)
    return ok(undefined)
  },
  inactivateMinistry: (id: string) => {
    ministries = ministries.map(m => m.id === id ? { ...m, active: false } : m); return ok(undefined)
  },
  deleteMinistry: (id: string) => { ministries = ministries.filter(m => m.id !== id); return ok(undefined) },
  schedules: () => ok(schedules),
  mySchedules: () => ok(schedules.filter(s => s.assignments.some(a => a.memberId === 'm1'))),
  createSchedule: (input: ScheduleInput) => {
    const s: Schedule = {
      id: crypto.randomUUID(), ministryId: input.ministryId, ministryName: ministryName(input.ministryId),
      title: input.eventName, startsAt: input.date, notes: input.notes, published: true, assignments: [],
    }
    schedules = [...schedules, s]; return ok(s.id)
  },
  editSchedule: (id: string, date: string, eventName: string) => {
    schedules = schedules.map(s => s.id === id ? { ...s, startsAt: date, title: eventName } : s)
    return ok(undefined)
  },
  inactivateSchedule: (id: string) => { schedules = schedules.filter(s => s.id !== id); return ok(undefined) },
  addScheduleMembers: (scheduleId: string, memberIds: string[], role: string, observation?: string) => {
    schedules = schedules.map(s => s.id === scheduleId ? {
      ...s,
      assignments: [...s.assignments, ...memberIds
        .filter(id => !s.assignments.some(a => a.memberId === id))
        .map(id => ({
          id: scheduleId, scheduleId, memberId: id, memberName: memberName(id),
          role, status: 'pending' as const, declineReason: observation,
        }))],
    } : s)
    return ok(undefined)
  },
  editScheduleMember: (scheduleId: string, memberId: string, role: string, observation?: string, confirmed?: boolean) => {
    schedules = schedules.map(s => s.id === scheduleId ? {
      ...s,
      assignments: s.assignments.map(a => a.memberId === memberId
        ? { ...a, role, declineReason: observation, status: confirmed === undefined ? a.status : confirmed ? 'confirmed' as const : 'pending' as const }
        : a),
    } : s)
    return ok(undefined)
  },
  removeScheduleMember: (scheduleId: string, memberId: string) => {
    schedules = schedules.map(s => s.id === scheduleId
      ? { ...s, assignments: s.assignments.filter(a => a.memberId !== memberId) } : s)
    return ok(undefined)
  },
  setAssignmentStatus: (id: string, status: 'confirmed' | 'declined', declineReason?: string) => {
    schedules = schedules.map(s => ({
      ...s,
      assignments: s.assignments.map(a => a.scheduleId === id && a.memberId === 'm1'
        ? { ...a, status, declineReason } : a),
    }))
    return ok(undefined)
  },
  blockouts: () => ok(blockouts),
  addBlockout: (date: string, reason?: string) => {
    const b = { id: crypto.randomUUID(), date, reason }; blockouts = [...blockouts, b]; return ok(b)
  },
  removeBlockout: (id: string) => { blockouts = blockouts.filter(b => b.id !== id); return ok(undefined) },
}
