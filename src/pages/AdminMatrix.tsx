import { useEffect, useMemo, useState } from 'react'
import { api } from '../api/client'
import type { Ministry, Schedule } from '../api/types'
import { Avatar } from '../components/Avatar'
import { StatusBadge, StatusLegend } from '../components/StatusBadge'
import { formatDate } from '../format'

/** Matriz do admin: datas nas colunas, funções nas linhas, por ministério. */
export function AdminMatrix() {
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [ministries, setMinistries] = useState<Ministry[]>([])
  const [ministryId, setMinistryId] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.schedules(), api.ministries()])
      .then(([s, m]) => { setSchedules(s); setMinistries(m); setMinistryId(m[0]?.id ?? '') })
      .catch(() => setError('Não foi possível carregar as escalas.'))
  }, [])

  const visible = useMemo(() => schedules.filter(s => !ministryId || s.ministryId === ministryId), [schedules, ministryId])
  const roles = useMemo(() => [...new Set(visible.flatMap(s => s.assignments.map(a => a.role)))], [visible])

  return (
    <section>
      <h2>Escalas por ministério</h2>
      <StatusLegend />
      {error && <p role="alert" className="error">{error}</p>}
      <label className="filter">Ministério
        <select value={ministryId} onChange={e => setMinistryId(e.target.value)}>
          {ministries.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </label>
      <div className="matrix-wrap">
        <table className="matrix">
          <thead><tr><th scope="col">Função</th>{visible.map(s => (
            <th key={s.id} scope="col">{formatDate(s.startsAt)}<br /><small>{s.title}{s.published ? '' : ' (rascunho)'}</small></th>
          ))}</tr></thead>
          <tbody>
            {roles.map(role => (
              <tr key={role}><th scope="row">{role}</th>{visible.map(s => {
                const a = s.assignments.find(x => x.role === role)
                return <td key={s.id}>{a ? (
                  <span className="cell"><Avatar name={a.memberName} /> {a.memberName ?? 'Sem pessoa'} <StatusBadge status={a.status} /></span>
                ) : '—'}</td>
              })}</tr>
            ))}
          </tbody>
        </table>
      </div>
      {visible.length === 0 && <p>Nenhuma escala neste ministério ainda.</p>}
      <p className="hint">Para escalar ou trocar uma pessoa, use os seletores nas telas de cadastro/escala — tudo funciona sem arrastar.</p>
    </section>
  )
}
