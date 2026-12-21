import type { Blockout, Member, Ministry, Schedule, User } from './types'

/** Dados locais só para demonstração das telas (VITE_DEMO_MODE=true). */
const day = (offset: number, hour = 18) => {
  const d = new Date(); d.setDate(d.getDate() + offset); d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}
let members: Member[] = [
  { id: 'm1', name: 'Ana Souza', active: true }, { id: 'm2', name: 'Bruno Lima', active: true },
  { id: 'm3', name: 'Carla Mendes', active: true }, { id: 'm4', name: 'Diego Rocha', active: true },
]
let ministries: Ministry[] = [
  { id: 'min1', name: 'Louvor', roles: ['Vocal', 'Violão', 'Teclado', 'Bateria'], active: true },
  { id: 'min2', name: 'Recepção', roles: ['Porta', 'Apoio'], active: true },
]
let schedules: Schedule[] = [
  { id: 's1', ministryId: 'min1', ministryName: 'Louvor', title: 'Culto de domingo', startsAt: day(3), published: true,
    assignments: [
      { id: 'a1', scheduleId: 's1', memberId: 'm1', memberName: 'Ana Souza', role: 'Vocal', status: 'pending' },
      { id: 'a2', scheduleId: 's1', memberId: 'm2', memberName: 'Bruno Lima', role: 'Violão', status: 'confirmed' },
      { id: 'a3', scheduleId: 's1', role: 'Bateria', status: 'open' },
    ] },
  { id: 's2', ministryId: 'min2', ministryName: 'Recepção', title: 'Culto de quarta', startsAt: day(6, 19), published: true,
    assignments: [
      { id: 'a4', scheduleId: 's2', memberId: 'm1', memberName: 'Ana Souza', role: 'Porta', status: 'pending' },
      { id: 'a5', scheduleId: 's2', memberId: 'm3', memberName: 'Carla Mendes', role: 'Apoio', status: 'declined', declineReason: 'Viagem' },
    ] },
  { id: 's3', ministryId: 'min1', ministryName: 'Louvor', title: 'Culto de domingo', startsAt: day(10), published: false,
    assignments: [
      { id: 'a6', scheduleId: 's3', memberId: 'm4', memberName: 'Diego Rocha', role: 'Teclado', status: 'pending' },
    ] },
]
let blockouts: Blockout[] = [{ id: 'b1', date: day(14).slice(0, 10), reason: 'Compromisso familiar' }]
const ok = <T,>(v: T) => Promise.resolve(structuredClone(v))

export const demo = {
  login: (username: string): Promise<User> => ok(
    username.toLowerCase().includes('admin')
      ? { id: 'u1', name: 'Administrador', username, role: 'admin' }
      : { id: 'u2', name: 'Ana Souza', username, role: 'member', memberId: 'm1' }),
  members: () => ok(members),
  createMember: (name: string, email?: string) => { const m = { id: crypto.randomUUID(), name, email, active: true }; members = [...members, m]; return ok(m) },
  ministries: () => ok(ministries),
  createMinistry: (name: string, roles: string[]) => { const m = { id: crypto.randomUUID(), name, roles, active: true }; ministries = [...ministries, m]; return ok(m) },
  schedules: () => ok(schedules),
  mySchedules: () => ok(schedules.filter(s => s.assignments.some(a => a.memberId === 'm1'))),
  setAssignmentStatus: (id: string, status: 'confirmed' | 'declined', declineReason?: string) => {
    schedules = schedules.map(s => ({ ...s, assignments: s.assignments.map(a => a.id === id ? { ...a, status, declineReason } : a) }))
    return ok(undefined)
  },
  blockouts: () => ok(blockouts),
  addBlockout: (date: string, reason?: string) => { const b = { id: crypto.randomUUID(), date, reason }; blockouts = [...blockouts, b]; return ok(b) },
  removeBlockout: (id: string) => { blockouts = blockouts.filter(b => b.id !== id); return ok(undefined) },
}
