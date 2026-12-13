import Link from 'next/link'
import { createBuyingGroup } from '@/app/actions/buy-together'
import { BUY_CATEGORIES } from '@/lib/buy-together'
import { createClient } from '@/lib/supabase/server'
import { buildStandaloneLoginHref, getStandaloneSubdomain } from '@/lib/standalone-hosts'
import { headers } from 'next/headers'
import BuyerForm from '../BuyerForm'

export default async function NewBuyingGroupPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) {
    const h = await headers()
    const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'buytogether.ourdahanu.in'
    const path = getStandaloneSubdomain(host) === 'buytogether' ? '/new' : '/buy-together/new'
    return <div className="mx-auto max-w-lg rounded-2xl border bg-white p-8 text-center"><h1 className="text-2xl font-bold">Sign in to start a group</h1><p className="mt-2 text-sm text-gray-600">All requests are tied to a verified OurDahanu account.</p><a className="od-button-primary mt-5 inline-block px-5 py-3 text-sm" href={buildStandaloneLoginHref(host, path)}>Sign in with Google</a></div>
  }
  return <div className="mx-auto max-w-2xl">
    <Link href="/buy-together" className="text-sm text-[var(--od-brand)]">← Explore groups</Link>
    <h1 className="mt-3 font-display text-4xl">Start a buying group</h1><p className="mt-2 text-sm text-gray-600">Describe the product precisely so neighbours wanting the same thing can join. You are automatically counted as the first interested buyer.</p>
    <form id="create-buy-group" action={undefined} className="mt-6 space-y-4 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7" />
    <CreateGroupForm email={user.email} />
  </div>
}

function CreateGroupForm({ email }: { email: string }) {
  return <GroupDetailsAndBuyer email={email} />
}

// Both product and private buyer details submit in one atomic user action.
function GroupDetailsAndBuyer({ email }: { email: string }) {
  return <section className="mt-5">
    <CreateBuyingGroupCompleteForm email={email} />
  </section>
}

function CreateBuyingGroupCompleteForm({ email }: { email: string }) {
  return <CreateForm action={createBuyingGroup} email={email} />
}

import CreateForm from './CreateForm'
