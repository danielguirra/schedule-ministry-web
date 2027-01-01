export type Role = 'admin' | 'member'
export type AssignmentStatus = 'pending' | 'confirmed' | 'declined' | 'open'

export interface User { id: string; name: string; username: string; role: Role; memberId?: string }
export interface Member {
  id: string; name: string; role?: string; ministryRole?: string
  phone?: string; dateOfBirth?: string; active: boolean
}
export interface Ministry {
  id: string; name: string; description?: string; roles: string[]
  coordinatorIds: string[]; active: boolean
}
export interface Assignment {
  id: string; scheduleId: string; memberId?: string; memberName?: string
  role: string; status: AssignmentStatus; declineReason?: string
}
export interface Schedule {
  id: string; ministryId: string; ministryName: string; title: string
  startsAt: string; notes?: string; published: boolean; assignments: Assignment[]
}
export interface Blockout { id: string; date: string; reason?: string }
export interface Paged<T> { items: T[]; total: number; page: number; pageSize: number }
export interface MemberInput {
  name: string; role?: string; ministryRole?: string; phone?: string; dateOfBirth?: string
}
export interface MinistryInput { name: string; roles: string[]; coordinatorIds: string[] }
export interface ScheduleInput { date: string; eventName: string; ministryId: string; notes?: string }
export interface UserInput {
  name: string; userName: string; password: string; role: Role; memberId?: string
}
export interface EditUserInput {
  id: string; name?: string; userName?: string; role?: Role; memberId?: string
  password?: string; newPassword?: string
}
