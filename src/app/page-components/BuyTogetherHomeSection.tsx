import Link from 'next/link'
import {
  ArrowUpRight,
  BadgeCheck,
  Bike,
  CarFront,
  Laptop,
  ShoppingBasket,
  Tag,
  UsersRound,
} from 'lucide-react'
import { buildStandaloneUrl } from '@/lib/standalone-hosts'
import { siteConfig } from '@/lib/site'

const BUY_TOGETHER_URL = buildStandaloneUrl('buytogether')

const STEPS = [
  { number: '01', title: 'Choose your product', description: 'Car, bike, laptop or more', Icon: ShoppingBasket },
  { number: '02', title: 'Find interested neighbours', description: 'Build a buying group', Icon: UsersRound },
  { number: '03', title: 'Compare dealer offers', description: 'Decide if the price works for you', Icon: Tag },
]

/**
 * Early, static homepage promotion for the standalone group-buying product.
 * No database fetch or invented buyer/discount figures: the homepage stays
 * fast and the whole card opens the same verified subdomain as the navbar.
 */
export default function BuyTogetherHomeSection() {
  return (
    <section aria-labelledby="home-buy-together-heading" className="bg-[var(--color-bg)] py-6 sm:py-9">
      <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
        <Link
          href={BUY_TOGETHER_URL}
          prefetch={false}
          data-testid="home-buy-together-feature"
          className="group relative block overflow-hidden rounded-[26px] border border-[#DEBC9C] bg-[linear-gradient(115deg,#FFF9F0_0%,#FCE9D5_62%,#F5D8B8_100%)] p-5 text-[var(--od-ink)] shadow-[0_14px_40px_-24px_rgba(110,43,19,0.42)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-[var(--od-brand)] hover:shadow-[0_20px_48px_-22px_rgba(110,43,19,0.4)] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[var(--od-brand)] active:translate-y-0 sm:p-8 lg:p-10"
          aria-label={`Explore Buy Together on buytogether.${siteConfig.domain}`}
        >
          <span aria-hidden="true" className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(192,88,46,0.16),transparent_70%)]" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-44 left-1/3 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(240,200,122,0.25),transparent_68%)]" />

          <div className="relative grid items-center gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(300px,0.85fr)] lg:gap-10">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#DBAE84] bg-white/70 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--od-brand-strong)]">
                <ShoppingBasket size={15} aria-hidden="true" />
                New on OurDahanu · Buy Together
              </span>

              <h2 id="home-buy-together-heading" className="mt-4 max-w-[600px] font-display text-[30px] leading-[1.12] tracking-[-0.02em] sm:text-[39px] lg:text-[45px]">
                Buying something big?
                <br />
                <em className="text-[var(--od-brand-strong)]">Don&apos;t buy alone.</em>
              </h2>
              <p className="mt-3 max-w-[580px] text-sm leading-6 text-[var(--od-ink-2)] sm:text-base sm:leading-7">
                Looking for a car, bike or laptop? Join other buyers around {siteConfig.town}, build bargaining power and compare offers from local dealers.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2" aria-hidden="true">
                {[{ name: 'Cars', Icon: CarFront }, { name: 'Bikes', Icon: Bike }, { name: 'Laptops', Icon: Laptop }].map(({ name, Icon }) => (
                  <span key={name} className="inline-flex items-center gap-1.5 rounded-full border border-[#E3CDB6] bg-white/75 px-3 py-1.5 text-xs font-bold text-[var(--od-ink-2)]">
                    <Icon size={14} aria-hidden="true" /> {name}
                  </span>
                ))}
                <span className="rounded-full border border-[#E3CDB6] bg-white/75 px-3 py-1.5 text-xs font-bold text-[var(--od-ink-2)]">+ more</span>
              </div>

              <span className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[var(--od-brand-strong)] px-5 py-3 text-sm font-bold text-white transition-colors group-hover:bg-[var(--color-bark)]">
                Explore Buy Together
                <ArrowUpRight size={17} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </span>
              <span className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[var(--od-muted)]">
                <BadgeCheck size={14} className="text-[var(--od-brand)]" aria-hidden="true" />
                Free to join · Your contact details stay private from other buyers
              </span>
            </div>

            <div className="rounded-2xl border border-white/90 bg-white/80 p-4 shadow-[0_16px_35px_-25px_rgba(80,31,14,0.4)] sm:p-6" aria-hidden="true">
              <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#EFE3D6] pb-4">
                <span className="text-xs font-extrabold uppercase tracking-[0.13em] text-[var(--od-brand)]">How it works</span>
                <span className="rounded-full bg-[#F7E7D6] px-2.5 py-1 text-[11px] font-bold text-[#7A381E]">Better together</span>
              </div>
              <div className="space-y-3">
                {STEPS.map(({ number, title, description, Icon }) => (
                  <div key={number} className="flex items-center gap-3 rounded-xl bg-[#FFFAF4] px-3.5 py-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F9E5CF] text-[var(--od-brand-strong)]">
                      <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-extrabold text-[var(--od-ink)] sm:text-sm">{title}</span>
                      <span className="block text-[11px] text-[var(--od-muted)] sm:text-xs">{description}</span>
                    </span>
                    <span className="text-[11px] font-bold text-[#B88C6D]">{number}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-center text-[11px] text-[var(--od-muted)]">Joining is non-binding. Discounts are not guaranteed.</p>
            </div>
          </div>
        </Link>
      </div>
    </section>
  )
}
