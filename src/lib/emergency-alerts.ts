export interface EmergencyAlert {
  id: string
  title: string
  description: string | null
  severity: string
  active: boolean | null
  expires_at: string | null
  created_at: string | null
}

const SEVERITY_RANK: Record<string, number> = { critical: 0, warning: 1, info: 2 }

/** Never show resolved, expired or malformed-expiry notices as active. */
export function currentEmergencyAlerts(alerts: readonly EmergencyAlert[], now: number): EmergencyAlert[] {
  return alerts.filter((alert) =>
    alert.active === true &&
    (alert.expires_at === null || Date.parse(alert.expires_at) > now),
  ).sort((a, b) =>
    (SEVERITY_RANK[a.severity] ?? 3) - (SEVERITY_RANK[b.severity] ?? 3) ||
    (Date.parse(b.created_at ?? '') || 0) - (Date.parse(a.created_at ?? '') || 0) ||
    a.id.localeCompare(b.id),
  )
}
