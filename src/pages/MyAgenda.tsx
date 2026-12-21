import { useEffect, useState } from 'react'
import { api, demoMode } from '../api/client'
import type { Blockout, Schedule } from '../api/types'
import { StatusBadge, StatusLegend } from '../components/StatusBadge'
import { formatDateTime } from '../format'

export function MyAgenda() {
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [blockouts, setBlockouts] = useState<Blockout[]>([])
  const [date, setDate] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  const load = () => Promise.all([api.mySchedules(), api.blockouts()])
    .then(([s, b]) => { setSchedules(s); setBlockouts(b) })
    .catch(() => setError('Não foi possível carregar suas escalas.'))
  useEffect(() => { load() }, [])

  async function respond(id: string, status: 'confirmed' | 'declined') {
    const declineReason = status === 'declined' ? window.prompt('Motivo (opcional):') ?? undefined : undefined
    await api.setAssignmentStatus(id, status, declineReason); load()
  }
  async function addBlockout(e: React.FormEvent) {
    e.preventDefault(); if (!date) return
    await api.addBlockout(date, reason || undefined); setDate(''); setReason(''); load()
  }
  return (
    <section>
      <h2>Minhas escalas</h2>
      <StatusLegend />
      {error && <p role="alert" className="error">{error}</p>}
      {schedules.length === 0 && <p>Nenhuma escala para você no momento.</p>}
      {schedules.map(s => (
        <article key={s.id} className="card">
          <h3>{s.title} — {s.ministryName}</h3>
          <p>{formatDateTime(s.startsAt)}</p>
          {s.assignments.map(a => (
            <div key={a.id} className="row">
              <span><strong>{a.role}</strong></span>
              <StatusBadge status={a.status} />
              {a.status === 'pending' && <>
                <button className="primary" onClick={() => respond(a.id, 'confirmed')}>Confirmar presença</button>
                <button onClick={() => respond(a.id, 'declined')}>Não posso neste dia</button>
              </>}
            </div>
          ))}
        </article>
      ))}
      {!demoMode && <p className="hint">Bloqueio de datas ainda não existe na API; por enquanto, avise o líder ou recuse a escala.</p>}
      {demoMode && <>
      <h2>Dias em que não posso servir</h2>
      <p>Bloqueie as datas indisponíveis para o líder não escalar você nesses dias.</p>
      <ul className="plain">
        {blockouts.map(b => (
          <li key={b.id} className="row">
            <span>{new Date(`${b.date}T12:00:00`).toLocaleDateString('pt-BR')}{b.reason ? ` — ${b.reason}` : ''}</span>
            <button onClick={async () => { await api.removeBlockout(b.id); load() }}>Remover bloqueio</button>
          </li>
        ))}
      </ul>
      <form onSubmit={addBlockout} className="inline-form">
        <label>Data<input type="date" value={date} onChange={e => setDate(e.target.value)} required /></label>
        <label>Motivo (opcional)<input value={reason} onChange={e => setReason(e.target.value)} /></label>
        <button className="primary">Bloquear data</button>
      </form>
      </>}
    </section>
  )
}
