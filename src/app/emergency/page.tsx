import type { Metadata } from 'next'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Phone, AlertTriangle, ShieldAlert, Heart, MapPin, Info, ExternalLink } from 'lucide-react'
import { siteConfig } from '@/lib/site'
import { emergency } from '@/content/local'
import { getCurrentEmergencyNotices } from '@/lib/data/emergency'

export const metadata: Metadata = {
  title: `Emergency Contacts — ${siteConfig.town}`,
  description: `Police, ambulance, fire and local helplines for ${siteConfig.town}, with links to official disaster alerts and safety guidance.`,
  alternates: { canonical: `https://${siteConfig.domain}/emergency` },
}

// Styling per helpline, in the order of emergency.national.
const NATIONAL_STYLES = [
  { color: 'bg-red-50 border-red-200', badge: 'bg-red-700' },
  { color: 'bg-green-50 border-green-200', badge: 'bg-green-700' },
  { color: 'bg-orange-50 border-orange-200', badge: 'bg-orange-700' },
  { color: 'bg-blue-50 border-blue-200', badge: 'bg-blue-700' },
  { color: 'bg-pink-50 border-pink-200', badge: 'bg-pink-700' },
  { color: 'bg-purple-50 border-purple-200', badge: 'bg-purple-700' },
]
const emergencyContacts = emergency.national.map((c, i) => ({ ...c, ...NATIONAL_STYLES[i % NATIONAL_STYLES.length] }))

function SourceLink({ label, url }: { label: string; url: string }) {
  return <a href={url} className="inline-flex items-center gap-1 text-brand underline underline-offset-2 text-xs font-medium">{label}<ExternalLink size={12} aria-hidden /></a>
}

function OfficialResourceLinks({ links }: { links: readonly { label: string; url: string }[] }) {
  return <ul className="flex flex-col gap-3 text-sm">
    {links.map((link) => <li key={link.url}><SourceLink {...link} /></li>)}
  </ul>
}

function NoticeStatus({ message }: { message: string }) {
  return <p className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700">{message} This is not a safety clearance; check the official alert sources below.</p>
}

function noticeDate(value: string | null) {
  if (!value || !Number.isFinite(Date.parse(value))) return null
  return new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) + ' IST'
}

async function CommunityNotices() {
  // Expiry checks depend on the actual request time. Keep the rest static.
  await connection()
  let alerts
  try {
    // Check expiry again when serving a cached data result to the page.
    alerts = await getCurrentEmergencyNotices()
  } catch {
    return <NoticeStatus message="Community notices are temporarily unavailable." />
  }
  if (alerts.length === 0) return <NoticeStatus message="No active notices are currently listed by OurDahanu." />

  return <div className="space-y-3">
    {alerts.map((alert) => {
      const critical = alert.severity === 'critical'
      const warning = alert.severity === 'warning'
      const posted = noticeDate(alert.created_at)
      const expires = noticeDate(alert.expires_at)
      return <article key={alert.id} className={`rounded-xl border p-4 ${critical ? 'bg-red-50 border-red-200 text-red-900' : warning ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-blue-50 border-blue-200 text-blue-900'}`}>
        <p className="text-xs font-semibold uppercase tracking-wide mb-1">{critical ? 'Critical notice' : warning ? 'Warning' : 'Information'}</p>
        <h3 className="font-bold break-words">{alert.title}</h3>
        {alert.description && <p className="text-sm whitespace-pre-wrap break-words mt-1">{alert.description}</p>}
        <p className="text-xs mt-2">{posted ? `Posted ${posted}` : 'Posting time not recorded'}{expires ? ` · Expires ${expires}` : ' · No expiry recorded'}</p>
      </article>
    })}
  </div>
}

