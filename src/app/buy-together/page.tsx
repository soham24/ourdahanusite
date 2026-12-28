import { BUY_TOGETHER_ENABLED } from '@/lib/buy-together-flags'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowRight, LockKeyhole, Plus, Search, Users } from 'lucide-react'
import { getBuyTogetherGroups } from '@/lib/data/buy-together'
import GroupList from './GroupList'
import { connection } from 'next/server'

export default async function BuyTogetherHome() {
  if (!BUY_TOGETHER_ENABLED) notFound()
  await connection()
  const groups = await getBuyTogetherGroups()
  return <div className="space-y-9">
    <section className="rounded-3xl bg-[#301b12] px-6 py-12 text-white sm:px-12">
      <span className="text-xs font-bold uppercase tracking-[.2em] text-orange-200">OurDahanu Community Buying</span>
      <h1 className="mt-4 max-w-3xl font-display text-4xl leading-tight sm:text-6xl">More buyers.<br /><em className="text-orange-300">Better bargaining power.</em></h1>
      <p className="mt-5 max-w-2xl text-sm leading-7 text-orange-50 sm:text-base">Buying a car, bike, laptop or anything else? Find others who want the same item. When enough people join, OurDahanu can help coordinate a group deal.</p>
      <div className="mt-7 flex flex-wrap gap-3"><Link href="/buy-together/new" className="rounded-xl bg-orange-300 px-5 py-3 text-sm font-bold text-[#301b12] hover:bg-orange-200">Start a buying group <Plus className="ml-1 inline" size={16} /></Link><a href="#groups" className="rounded-xl border border-orange-200/40 px-5 py-3 text-sm font-bold hover:bg-white/10">Explore groups <ArrowRight className="ml-1 inline" size={16} /></a></div>
    </section>
    <section className="grid gap-3 sm:grid-cols-3">
      {[{ icon: Search, title: 'Find your item', body: 'Browse existing requests, or create one for the exact product you want.' }, { icon: Users, title: 'Build the group', body: 'Each interested person joins once. Everyone can see the count, not who joined.' }, { icon: LockKeyhole, title: 'Negotiate privately', body: 'Admin-reviewed dealers compete on price; only you decide whether an offer works for you.' }].map(({ icon: Icon, title, body }) =>
        <div key={title} className="rounded-2xl border border-stone-200 bg-white p-5"><Icon size={24} className="text-[var(--od-brand)]" /><h2 className="mt-3 font-bold">{title}</h2><p className="mt-2 text-sm leading-6 text-gray-600">{body}</p></div>)}
    </section>
    <section aria-label="Dealer opportunities" className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-orange-200 bg-orange-50 p-5">
      <div><h2 className="text-lg font-bold">Are you a retailer or dealer?</h2><p className="mt-1 text-sm text-gray-600">Browse active buying groups and open a relevant group to submit a quotation. OurDahanu reviews each offer before it becomes public.</p></div>
      <a href="#groups" className="rounded-xl bg-[#301b12] px-4 py-3 text-sm font-semibold text-white">Find groups to quote →</a>
    </section>
    <section id="groups">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-display text-3xl">Open buying groups</h2><p className="text-sm text-gray-500">Real interest, counted privately. No discounts guaranteed.</p></div><Link href="/buy-together/new" className="text-sm font-bold text-[var(--od-brand)] hover:underline">Can&apos;t find yours? Start one →</Link></div>
      <GroupList groups={groups} />
    </section>
  </div>
}
