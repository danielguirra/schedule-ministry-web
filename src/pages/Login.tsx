import { useState } from 'react'
import { api, demoMode } from '../api/client'
import type { User } from '../api/types'
import { churchLogo } from '../assets/churchLogo'

export function Login({ onLogin }: { onLogin: (u: User) => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('')
    try { onLogin(await api.login(username.trim(), password)) }
    catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível entrar. Confira usuário e senha e tente de novo.') }
    finally { setBusy(false) }
  }
  return (
    <main className="login">
      <img className="login-logo" src={churchLogo} alt="Igreja Assembleia de Deus Jardim Vera Cruz" />
      <h1>Escala AD Vera Cruz</h1>
      <p className="subtitle">Igreja Assembleia de Deus Jardim Vera Cruz</p>
      <p>Entre para ver suas escalas e confirmar presença.</p>
      {demoMode && <p className="notice">Modo demonstração: use <strong>admin</strong> para a visão do administrador ou qualquer outro usuário para a visão do voluntário. A senha pode ser qualquer uma.</p>}
      <form onSubmit={submit}>
        <label>Usuário<input value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" required /></label>
        <label>Senha<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required /></label>
        {error && <p role="alert" className="error">{error}</p>}
        <button className="primary big" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </main>
  )
}
