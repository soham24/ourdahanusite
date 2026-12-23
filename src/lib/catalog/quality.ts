import type { CatalogItem } from './types'

/** Monetary labels alone aren't names customers can meaningfully search for. */
export function hasMeaningfulCatalogName(value: string): boolean {
  const label = value.normalize('NFKC').trim().toLocaleLowerCase('en-IN')
  const withoutPriceWords = label.replace(/(?<!\p{L})(?:rs|inr|mrp|rupees?|price|offer|only|off|discount)(?!\p{L})\.?/gu, '')
    .replace(/रुपये|रुपया|रु\.?/gu, '')
  return /\p{L}/u.test(withoutPriceWords)
}

/** Optional photo, but don't silently accept malformed or unsafe URLs. */
export function isCatalogImageUrl(value: string): boolean {
  if (!/^https?:\/\//i.test(value)) return false
  try {
    const url = new URL(value)
    return (url.protocol === 'https:' || url.protocol === 'http:') &&
      Boolean(url.hostname) && !url.username && !url.password
  } catch {
    return false
  }
}

type QualityItem = Pick<CatalogItem, 'name' | 'description' | 'image_url' | 'image_thumb_url'>

/** Advisory only: existing entries remain live until explicitly edited/hidden. */
export function catalogQualityIssues(item: QualityItem): string[] {
  const issues: string[] = []
  if (!hasMeaningfulCatalogName(item.name)) issues.push('Name the actual product or service')
  if (!item.description?.trim()) issues.push('Add a useful description')
  const imageUrl = item.image_url || item.image_thumb_url
  if (!imageUrl) issues.push('Add a clear photo')
  else if (!isCatalogImageUrl(imageUrl)) issues.push('Replace the invalid photo link')
  return issues
}
