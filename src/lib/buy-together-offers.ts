import { cleaned, validPhone } from '@/lib/buy-together'

export type OfferStatus = 'pending' | 'approved' | 'rejected' | 'withdrawn'
export type BuyerDecision = 'confirmed' | 'declined'
export type GroupOffer = {
  id: string
  group_id: string
  dealer_name: string
  dealer_location: string
  variant: string
  price_inr: number
  reference_price_inr: number | null
  inclusions: string
  expires_at: string
  created_at: string
}
export type PrivateGroupOffer = GroupOffer & {
  submitted_by: string
  dealer_phone: string
  dealer_email: string
  status: OfferStatus
}

export function parseOffer(form: FormData):
  | { data: { dealer_name: string; dealer_location: string; dealer_phone: string; variant: string; price_inr: number; reference_price_inr: number | null; inclusions: string; expires_at: string } }
  | { error: string } {
  const dealer_name = cleaned(form.get('dealer_name'), 120)
  const dealer_location = cleaned(form.get('dealer_location'), 100)
  const dealer_phone = cleaned(form.get('dealer_phone'), 20).replace(/[\s-]/g, '')
  const variant = cleaned(form.get('variant'), 160)
  const inclusions = cleaned(form.get('inclusions'), 1200)
  const rawPrice = cleaned(form.get('price_inr'), 20)
  const rawReference = cleaned(form.get('reference_price_inr'), 20)
  const price_inr = Number(rawPrice)
  const reference_price_inr = rawReference ? Number(rawReference) : null
  const rawExpiry = cleaned(form.get('expires_at'), 30)
  const expires = new Date(rawExpiry + 'T23:59:59+05:30')
  const now = Date.now()
  if (dealer_name.length < 3) return { error: 'Enter your dealership or business name.' }
  if (dealer_location.length < 2) return { error: 'Enter your dealership town.' }
  if (!validPhone(dealer_phone)) return { error: 'Enter a valid 10-digit mobile number.' }
  if (variant.length < 2) return { error: 'Specify the exact model or variant in the offer.' }
  if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(rawPrice) || price_inr < 100 || price_inr > 999999999) return { error: 'Enter a valid per-unit price in INR.' }
  if (rawReference && (!/^\d{1,9}(?:\.\d{1,2})?$/.test(rawReference) || !Number.isFinite(reference_price_inr) || reference_price_inr! < price_inr)) return { error: 'Reference price must be at least the quoted price.' }
  if (inclusions.length < 10) return { error: 'Describe what is included in the quote (taxes, delivery, warranty, and for vehicles RTO/insurance).' }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(rawExpiry) || !Number.isFinite(expires.getTime()) || expires.getTime() <= now || expires.getTime() > now + 31 * 86400000) {
    return { error: 'Choose an expiry date within the next 30 days.' }
  }
  if (form.get('consent') !== 'yes') return { error: 'Accept the dealer declaration before submitting.' }
  return { data: { dealer_name, dealer_location, dealer_phone, variant, price_inr, reference_price_inr, inclusions, expires_at: expires.toISOString() } }
}

export function parseDecision(v: FormDataEntryValue | null): BuyerDecision | null {
  return v === 'confirmed' || v === 'declined' ? v : null
}

export function formatINR(price: number): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(price)
}
