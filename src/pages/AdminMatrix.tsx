import { useEffect, useMemo, useState } from 'react'
import { api } from '../api/client'
import type { Member, Ministry, Schedule } from '../api/types'
import { Avatar } from '../components/Avatar'
import { StatusBadge, StatusLegend } from '../components/StatusBadge'
import { formatDate, formatDateTime } from '../format'

const localInput = (iso: string) => {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Matriz do admin + montar escala: criar, editar, inativar e escalar pessoas. */
export function AdminMatrix() {
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [ministries, setMinistries] = useState<Ministry[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [ministryId, setMinistryId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState({ date: '', eventName: '', ministryId: '', notes: '' })
  const [editing, setEditing] = useState<Schedule | null>(null)
  const [assign, setAssign] = useState<Record<string, { memberIds: string[]; role: string; observation: string }>>({})

  const load = () => Promise.all([api.schedules(), api.ministries(), api.members()])
    .then(([s, m, mb]) => {
      setSchedules(s); setMinistries(m); setMembers(mb)
      setMinistryId(prev => prev || m[0]?.id || '')
      setForm(f => ({ ...f, ministryId: f.ministryId || m[0]?.id || '' }))
    })
    .catch((e: Error) => setError(e.message))
  useEffect(() => { load() }, [])

  async function act(fn: () => Promise<void>, ok: string) {
    setError(''); setNotice('')
    try { await fn(); setNotice(ok); await load() }
    catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível concluir agora.') }
  }

  const visible = useMemo(
    () => schedules.filter(s => !ministryId || s.ministryId === ministryId), [schedules, ministryId])
  const roles = useMemo(
    () => [...new Set(visible.flatMap(s => s.assignments.map(a => a.role)))], [visible])
  const assignOf = (id: string) => assign[id] ?? { memberIds: [], role: '', observation: '' }
  const setAssignOf = (id: string, v: Partial<{ memberIds: string[]; role: string; observation: string }>) =>
    setAssign(a => ({ ...a, [id]: { ...assignOf(id), ...v } }))

  return (
    <section>
      <h2>Escalas por ministério</h2>
      <StatusLegend />
      {error && <p role="alert" className="error">{error}</p>}
      {notice && <p role="status" className="notice">{notice}</p>}

      <h3>{editing ? 'Editar escala' : 'Montar nova escala'}</h3>
      <form className="inline-form" onSubmit={e => {
        e.preventDefault()
        const date = new Date(form.date).toISOString()
        void act(async () => {
          if (editing) await api.editSchedule(editing.id, date, form.eventName.trim())
          else await api.createSchedule({
            date, eventName: form.eventName.trim(), ministryId: form.ministryId,
            notes: form.notes || undefined,
          })
          setEditing(null); setForm({ date: '', eventName: '', ministryId: form.ministryId, notes: '' })
        }, editing ? 'Escala atualizada.' : 'Escala criada. Agora escale as pessoas abaixo.')
      }}>
        <label>Data e hora
          <input type="datetime-local" value={form.date} required
            onChange={e => setForm({ ...form, date: e.target.value })} /></label>
        <label>Evento
          <input value={form.eventName} required minLength={4} maxLength={30}
            placeholder="Culto de domingo"
            onChange={e => setForm({ ...form, eventName: e.target.value })} /></label>
        <label>Ministério
          <select value={form.ministryId} required disabled={Boolean(editing)}
            onChange={e => setForm({ ...form, ministryId: e.target.value })}>
            <option value="">Escolha</option>
            {ministries.filter(m => m.active).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select></label>
        {!editing && <label>Observações (opcional)
          <input value={form.notes} maxLength={255}
            onChange={e => setForm({ ...form, notes: e.target.value })} /></label>}
        <button className="primary">{editing ? 'Salvar escala' : 'Criar escala'}</button>
        {editing && <button type="button" onClick={() => {
          setEditing(null); setForm({ date: '', eventName: '', ministryId, notes: '' })
        }}>Cancelar edição</button>}
      </form>
      {ministries.length === 0 && (
        <p className="hint">Cadastre um ministério na tela de Cadastros antes de montar a escala.</p>)}

      <label className="filter">Ministério da matriz
        <select value={ministryId} onChange={e => setMinistryId(e.target.value)}>
          {ministries.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </label>
      <div className="matrix-wrap">
        <table className="matrix">
          <thead><tr><th scope="col">Função</th>{visible.map(s => (
            <th key={s.id} scope="col">{formatDate(s.startsAt)}<br /><small>{s.title}</small></th>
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

      <h3>Escalas e pessoas</h3>
      {visible.map(s => (
        <article key={s.id} className="card">
          <h4>{s.title} — {s.ministryName}</h4>
          <p>{formatDateTime(s.startsAt)}{s.notes ? ` · ${s.notes}` : ''}</p>
          <div className="actions">
            <button onClick={() => {
              setEditing(s)
              setForm({ date: localInput(s.startsAt), eventName: s.title, ministryId: s.ministryId, notes: s.notes ?? '' })
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}>Editar escala</button>
            <button className="danger" onClick={() => {
              if (window.confirm(`Inativar a escala "${s.title}"?`)) {
                void act(() => api.inactivateSchedule(s.id), 'Escala inativada.')
              }
            }}>Inativar escala</button>
          </div>
          <ul className="plain">
            {s.assignments.map(a => (
              <li key={`${s.id}-${a.memberId}`} className="row">
                <span><Avatar name={a.memberName} /> <strong>{a.memberName}</strong> — {a.role}</span>
                <StatusBadge status={a.status} />
                <span className="actions">
                  <button onClick={() => {
                    const role = window.prompt('Nova função:', a.role)
                    if (role === null) return
                    const observation = window.prompt('Observação (opcional):', a.declineReason ?? '') ?? undefined
                    void act(
                      () => api.editScheduleMember(s.id, a.memberId!, role.trim() || a.role, observation),
                      'Função atualizada.')
                  }}>Trocar função</button>
                  <button onClick={() => void act(
                    () => api.editScheduleMember(
                      s.id, a.memberId!, a.role, a.declineReason, a.status !== 'confirmed'),
                    'Confirmação atualizada.')}>
                    {a.status === 'confirmed' ? 'Marcar aguardando' : 'Marcar confirmado'}
                  </button>
                  <button className="danger" onClick={() => {
                    if (window.confirm(`Remover ${a.memberName} desta escala?`)) {
                      void act(() => api.removeScheduleMember(s.id, a.memberId!), 'Pessoa removida da escala.')
                    }
                  }}>Remover</button>
                </span>
              </li>
            ))}
          </ul>
          {s.assignments.length === 0 && <p className="hint">Ninguém escalado ainda.</p>}
          <form className="inline-form" onSubmit={e => {
            e.preventDefault()
            const v = assignOf(s.id)
            if (v.memberIds.length === 0) { setError('Escolha pelo menos uma pessoa para escalar.'); return }
            void act(async () => {
              await api.addScheduleMembers(s.id, v.memberIds, v.role.trim(), v.observation || undefined)
              setAssignOf(s.id, { memberIds: [], role: '', observation: '' })
            }, 'Pessoas escaladas.')
          }}>
            <fieldset>
              <legend>Pessoas</legend>
              {members.filter(m => m.active && !s.assignments.some(a => a.memberId === m.id)).map(m => (
                <label key={m.id} className="check">
                  <input type="checkbox" checked={assignOf(s.id).memberIds.includes(m.id)}
                    onChange={e => setAssignOf(s.id, {
                      memberIds: e.target.checked
                        ? [...assignOf(s.id).memberIds, m.id]
                        : assignOf(s.id).memberIds.filter(id => id !== m.id),
                    })} />
                  {m.name}
                </label>
              ))}
            </fieldset>
            <label>Função
              <input value={assignOf(s.id).role} required maxLength={30} placeholder="Vocal"
                list={`roles-${s.id}`}
                onChange={e => setAssignOf(s.id, { role: e.target.value })} />
              <datalist id={`roles-${s.id}`}>
                {(ministries.find(m => m.id === s.ministryId)?.roles ?? []).map(r => (
                  <option key={r} value={r} />))}
              </datalist>
            </label>
            <label>Observação (opcional)
              <input value={assignOf(s.id).observation} maxLength={255}
                onChange={e => setAssignOf(s.id, { observation: e.target.value })} /></label>
            <button className="primary">Escalar pessoas</button>
          </form>
        </article>
      ))}
    </section>
  )
}
