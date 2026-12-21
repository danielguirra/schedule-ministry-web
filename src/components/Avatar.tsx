export function Avatar({ name }: { name?: string }) {
  const initials = (name ?? '?').split(' ').filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase()
  return <span className="avatar" aria-hidden="true">{initials}</span>
}
