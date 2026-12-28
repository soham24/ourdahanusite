import { BUY_TOGETHER_ENABLED } from '@/lib/buy-together-flags'
import { validGroupId } from '@/lib/buy-together'
import { getBuyTogetherGroup } from '@/lib/data/buy-together'
import { getShareableGroup } from '@/lib/buy-together-sharing'
import { createBuyingGroupProgressImage } from '@/lib/buy-together-progress-image'

// Anonymous, public aggregate snapshots. Refuse pending and closed requests
// even when a member knows their UUID. Never embed contact or identity data.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const group = BUY_TOGETHER_ENABLED && validGroupId(id)
    ? getShareableGroup(await getBuyTogetherGroup(id))
    : null
  if (!group) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } })
  return createBuyingGroupProgressImage(group)
}
