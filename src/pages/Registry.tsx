import { useEffect, useMemo, useState } from 'react'
import { api } from '../api/client'
import type { Member, MemberInput, Ministry, MinistryInput } from '../api/types'
import { Avatar } from '../components/Avatar'

const PAGE_SIZE = 10
const emptyMember: MemberInput = { name: '', role: '', ministryRole: '', phone: '', dateOfBirth: '' }

function Pager({ page, total, onPage }: { page: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  if (pages <= 1) return null
  return (
    <div className="row" aria-label="Paginação">
      <button disabled={page <= 1} onClick={() => onPage(page - 1)}>Anterior</button>
      <span>Página {page} de {pages} ({total} itens)</span>
      <button disabled={page >= pages} onClick={() => onPage(page + 1)}>Próxima</button>
    </div>
  )
}

export function Registry() {
  const [members, setMembers] = useState<Member[]>([])
  const [ministries, setMinistries] = useState<Ministry[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [memberForm, setMemberForm] = useState<MemberInput>(emptyMember)
  const [editingMember, setEditingMember] = useState<string | null>(null)
  const [memberSearch, setMemberSearch] = useState('')
  const [memberPage, setMemberPage] = useState(1)
  const [ministryForm, setMinistryForm] = useState<MinistryInput>({ name: '', roles: [], coordinatorIds: [] })
  const [rolesText, setRolesText] = useState('')
  const [editingMinistry, setEditingMinistry] = useState<string | null>(null)
  const [ministrySearch, setMinistrySearch] = useState('')
  const [ministryPage, setMinistryPage] = useState(1)
  const [detail, setDetail] = useState('')

  const load = () => Promise.all([api.members(), api.ministries()])
    .then(([m, mi]) => { setMembers(m); setMinistries(mi) })
    .catch((e: Error) => setError(e.message))
  useEffect(() => { load() }, [])

  async function act(fn: () => Promise<void>, ok: string) {
    setError(''); setNotice('')
    try { await fn(); setNotice(ok); await load() }
    catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível concluir agora.') }
  }
  const confirmAct = (label: string, fn: () => Promise<void>, ok: string) => {
    if (window.confirm(label)) void act(fn, ok)
  }

  const filteredMembers = useMemo(() => members.filter(m =>
    m.name.toLowerCase().includes(memberSearch.trim().toLowerCase())), [members, memberSearch])
  const filteredMinistries = useMemo(() => ministries.filter(m =>
    m.name.toLowerCase().includes(ministrySearch.trim().toLowerCase())), [ministries, ministrySearch])
  const memberSlice = filteredMembers.slice((memberPage - 1) * PAGE_SIZE, memberPage * PAGE_SIZE)
  const ministrySlice = filteredMinistries.slice((ministryPage - 1) * PAGE_SIZE, ministryPage * PAGE_SIZE)

  return (
    <section>
      <h2>Cadastros</h2>
      {error && <p role="alert" className="error">{error}</p>}
      {notice && <p role="status" className="notice">{notice}</p>}
      {detail && <p className="card" role="status">{detail}</p>}

      <h3>Membros escaláveis</h3>
      <label className="filter">Buscar membro
        <input value={memberSearch} onChange={e => { setMemberSearch(e.target.value); setMemberPage(1) }}
          placeholder="Digite parte do nome" />
      </label>
      <ul className="plain">{memberSlice.map(m => (
        <li key={m.id} className="row card">
          <span><Avatar name={m.name} /> <strong>{m.name}</strong>
            {m.ministryRole ? ` — ${m.ministryRole}` : ''}{m.phone ? ` · ${m.phone}` : ''}
            {' '}· {m.active ? 'Ativo' : 'Inativo'}</span>
          <span className="actions">
            <button onClick={() => void act(async () => {
              const d = await api.member(m.id)
              setDetail(`Membro: ${d.name}${d.role ? `, função ${d.role}` : ''}` +
                `${d.ministryRole ? `, no ministério ${d.ministryRole}` : ''}` +
                `${d.dateOfBirth ? `, nascimento ${d.dateOfBirth}` : ''}, ${d.active ? 'ativo' : 'inativo'}.`)
            }, 'Detalhe carregado.')}>Detalhes</button>
            <button onClick={() => {
              setEditingMember(m.id)
              setMemberForm({
                name: m.name, role: m.role ?? '', ministryRole: m.ministryRole ?? '',
                phone: m.phone ?? '', dateOfBirth: m.dateOfBirth ?? '',
              })
            }}>Editar</button>
            {m.active && <button onClick={() => confirmAct(
              `Inativar ${m.name}?`, () => api.inactivateMember(m.id), 'Membro inativado.')}>Inativar</button>}
            <button className="danger" onClick={() => confirmAct(
              `Excluir ${m.name} de vez? Não dá para desfazer.`,
              () => api.deleteMember(m.id), 'Membro excluído.')}>Excluir</button>
          </span>
        </li>
      ))}</ul>
      {filteredMembers.length === 0 && <p>Nenhum membro encontrado.</p>}
      <Pager page={memberPage} total={filteredMembers.length} onPage={setMemberPage} />
      <form className="inline-form" onSubmit={e => {
        e.preventDefault()
        void act(async () => {
          if (editingMember) await api.editMember(editingMember, memberForm)
          else await api.createMember(memberForm)
          setEditingMember(null); setMemberForm(emptyMember)
        }, editingMember ? 'Membro atualizado.' : 'Membro cadastrado.')
      }}>
        <label>Nome do membro
          <input value={memberForm.name} required
            onChange={e => setMemberForm({ ...memberForm, name: e.target.value })} /></label>
        <label>Função (opcional)
          <input value={memberForm.role}
            onChange={e => setMemberForm({ ...memberForm, role: e.target.value })} /></label>
        <label>Função no ministério (opcional)
          <input value={memberForm.ministryRole}
            onChange={e => setMemberForm({ ...memberForm, ministryRole: e.target.value })} /></label>
        <label>Telefone (opcional)
          <input type="tel" value={memberForm.phone}
            onChange={e => setMemberForm({ ...memberForm, phone: e.target.value })} /></label>
        <label>Data de nascimento (opcional)
          <input type="date" value={memberForm.dateOfBirth}
            onChange={e => setMemberForm({ ...memberForm, dateOfBirth: e.target.value })} /></label>
        <button className="primary">{editingMember ? 'Salvar membro' : 'Cadastrar membro'}</button>
        {editingMember && <button type="button"
          onClick={() => { setEditingMember(null); setMemberForm(emptyMember) }}>Cancelar edição</button>}
      </form>

      <h3>Ministérios</h3>
      <label className="filter">Buscar ministério
        <input value={ministrySearch} onChange={e => { setMinistrySearch(e.target.value); setMinistryPage(1) }}
          placeholder="Digite parte do nome" />
      </label>
      <ul className="plain">{ministrySlice.map(m => (
        <li key={m.id} className="row card">
          <span><strong>{m.name}</strong>{m.roles.length ? ` — ${m.roles.join(', ')}` : ''}
            {' '}· {m.active ? 'Ativo' : 'Inativo'}
            {m.coordinatorIds.length
              ? ` · Coordenação: ${m.coordinatorIds.map(id => members.find(x => x.id === id)?.name ?? 'membro').join(', ')}`
              : ''}</span>
          <span className="actions">
            <button onClick={() => void act(async () => {
              const d = await api.ministry(m.id)
              setDetail(`Ministério: ${d.name}${d.roles.length ? `, funções ${d.roles.join(', ')}` : ''}, ` +
                `${d.coordinatorIds.length} na coordenação, ${d.active ? 'ativo' : 'inativo'}.`)
            }, 'Detalhe carregado.')}>Detalhes</button>
            <button onClick={() => {
              setEditingMinistry(m.id)
              setMinistryForm({ name: m.name, roles: m.roles, coordinatorIds: m.coordinatorIds })
              setRolesText(m.roles.join(', '))
            }}>Editar</button>
            {m.active && <button onClick={() => confirmAct(
              `Inativar o ministério ${m.name}?`,
              () => api.inactivateMinistry(m.id), 'Ministério inativado.')}>Inativar</button>}
            <button className="danger" onClick={() => confirmAct(
              `Excluir o ministério ${m.name} de vez? Não dá para desfazer.`,
              () => api.deleteMinistry(m.id), 'Ministério excluído.')}>Excluir</button>
          </span>
        </li>
      ))}</ul>
      {filteredMinistries.length === 0 && <p>Nenhum ministério encontrado.</p>}
      <Pager page={ministryPage} total={filteredMinistries.length} onPage={setMinistryPage} />
      <form className="inline-form" onSubmit={e => {
        e.preventDefault()
        const input: MinistryInput = {
          ...ministryForm,
          roles: rolesText.split(',').map(r => r.trim()).filter(Boolean),
        }
        void act(async () => {
          if (editingMinistry) await api.editMinistry(editingMinistry, input)
          else await api.createMinistry(input)
          setEditingMinistry(null)
          setMinistryForm({ name: '', roles: [], coordinatorIds: [] }); setRolesText('')
        }, editingMinistry ? 'Ministério atualizado.' : 'Ministério cadastrado.')
      }}>
        <label>Nome do ministério
          <input value={ministryForm.name} required
            onChange={e => setMinistryForm({ ...ministryForm, name: e.target.value })} /></label>
        <label>Funções (separadas por vírgula)
          <input value={rolesText} onChange={e => setRolesText(e.target.value)}
            placeholder="Vocal, Violão, Bateria" /></label>
        <fieldset>
          <legend>Coordenação (opcional)</legend>
          {members.filter(m => m.active).map(m => (
            <label key={m.id} className="check">
              <input type="checkbox" checked={ministryForm.coordinatorIds.includes(m.id)}
                onChange={e => setMinistryForm({
                  ...ministryForm,
                  coordinatorIds: e.target.checked
                    ? [...ministryForm.coordinatorIds, m.id]
                    : ministryForm.coordinatorIds.filter(id => id !== m.id),
                })} />
              {m.name}
            </label>
          ))}
          {members.length === 0 && <p className="hint">Cadastre um membro antes de escolher a coordenação.</p>}
        </fieldset>
        <button className="primary">{editingMinistry ? 'Salvar ministério' : 'Cadastrar ministério'}</button>
        {editingMinistry && <button type="button" onClick={() => {
          setEditingMinistry(null); setMinistryForm({ name: '', roles: [], coordinatorIds: [] }); setRolesText('')
        }}>Cancelar edição</button>}
      </form>
    </section>
  )
}
