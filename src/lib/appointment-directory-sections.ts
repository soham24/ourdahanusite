import type { AppointmentDirectoryEntry } from './data/appointment-directory'

export type AppointmentDirectoryState = 'available' | 'schedule' | 'contact'

/** A real booking link needs both a configured schedule and a routable listing. */
export function appointmentDirectoryState(
  entry: AppointmentDirectoryEntry,
): AppointmentDirectoryState {
  if (!entry.subdomain || !entry.hoursSet) return 'contact'
  return entry.hasAvailability && entry.nextSlots.length > 0 ? 'available' : 'schedule'
}

export function groupAppointmentDirectoryEntries(entries: AppointmentDirectoryEntry[]) {
  const groups: Record<AppointmentDirectoryState, AppointmentDirectoryEntry[]> = {
    available: [],
    schedule: [],
    contact: [],
  }

  for (const entry of entries) groups[appointmentDirectoryState(entry)].push(entry)
  return groups
}
