export type Role = 'admin' | 'member'
export type AssignmentStatus = 'pending' | 'confirmed' | 'declined' | 'open'

export interface User { id: string; name: string; username: string; role: Role; memberId?: string }
export interface Member { id: string; name: string; email?: string; phone?: string; active: boolean }
export interface Ministry { id: string; name: string; roles: string[]; active: boolean }
export interface Assignment {
  id: string; scheduleId: string; memberId?: string; memberName?: string
  role: string; status: AssignmentStatus; declineReason?: string
}
export interface Schedule {
  id: string; ministryId: string; ministryName: string; title: string
  startsAt: string; published: boolean; assignments: Assignment[]
}
export interface Blockout { id: string; date: string; reason?: string }
