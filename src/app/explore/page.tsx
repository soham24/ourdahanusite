import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowRight, BarChart3, BookOpen, BriefcaseBusiness, CalendarDays,
  Gamepad2, Search, ShieldAlert, ShoppingBag, ShoppingBasket, Store, UsersRound,
} from 'lucide-react'

import { BUY_TOGETHER_ENABLED } from '@/lib/buy-together-flags'
import { buildStandaloneUrl } from '@/lib/standalone-hosts'
import { siteConfig } from '@/lib/site'

export const metadata: Metadata = {
  title: `Explore ${siteConfig.town}`,
  description: `Find the businesses, people, services and community experiences available on ${siteConfig.name}.`,
  alternates: { canonical: '/explore' },
}

const sections = [
  {
    title: 'Find what you need',
    cards: [
      { href: '/listings', icon: Store, title: 'Businesses', mr: 'व्यवसाय', description: 'Browse local shops and services, reviews and contact details.' },
      { href: buildStandaloneUrl('find'), icon: UsersRound, title: 'Find professionals', mr: 'कारागीर व व्यावसायिक', description: 'Find electricians, plumbers, tutors and other local professionals.' },
      { href: '/shop', icon: ShoppingBag, title: 'Local products & services', mr: 'स्थानिक खरेदी', description: 'Discover what businesses sell and how to order.' },
      { href: buildStandaloneUrl('appointments'), icon: CalendarDays, title: 'Book an appointment', mr: 'भेटीची वेळ', description: 'Find businesses with online slots or contact them to book.' },
      { href: buildStandaloneUrl('jobs'), icon: BriefcaseBusiness, title: 'Local jobs', mr: 'नोकऱ्या', description: 'Look for work or post a local opening.' },
      ...(BUY_TOGETHER_ENABLED ? [{
        href: buildStandaloneUrl('buytogether'), icon: ShoppingBasket, title: 'Buy Together', mr: 'एकत्र खरेदी',
        description: 'Find buying groups and compare dealer offers, with no obligation to buy.',
      }] : []),
    ],
  },
  {
    title: 'Know your community',
    cards: [
      { href: '/guides', icon: BookOpen, title: `${siteConfig.town} guides`, mr: 'मार्गदर्शिका', description: 'Local tips for getting around, staying, eating and exploring.' },
      { href: '/polls', icon: BarChart3, title: 'Community polls', mr: 'मतदान', description: 'Share your opinion and see past community poll results.' },
      { href: '/play', icon: Gamepad2, title: 'Chikoo Catcher', mr: 'खेळ', description: 'Play the local arcade game and see the leaderboard.' },
    ],
  },
]

export default function ExplorePage() {
  return (
    <div className="od-page py-8 md:py-12">
      <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
        <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="od-eyebrow mb-2">All in one place</p>
            <h1 className="font-display text-4xl text-[var(--od-ink)] sm:text-5xl">Explore {siteConfig.town}</h1>
            <p className="mt-2 text-sm text-[var(--od-muted)]">Your local directory, shopping, bookings, jobs and community tools.</p>
          </div>
          <Link href="/search" className="od-button-primary inline-flex min-h-11 items-center gap-2 px-4 py-2 text-sm">
            <Search size={17} aria-hidden /> Search everything
          </Link>
        </header>

        {sections.map((section) => (
          <section key={section.title} aria-label={section.title} className="mb-8">
            <h2 className="mb-3 text-lg font-bold text-[var(--od-ink)]">{section.title}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {section.cards.map(({ href, icon: Icon, title, mr, description }) => (
                <li key={href}>
                  <Link href={href} className="od-card od-card-hover group flex h-full min-h-28 items-start gap-3 p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--od-brand)]">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--od-surface-soft)] text-[var(--od-brand)]">
                      <Icon size={21} aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[15px] font-bold text-[var(--od-ink)] group-hover:text-[var(--od-brand-strong)]">{title}</h3>
                      <span lang="mr" className="block text-xs text-[var(--od-muted)]">{mr}</span>
                      <p className="mt-1 text-sm leading-5 text-[var(--od-muted)]">{description}</p>
                    </div>
                    <ArrowRight size={15} className="mt-1 shrink-0 text-[var(--od-brand)]" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <Link href="/emergency" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-100">
          <ShieldAlert size={17} aria-hidden /> Emergency contacts &amp; safety <ArrowRight size={14} aria-hidden />
        </Link>
      </div>
    </div>
  )
}
