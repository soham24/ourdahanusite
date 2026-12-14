import { connection } from 'next/server'
import { BUY_TOGETHER_ENABLED } from '@/lib/buy-together-flags'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { buildStandaloneLoginHref, getStandaloneSubdomain } from '@/lib/standalone-hosts'
import CreateForm from './CreateForm'

export default async function NewBuyingGroupPage() {
  if (!BUY_TOGETHER_ENABLED) notFound()
  await connection()
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) {
    const h = await headers()
    const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'buytogether.ourdahanu.in'
    const path = getStandaloneSubdomain(host) === 'buytogether' ? '/new' : '/buy-together/new'
    return <div className="mx-auto max-w-lg rounded-2xl border bg-white p-8 text-center">
      <h1 className="text-2xl font-bold">Sign in to start a group</h1>
      <p className="mt-2 text-sm text-gray-600">All requests are tied to a verified OurDahanu account.</p>
      <a className="od-button-primary mt-5 inline-block px-5 py-3 text-sm" href={buildStandaloneLoginHref(host, path)}>Sign in with Google</a>
    </div>
  }
  return <div className="mx-auto max-w-2xl">
    <Link href="/buy-together" className="text-sm text-[var(--od-brand)]">← Explore groups</Link>
    <h1 className="mt-3 font-display text-4xl">Start a buying group</h1>
    <p className="mt-2 text-sm text-gray-600">Describe the exact product to help neighbours find you. You will be counted as buyer number one, and the request will appear after admin review.</p>
    <div className="mt-6"><CreateForm email={user.email}/></div>
  </div>
}
