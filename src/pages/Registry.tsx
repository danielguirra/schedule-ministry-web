import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { Member, Ministry } from '../api/types'
import { Avatar } from '../components/Avatar'

export function Registry() {
  const [members, setMembers] = useState<Member[]>([])
  const [ministries, setMinistries] = useState<Ministry[]>([])
  const [memberName, setMemberName] = useState('')
  const [memberPhone, setMemberPhone] = useState('')
  const [ministryName, setMinistryName] = useState('')
  const [ministryRoles, setMinistryRoles] = useState('')
  const [error, setError] = useState('')

  const load = () => Promise.all([api.members(), api.ministries()])
    .then(([m, mi]) => { setMembers(m); setMinistries(mi) })
    .catch(() => setError('Não foi possível carregar os cadastros.'))
  useEffect(() => { load() }, [])

  return (
    <section>
      <h2>Cadastros</h2>
      {error && <p role="alert" className="error">{error}</p>}
      <h3>Membros escaláveis</h3>
      <ul className="plain">{members.map(m => (
        <li key={m.id} className="row"><span><Avatar name={m.name} /> {m.name}</span><span>{m.active ? 'Ativo' : 'Inativo'}</span></li>
      ))}</ul>
      <form className="inline-form" onSubmit={async e => { e.preventDefault(); await api.createMember(memberName.trim(), memberPhone || undefined); setMemberName(''); setMemberPhone(''); load() }}>
        <label>Nome do membro<input value={memberName} onChange={e => setMemberName(e.target.value)} required /></label>
        <label>Telefone (opcional)<input type="tel" value={memberPhone} onChange={e => setMemberPhone(e.target.value)} /></label>
        <button className="primary">Cadastrar membro</button>
      </form>
      <h3>Ministérios</h3>
      <ul className="plain">{ministries.map(m => (
        <li key={m.id} className="row"><span><strong>{m.name}</strong></span><span>{m.roles.join(', ')}</span></li>
      ))}</ul>
      <form className="inline-form" onSubmit={async e => { e.preventDefault(); await api.createMinistry(ministryName.trim(), ministryRoles.split(',').map(r => r.trim()).filter(Boolean)); setMinistryName(''); setMinistryRoles(''); load() }}>
        <label>Nome do ministério<input value={ministryName} onChange={e => setMinistryName(e.target.value)} required /></label>
        <label>Funções (separadas por vírgula)<input value={ministryRoles} onChange={e => setMinistryRoles(e.target.value)} placeholder="Vocal, Violão, Bateria" required /></label>
        <button className="primary">Cadastrar ministério</button>
      </form>
    </section>
  )
}
