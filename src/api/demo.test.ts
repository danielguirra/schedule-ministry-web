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
    await demo.setAssignmentStatus('a1', 'confirmed')
    const all = await demo.schedules()
    expect(all[0].assignments.find(a => a.id === 'a1')?.status).toBe('confirmed')
  })
  it('bloqueio de data entra e sai', async () => {
    const b = await demo.addBlockout('2027-01-10', 'Viagem')
    expect((await demo.blockouts()).some(x => x.id === b.id)).toBe(true)
    await demo.removeBlockout(b.id)
    expect((await demo.blockouts()).some(x => x.id === b.id)).toBe(false)
  })
})
