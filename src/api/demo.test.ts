import { describe, expect, it } from 'vitest'
import { demo } from './demo'

describe('dados de demonstração', () => {
  it('login admin e membro têm papéis distintos', async () => {
    expect((await demo.login('admin')).role).toBe('admin')
    expect((await demo.login('ana')).role).toBe('member')
  })
  it('minhas escalas só trazem atribuições do membro', async () => {
    const mine = await demo.mySchedules()
    expect(mine.length).toBeGreaterThan(0)
    expect(mine.every(s => s.assignments.some(a => a.memberId === 'm1'))).toBe(true)
  })
  it('confirmar presença muda o status', async () => {
    await demo.setAssignmentStatus('s1', 'confirmed')
    const all = await demo.schedules()
    expect(all[0].assignments.find(a => a.memberId === 'm1')?.status).toBe('confirmed')
  })
  it('bloqueio de data entra e sai', async () => {
    const b = await demo.addBlockout('2027-01-10', 'Viagem')
    expect((await demo.blockouts()).some(x => x.id === b.id)).toBe(true)
    await demo.removeBlockout(b.id)
    expect((await demo.blockouts()).some(x => x.id === b.id)).toBe(false)
  })
})

describe('funções administrativas de demonstração', () => {
  it('cria, edita e inativa usuário', async () => {
    const id = await demo.createUser({
      name: 'Teste', userName: 'teste', password: 'senha123', role: 'member', memberId: 'm2',
    })
    await demo.editUser({ id, name: 'Teste Editado', role: 'admin' })
    await demo.inactivateUser(id)
    expect(id).toBeTruthy()
  })
  it('membro e ministério têm detalhe, edição, inativação e exclusão', async () => {
    const m = await demo.createMember({ name: 'Novo Membro', ministryRole: 'Som' })
    expect((await demo.member(m.id)).name).toBe('Novo Membro')
    await demo.editMember(m.id, { name: 'Membro Editado' })
    await demo.inactivateMember(m.id)
    expect((await demo.member(m.id)).active).toBe(false)
    await demo.deleteMember(m.id)
    expect((await demo.members()).some(x => x.id === m.id)).toBe(false)

    const mi = await demo.createMinistry({ name: 'Mídia', roles: ['Som'], coordinatorIds: ['m1'] })
    expect((await demo.ministry(mi.id)).coordinatorIds).toEqual(['m1'])
    await demo.editMinistry(mi.id, { name: 'Mídia e Som', roles: ['Som', 'Projeção'], coordinatorIds: [] })
    await demo.inactivateMinistry(mi.id)
    expect((await demo.ministry(mi.id)).active).toBe(false)
    await demo.deleteMinistry(mi.id)
    expect((await demo.ministries()).some(x => x.id === mi.id)).toBe(false)
  })
  it('monta escala, escala, troca função, remove e inativa', async () => {
    const id = await demo.createSchedule({
      date: new Date().toISOString(), eventName: 'Culto de teste', ministryId: 'min1',
    })
    await demo.addScheduleMembers(id, ['m3'], 'Vocal')
    await demo.editScheduleMember(id, 'm3', 'Teclado', undefined, true)
    let schedule = (await demo.schedules()).find(s => s.id === id)
    expect(schedule?.assignments[0]).toMatchObject({ role: 'Teclado', status: 'confirmed' })
    await demo.editSchedule(id, new Date().toISOString(), 'Culto editado')
    await demo.removeScheduleMember(id, 'm3')
    schedule = (await demo.schedules()).find(s => s.id === id)
    expect(schedule?.title).toBe('Culto editado')
    expect(schedule?.assignments).toHaveLength(0)
    await demo.inactivateSchedule(id)
    expect((await demo.schedules()).some(s => s.id === id)).toBe(false)
  })
  it('paginação devolve total e fatia', async () => {
    const p = await demo.membersPaged(1, 2)
    expect(p.items).toHaveLength(2)
    expect(p.total).toBeGreaterThanOrEqual(4)
  })
})
