export const BUY_CATEGORIES = [
  { value: 'cars', label: 'Cars' },
  { value: 'bikes', label: 'Bikes & scooters' },
  { value: 'computers', label: 'Laptops & computers' },
  { value: 'electronics', label: 'Phones & electronics' },
  { value: 'appliances', label: 'Home appliances' },
  { value: 'home', label: 'Home & furniture' },
  { value: 'solar', label: 'Solar products' },
  { value: 'other', label: 'Other' },
] as const

export type BuyCategory = (typeof BUY_CATEGORIES)[number]['value']
export type GroupStatus = 'pending' | 'open' | 'negotiating' | 'closed'
export type FormState = { error: string; success?: string }

export type BuyGroup = {
  id: string
  title: string
  category: BuyCategory
  brand: string
  model: string
  details: string
  area: string
  target_count: number
  status: GroupStatus
  created_by: string
  created_at: string
}

export type PublicBuyGroup = Omit<BuyGroup, 'created_by'> & { memberCount: number }

export const CATEGORY_LABELS: Record<BuyCategory, string> =
  Object.fromEntries(BUY_CATEGORIES.map((entry) => [entry.value, entry.label])) as Record<BuyCategory, string>

export function cleaned(value: FormDataEntryValue | null, limit: number): string {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, limit) : ''
}

export function validPhone(phone: string): boolean {
  return /^[6-9][0-9]{9}$/.test(phone)
}

export function validGroupId(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
}

export function parseGroup(form: FormData):
  | { data: { title: string; category: BuyCategory; brand: string; model: string; details: string; area: string } }
  | { error: string } {
  const title = cleaned(form.get('title'), 120)
  const category = cleaned(form.get('category'), 32) as BuyCategory
  const brand = cleaned(form.get('brand'), 70)
  const model = cleaned(form.get('model'), 100)
  const details = cleaned(form.get('details'), 600)
  const area = cleaned(form.get('area'), 80)
  if (title.length < 8) return { error: 'Describe what you want to buy (at least 8 characters).' }
  if (!BUY_CATEGORIES.some((x) => x.value === category)) return { error: 'Choose a valid category.' }
  if (area.length < 2) return { error: 'Enter your town or area.' }
  return { data: { title, category, brand, model, details, area } }
}

export function parseMember(form: FormData):
  | { data: { name: string; phone: string; locality: string } }
  | { error: string } {
  const name = cleaned(form.get('name'), 80)
  const phone = cleaned(form.get('phone'), 20).replace(/\s|-/g, '')
  const locality = cleaned(form.get('locality'), 80)
  if (name.length < 2) return { error: 'Enter your name.' }
  if (!validPhone(phone)) return { error: 'Enter a valid 10-digit Indian mobile number.' }
  if (form.get('consent') !== 'yes') return { error: 'Please accept the contact and privacy notice.' }
  return { data: { name, phone, locality } }
}
