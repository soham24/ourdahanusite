import Link from 'next/link'
import { ArrowRight, LockKeyhole, Plus, Search, ShoppingBasket, Users } from 'lucide-react'
import { getBuyTogetherGroups } from '@/lib/data/buy-together'
import { CATEGORY_LABELS } from '@/lib/buy-together'

export default async function BuyTogetherHome() {
  const groups = await getBuyTogetherGroups()
  return <div className="space-y-9">
    <section className="rounded-3xl bg-[#301b12] px-6 py-12 text-white sm:px-12">
      <span className="text-xs font-bold uppercase tracking-[.2em] text-orange-200">OurDahanu Community Buying</span>
      <h1 className="mt-4 max-w-3xl font-display text-4xl leading-tight sm:text-6xl">More buyers.<br /><em className="text-orange-300">Better bargaining power.</em></h1>
      <p className="mt-5 max-w-2xl text-sm leading-7 text-orange-50 sm:text-base">Buying a car, bike, laptop or anything else? Find others who want the same item. When enough people join, OurDahanu can help coordinate a group deal.</p>
      <div className="mt-7 flex flex-wrap gap-3"><Link href="/buy-together/new" className="rounded-xl bg-orange-300 px-5 py-3 text-sm font-bold text-[#301b12] hover:bg-orange-200">Start a buying group <Plus className="ml-1 inline" size={16} /></Link><a href="#groups" className="rounded-xl border border-orange-200/40 px-5 py-3 text-sm font-bold hover:bg-white/10">Explore groups <ArrowRight className="ml-1 inline" size={16} /></a></div>
    </section>
    <section className="grid gap-3 sm:grid-cols-3">
      {[{ icon: Search, title: 'Find your item', body: 'Browse existing requests, or create one for the exact product you want.' }, { icon: Users, title: 'Build the group', body: 'Each interested person joins once. Everyone can see the count, not who joined.' }, { icon: LockKeyhole, title: 'Negotiate privately', body: 'Only OurDahanu admins see contact details. We email interested buyers individually.' }].map(({ icon: Icon, title, body }) =>
        <div key={title} className="rounded-2xl border border-stone-200 bg-white p-5"><Icon size={24} className="text-[var(--od-brand)]" /><h2 className="mt-3 font-bold">{title}</h2><p className="mt-2 text-sm leading-6 text-gray-600">{body}</p></div>)}
    </section>
    <section id="groups">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-display text-3xl">Open buying groups</h2><p className="text-sm text-gray-500">Real interest, counted privately. No discounts guaranteed.</p></div><Link href="/buy-together/new" className="text-sm font-bold text-[var(--od-brand)] hover:underline">Can't find yours? Start one →</Link></div>
      {groups.length === 0 ? <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-5 py-12 text-center"><ShoppingBasket className="mx-auto text-stone-400" size={32}/><p className="mt-3 font-bold">No open groups yet</p><p className="mt-1 text-sm text-gray-500">Be the first to start buying smarter together.</p><Link className="od-button-primary mt-5 inline-block px-5 py-3 text-sm" href="/buy-together/new">Create the first group</Link></div> :
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{groups.map(group => <Link key={group.id} href={`/buy-together/g/${group.id}`} className="group flex flex-col rounded-2xl border border-stone-200 bg-white p-5 transition hover:border-orange-300 hover:shadow-md">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--od-brand)]">{CATEGORY_LABELS[group.category]}</span><h3 className="mt-3 line-clamp-2 text-lg font-bold group-hover:text-[var(--od-brand)]">{group.title}</h3><p className="mt-1 text-xs text-gray-500">{group.area} {group.brand && `· ${group.brand}`} {group.model && `· ${group.model}`}</p><div className="mt-auto pt-6">
          <div className="flex justify-between text-sm"><strong>{group.memberCount} interested</strong><span className="text-gray-500">Target {group.target_count}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100"><div className="h-full rounded-full bg-orange-500" style={{ width: `${Math.min(100, group.memberCount / group.target_count * 100)}%` }} /></div>
          <span className="mt-4 block text-sm font-semibold text-[var(--od-brand)]">{group.status === 'negotiating' ? 'Group negotiating · View' : 'View & join'} →</span></div>
        </Link>)}</div>}
    </section>
  </div>
}
