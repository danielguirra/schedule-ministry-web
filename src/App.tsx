import { useState } from 'react'
import { api, demoMode } from './api/client'
import type { User } from './api/types'
import { Login } from './pages/Login'
import { MyAgenda } from './pages/MyAgenda'
import { AdminMatrix } from './pages/AdminMatrix'
import { Registry } from './pages/Registry'
import { Users } from './pages/Users'
import { churchLogo } from './assets/churchLogo'

type Tab = 'agenda' | 'matrix' | 'registry' | 'users'

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [tab, setTab] = useState<Tab>('agenda')

  if (!user) return <Login onLogin={u => { setUser(u); setTab(u.role === 'admin' ? 'matrix' : 'agenda') }} />

  return (
    <div className="app">
      <header>
        <span className="brand"><img src={churchLogo} alt="Igreja Assembleia de Deus Jardim Vera Cruz" />
          <span><strong>Escala AD Vera Cruz</strong><small>Igreja Assembleia de Deus Jardim Vera Cruz</small></span></span>
        <span>{user.name} ({user.role === 'admin' ? 'administrador' : 'membro escalável'})</span>
        <button onClick={() => { api.logout(); setUser(null) }}>Sair</button>
      </header>
      {demoMode && <p className="notice">Modo demonstração: dados locais de exemplo, nada é enviado para a API.</p>}
      <nav aria-label="Telas principais">
        <button aria-current={tab === 'agenda'} onClick={() => setTab('agenda')}>Minhas escalas</button>
        {user.role === 'admin' && <>
          <button aria-current={tab === 'matrix'} onClick={() => setTab('matrix')}>Matriz de escalas</button>
          <button aria-current={tab === 'registry'} onClick={() => setTab('registry')}>Cadastros</button>
          <button aria-current={tab === 'users'} onClick={() => setTab('users')}>Usuários</button>
        </>}
      </nav>
      <main>
        {tab === 'agenda' && <MyAgenda />}
        {tab === 'matrix' && user.role === 'admin' && <AdminMatrix />}
        {tab === 'registry' && user.role === 'admin' && <Registry />}
        {tab === 'users' && user.role === 'admin' && <Users />}
      </main>
      <footer>Escala de ministério da Igreja Assembleia de Deus Jardim Vera Cruz.
        Projeto público e voluntário, sem finalidade financeira. Foto e nome da igreja:
        perfil <a href="https://www.instagram.com/veracruzfranca_" target="_blank" rel="noreferrer">@veracruzfranca_</a> no Instagram.</footer>
    </div>
  )
}
