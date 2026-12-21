import type { AssignmentStatus } from '../api/types'

const labels: Record<AssignmentStatus, { icon: string; text: string; className: string }> = {
  confirmed: { icon: '✓', text: 'Confirmado', className: 'status-confirmed' },
  pending: { icon: '?', text: 'Aguardando resposta', className: 'status-pending' },
  declined: { icon: '✕', text: 'Recusou', className: 'status-declined' },
  open: { icon: '!', text: 'Vaga aberta', className: 'status-open' },
}

/** Status sempre com cor + ícone + texto, nunca só cor. */
export function StatusBadge({ status }: { status: AssignmentStatus }) {
  const s = labels[status]
  return <span className={`status ${s.className}`}><span aria-hidden="true">{s.icon}</span> {s.text}</span>
}
export function StatusLegend() {
  return (
    <div className="legend" aria-label="Legenda de status">
      {(Object.keys(labels) as AssignmentStatus[]).map(k => <StatusBadge key={k} status={k} />)}
    </div>
  )
}
