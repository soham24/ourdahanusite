'use client'

import { useMemo, useState } from 'react'
import Link, { useLinkStatus } from 'next/link'
import { LoaderCircle, Search, ShoppingBasket } from 'lucide-react'
import { BUY_CATEGORIES, CATEGORY_LABELS, type BuyCategory, type PublicBuyGroup } from '@/lib/buy-together'
import { groupPhase, groupProgress } from '@/lib/buy-together-sharing'


/**
 * Next.js leaves the old page visible while the destination Server Component
 * loads. Show immediate feedback inside the clicked card even before the
 * destination's loading.tsx can render (especially on slow mobile networks).
 */
function GroupNavigationStatus({ negotiating }: { negotiating: boolean }) {
  const { pending } = useLinkStatus()
  return <>
    <span className="mt-4 flex items-center gap-1.5 text-sm font-semibold text-[var(--od-brand)]" aria-live="polite">
      {pending ? <><LoaderCircle size={16} className="animate-spin" aria-hidden /> Opening group…</> :
        negotiating ? 'Group negotiating · View →' : 'View & join →'}
    </span>
    {pending && <span className="absolute inset-0 z-10 flex items-center justify-center gap-2 rounded-2xl bg-white/95 px-4 text-center text-sm font-bold text-[var(--od-ink)] shadow-md" role="status" aria-label="Opening buying group">
      <LoaderCircle className="animate-spin text-[var(--od-brand)]" size={22} aria-hidden />
      Opening buying group…
    </span>}
  </>
}

export default function GroupList({ groups }: { groups: PublicBuyGroup[] }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<BuyCategory | 'all'>('all')
  const visible = useMemo(() => {
    const needle = query.toLocaleLowerCase().trim()
    return groups.filter(g =>
      (category === 'all' || g.category === category) &&
      (!needle || [g.title, g.brand, g.model, g.area, g.details].join(' ').toLocaleLowerCase().includes(needle))
    )
  }, [groups, query, category])
  return <div>
    <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_200px]">
      <label className="relative block">
        <span className="sr-only">Search buying groups</span>
        <Search size={19} className="absolute left-3 top-3.5 text-gray-400" aria-hidden />
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search cars, laptops, solar and more…" className="w-full rounded-xl border border-stone-300 bg-white py-3 pl-10 pr-3 text-sm" />
      </label>
      <label><span className="sr-only">Filter by category</span>
        <select value={category} onChange={e => setCategory(e.target.value as BuyCategory | 'all')} className="w-full rounded-xl border border-stone-300 bg-white px-3 py-3 text-sm">
          <option value="all">All categories</option>
          {BUY_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
      </label>
    </div>
    {visible.length === 0 ? <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-5 py-12 text-center">
      <ShoppingBasket className="mx-auto text-stone-400" size={32}/>
      <p className="mt-3 font-bold">{groups.length ? 'No matching groups' : 'No open groups yet'}</p>
      <p className="mt-1 text-sm text-gray-500">{groups.length ? 'Try another search or create a group for your item.' : 'Be the first to start buying smarter together.'}</p>
      <Link className="od-button-primary mt-5 inline-block px-5 py-3 text-sm" href="/buy-together/new">Start a group</Link>
    </div> :
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {visible.map(group => <Link key={group.id} href={`/buy-together/g/${group.id}`} className="group relative flex flex-col rounded-2xl border border-stone-200 bg-white p-5 transition hover:border-orange-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-orange-600">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--od-brand)]">{CATEGORY_LABELS[group.category]}</span>
        <h3 className="mt-3 line-clamp-2 text-lg font-bold group-hover:text-[var(--od-brand)]">{group.title}</h3>
        <p className="mt-1 text-xs text-gray-500">{group.area} {group.brand && `· ${group.brand}`} {group.model && `· ${group.model}`}</p>
        <span className="mt-3 w-fit rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-gray-700">{groupPhase(group.status, group.memberCount, group.target_count).label}</span>
        <div className="mt-auto pt-6">
          <div className="flex justify-between text-sm"><strong>{group.memberCount} interested</strong><span className="text-gray-500">Target {group.target_count}</span></div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100"><div className="h-full rounded-full bg-orange-500" style={{ width: `${groupProgress(group.memberCount, group.target_count).percent}%` }} /></div>
          <p className="mt-2 text-xs font-medium text-gray-600">{groupProgress(group.memberCount, group.target_count).label}</p>
          <GroupNavigationStatus negotiating={group.status === 'negotiating'} />
        </div>
      </Link>)}
    </div>}
  </div>
}
