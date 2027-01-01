import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { Member, Role } from '../api/types'

/**
 * Usuários de acesso. A API ainda não expõe listagem de usuários, então
 * criação devolve o identificador e edição/inativação operam por ele;
 * os criados nesta sessão ficam listados aqui para facilitar.
 */
export function Users() {
  const [members, setMembers] = useState<Member[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [created, setCreated] = useState<{ id: string; label: string }[]>([])
  const [form, setForm] = useState({ name: '', userName: '', password: '', role: 'member' as Role, memberId: '' })
  const [edit, setEdit] = useState({
    id: '', name: '', userName: '', role: '' as '' | Role, memberId: '', password: '', newPassword: '',
  })

  useEffect(() => { api.members().then(setMembers).catch(() => setError('Não foi possível carregar os membros.')) }, [])

  async function act(fn: () => Promise<void>, ok: string) {
    setError(''); setNotice('')
    try { await fn(); setNotice(ok) }
    catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível concluir agora.') }
  }

  return (
    <section>
      <h2>Usuários de acesso</h2>
      <p className="hint">
        Quem recebe usuário entra no painel para ver e confirmar as próprias escalas
        (membro escalável) ou administrar tudo (administrador). A lista completa de
        usuários ainda não existe no sistema; guarde o identificador mostrado ao criar.
      </p>
      {error && <p role="alert" className="error">{error}</p>}
      {notice && <p role="status" className="notice">{notice}</p>}

      <h3>Criar usuário</h3>
      <form className="inline-form" onSubmit={e => {
        e.preventDefault()
        void act(async () => {
          const id = await api.createUser({
            name: form.name.trim(), userName: form.userName.trim(), password: form.password,
            role: form.role, memberId: form.memberId || undefined,
          })
          setCreated(c => [...c, { id, label: `${form.name} (${form.userName})` }])
          setEdit(ed => ({ ...ed, id }))
          setForm({ name: '', userName: '', password: '', role: 'member', memberId: '' })
        }, 'Usuário criado. O identificador dele está na lista abaixo.')
      }}>
        <label>Nome completo
          <input value={form.name} required onChange={e => setForm({ ...form, name: e.target.value })} /></label>
        <label>Usuário de acesso
          <input value={form.userName} required autoComplete="off"
            onChange={e => setForm({ ...form, userName: e.target.value })} /></label>
        <label>Senha inicial (mínimo 8 caracteres)
          <input type="password" value={form.password} required minLength={8} autoComplete="new-password"
            onChange={e => setForm({ ...form, password: e.target.value })} /></label>
        <label>Papel
          <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value as Role })}>
            <option value="member">Membro escalável</option>
            <option value="admin">Administrador</option>
          </select></label>
        <label>Membro vinculado (para ver as próprias escalas)
          <select value={form.memberId} onChange={e => setForm({ ...form, memberId: e.target.value })}>
            <option value="">Sem vínculo</option>
            {members.filter(m => m.active).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select></label>
        <button className="primary">Criar usuário</button>
      </form>

      {created.length > 0 && <>
        <h3>Criados nesta sessão</h3>
        <ul className="plain">{created.map(u => (
          <li key={u.id} className="row card">
            <span><strong>{u.label}</strong> · identificador <code>{u.id}</code></span>
            <button onClick={() => setEdit(ed => ({ ...ed, id: u.id }))}>Usar no formulário abaixo</button>
          </li>
        ))}</ul>
      </>}

      <h3>Editar ou inativar usuário</h3>
      <form className="inline-form" onSubmit={e => {
        e.preventDefault()
        void act(() => api.editUser({
          id: edit.id.trim(), name: edit.name || undefined, userName: edit.userName || undefined,
          role: edit.role || undefined, memberId: edit.memberId || undefined,
          password: edit.password || undefined, newPassword: edit.newPassword || undefined,
        }), 'Usuário atualizado.')
      }}>
        <label>Identificador do usuário
          <input value={edit.id} required onChange={e => setEdit({ ...edit, id: e.target.value })} /></label>
        <label>Novo nome (opcional)
          <input value={edit.name} onChange={e => setEdit({ ...edit, name: e.target.value })} /></label>
        <label>Novo usuário de acesso (opcional)
          <input value={edit.userName} autoComplete="off"
            onChange={e => setEdit({ ...edit, userName: e.target.value })} /></label>
        <label>Papel (opcional)
          <select value={edit.role} onChange={e => setEdit({ ...edit, role: e.target.value as '' | Role })}>
            <option value="">Manter</option>
            <option value="member">Membro escalável</option>
            <option value="admin">Administrador</option>
          </select></label>
        <label>Membro vinculado (opcional)
          <select value={edit.memberId} onChange={e => setEdit({ ...edit, memberId: e.target.value })}>
            <option value="">Manter</option>
            {members.filter(m => m.active).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select></label>
        <label>Senha atual (só para trocar a própria senha)
          <input type="password" value={edit.password} autoComplete="current-password"
            onChange={e => setEdit({ ...edit, password: e.target.value })} /></label>
        <label>Nova senha (opcional)
          <input type="password" value={edit.newPassword} autoComplete="new-password"
            onChange={e => setEdit({ ...edit, newPassword: e.target.value })} /></label>
        <button className="primary">Salvar usuário</button>
        <button type="button" className="danger" onClick={() => {
          if (!edit.id.trim()) { setError('Informe o identificador do usuário.'); return }
          if (window.confirm('Inativar este usuário? Ele não conseguirá mais entrar.')) {
            void act(() => api.inactivateUser(edit.id.trim()), 'Usuário inativado.')
          }
        }}>Inativar usuário</button>
      </form>
    </section>
  )
}
