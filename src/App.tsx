import { useState } from 'react'
import { api, demoMode } from './api/client'
import type { User } from './api/types'
import { Login } from './pages/Login'
import { MyAgenda } from './pages/MyAgenda'
import { AdminMatrix } from './pages/AdminMatrix'
import { Registry } from './pages/Registry'

type Tab = 'agenda' | 'matrix' | 'registry'

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [tab, setTab] = useState<Tab>('agenda')

  if (!user) return <Login onLogin={u => { setUser(u); setTab(u.role === 'admin' ? 'matrix' : 'agenda') }} />

  return (
    <div className="app">
      <header>
        <strong>Escala de Ministério</strong>
        <span>{user.name} ({user.role === 'admin' ? 'administrador' : 'membro escalável'})</span>
        <button onClick={() => { api.logout(); setUser(null) }}>Sair</button>
      </header>
      {demoMode && <p className="notice">Modo demonstração: dados locais de exemplo, nada é enviado para a API.</p>}
      <nav aria-label="Telas principais">
        <button aria-current={tab === 'agenda'} onClick={() => setTab('agenda')}>Minhas escalas</button>
        {user.role === 'admin' && <>
          <button aria-current={tab === 'matrix'} onClick={() => setTab('matrix')}>Matriz de escalas</button>
          <button aria-current={tab === 'registry'} onClick={() => setTab('registry')}>Cadastros</button>
        </>}
      </nav>
      <main>
        {tab === 'agenda' && <MyAgenda />}
        {tab === 'matrix' && user.role === 'admin' && <AdminMatrix />}
        {tab === 'registry' && user.role === 'admin' && <Registry />}
      </main>
      <footer>Projeto público e voluntário, sem finalidade financeira.</footer>
    </div>
  )
}