export default function EmergencyPage() {
  return (
    <div>
      <div className="bg-red-900 text-white px-4 py-3 text-center text-sm font-medium flex flex-wrap items-center justify-center gap-2">
        <AlertTriangle size={18} aria-hidden />
        <span>If you need emergency help, call</span>
        <a href="tel:112" className="inline-flex items-center gap-1 font-bold text-white underline underline-offset-4"><Phone size={15} aria-hidden />112</a>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10">
        <div className="flex items-center gap-4 mb-5">
          <div className="w-14 h-14 bg-red-100 rounded-2xl flex items-center justify-center flex-shrink-0">
            <ShieldAlert size={28} className="text-red-600" aria-hidden />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Emergency &amp; Safety</h1>
            <p className="text-gray-600 mt-1">Emergency contacts and official safety resources for {siteConfig.town} residents.</p>
          </div>
        </div>
        <p className="text-sm text-gray-600 mb-6">Contact information checked against published sources on <time dateTime={emergency.sourcesCheckedOn}>{new Date(emergency.sourcesCheckedOn).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}</time>. OurDahanu is not an emergency dispatch or live official warning service.</p>

        {/* Quick-dial contacts are available independently of the notices database. */}
        <section className="mb-10">
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2"><Phone size={18} className="text-red-500" aria-hidden />Emergency Helplines — Call Instantly</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {emergencyContacts.map((c) => (
              <article key={c.number} className={`flex flex-col text-center rounded-2xl border p-3 ${c.color}`}>
                <a href={`tel:${c.number}`} aria-label={`Call ${c.name} on ${c.number}`} className="group flex flex-col items-center gap-2 p-1 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 transition-all hover:bg-white/70">
                  <span className="text-3xl" aria-hidden>{c.icon}</span>
                  <span className={`text-white text-lg font-black px-3 py-0.5 rounded-lg ${c.badge}`}>{c.number}</span>
                  <span className="text-xs font-semibold text-gray-800 leading-tight">{c.name}</span>
                </a>
                <div className="mt-auto pt-2"><SourceLink {...c.source} /></div>
              </article>
            ))}
          </div>
        </section>

        <section className="mb-10">
          <h2 className="text-xl font-bold text-gray-900 mb-3 flex items-center gap-2"><AlertTriangle size={18} className="text-orange-600" aria-hidden />Alerts &amp; Community Notices</h2>
          <p className="text-sm text-gray-600 mb-3">Notices here are posted by the OurDahanu team, may be incomplete, and are not a live feed of official warnings. Always follow official instructions.</p>
          <Suspense fallback={<NoticeStatus message="Checking community notices." />}><CommunityNotices /></Suspense>
          <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 mt-4">
            <h3 className="font-bold text-gray-900 mb-2">Official alert sources</h3>
            <OfficialResourceLinks links={emergency.officialAlerts} />
          </div>
        </section>

        <section className="mb-10">
          <h2 className="text-xl font-bold text-gray-900 mb-3 flex items-center gap-2"><MapPin size={18} className="text-brand" aria-hidden />Dahanu &amp; Palghar District Contacts</h2>
          <p className="text-sm text-gray-600 mb-4">These are directory contacts, not a replacement for calling 112 in an emergency.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {emergency.local.map((c) => (
              <article key={c.name} className="bg-white border border-gray-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-gray-900">{c.name}</h3>
                  <p className="text-xs text-gray-600 mt-1">{c.address}</p>
                  <SourceLink {...c.source} />
                </div>
                <a href={`tel:${c.number}`} aria-label={`Call ${c.name} on ${c.number}`} className="flex items-center gap-1.5 bg-red-50 hover:bg-red-100 text-red-700 font-bold text-sm px-3 py-3 rounded-xl whitespace-nowrap"><Phone size={13} aria-hidden />{c.number}</a>
              </article>
            ))}
          </div>
        </section>

        <section className="mb-10">
          <h2 className="text-xl font-bold text-gray-900 mb-3 flex items-center gap-2"><Info size={18} className="text-orange-600" aria-hidden />Floods, Storms &amp; Disaster Preparedness</h2>
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-5">
            <h3 className="font-bold text-gray-900 mb-2">Evacuation routes and shelters</h3>
            <p className="text-sm text-gray-700 mb-4">We do not have a verified live map of safe routes, flood zones or open shelters. Check the official Palghar disaster plan and current instructions from local authorities before travelling or evacuating. For rescue and relief, call 1077 or <a href="tel:02525-297474" className="underline font-semibold">02525-297474</a> (district control room).</p>
            <OfficialResourceLinks links={emergency.preparedness} />
          </div>
        </section>

        <section className="mb-10">
          <h2 className="text-xl font-bold text-gray-900 mb-3 flex items-center gap-2"><Heart size={18} className="text-red-600" aria-hidden />Medical Emergencies &amp; First Aid</h2>
          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <p className="text-sm text-gray-700 mb-3">For a medical emergency, call <a href="tel:108" className="font-bold underline">108</a> or <a href="tel:112" className="font-bold underline">112</a> and follow the emergency responder&apos;s instructions. Do not delay seeking professional help to read a website.</p>
            <SourceLink {...emergency.firstAid} />
            <p className="text-xs text-gray-600 mt-3">Use recognised first-aid training and professional guidance. This directory does not provide medical advice.</p>
          </div>
        </section>

        <div className="text-center text-sm text-gray-600 bg-gray-50 rounded-xl p-4">Save this page for quick access to published emergency contacts: <span className="font-semibold">{siteConfig.domain}/emergency</span></div>
      </div>
    </div>
  )
}
