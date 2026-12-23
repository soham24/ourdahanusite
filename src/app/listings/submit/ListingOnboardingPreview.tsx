import Link from 'next/link'
import { ArrowRight, CheckCircle2, Globe2, MessageCircle, Star, Store } from 'lucide-react'

import type { HomeListing } from '@/lib/data/home'
import { getListingHref } from '@/lib/listing-url'
import { loginHref } from '@/lib/login-redirect'
import { siteConfig } from '@/lib/site'

const benefits = [
  'Your own profile page and business subdomain',
  'Contact details, photos and customer reviews',
  'Products and services visible to local shoppers',
]

const steps = [
  { title: 'Sign in', description: 'Use your Google account to create and manage your listing.' },
  { title: 'Create your profile', description: 'Add your business details, location, contact information and photos.' },
  { title: 'Review your fee and submit', description: 'Check the final price and apply a coupon if you have one. Complete any required payment and submit.' },
  { title: 'Get published', description: 'Our team reviews your listing. After approval you can update it from My Business.' },
]

export default function ListingOnboardingPreview({
  currentPrice,
  basePrice,
  sample,
}: {
  currentPrice: number
  basePrice: number
  sample?: Pick<HomeListing, 'id' | 'name' | 'category' | 'tagline' | 'subdomain'> | null
}) {
  const nextHref = loginHref('/listings/submit')
  const rupees = (amount: number) => new Intl.NumberFormat('en-IN').format(amount)
  const sampleHref = sample ? getListingHref(sample.id, sample.subdomain) : '/listings'

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-16">
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_0.8fr] lg:gap-10">
        <section>
          <p className="od-eyebrow">For local business owners</p>
          <h1 className="mt-3 max-w-2xl font-display text-4xl leading-tight text-[var(--od-ink)] sm:text-5xl">
            Give your business a home on {siteConfig.name}.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[var(--od-muted)]">
            Help customers in {siteConfig.areas} discover what you offer and contact you directly.
            See what your listing includes before signing in.
          </p>

          <ul className="mt-5 space-y-3 text-sm font-medium text-[var(--od-ink-2)]">
            {benefits.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2.5">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[var(--od-brand)]" aria-hidden />
                {benefit}
              </li>
            ))}
          </ul>

          <div className="od-card mt-7 p-5 sm:p-6">
            <p className="od-eyebrow">Annual listing fee</p>
            <div className="mt-2 flex flex-wrap items-baseline gap-2">
              <span className="text-4xl font-bold text-[var(--od-ink)]">₹{rupees(currentPrice)}</span>
              <span className="text-sm text-[var(--od-muted)]">/ year</span>
              {basePrice > currentPrice && (
                <span className="text-sm text-[var(--od-muted)] line-through" aria-label={`Regular fee ₹${rupees(basePrice)} per year`}>
                  ₹{rupees(basePrice)}
                </span>
              )}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[var(--od-muted)]">
              Covers one year of listing visibility. Coupons may apply. If you don&apos;t renew, your listing
              is hidden, not deleted, and can be restored by renewing. See the current fee when renewing.
            </p>
            <Link
              href={nextHref}
              className="od-button-primary mt-5 flex min-h-11 items-center justify-center gap-2 px-5 py-3 text-center font-bold"
            >
              Sign in to create your listing <ArrowRight size={16} aria-hidden />
            </Link>
            <p className="mt-3 text-center text-xs leading-relaxed text-[var(--od-muted)]">
              No payment is taken when you sign in. You return directly to the listing form.
              {' '}<Link href="/terms" className="font-semibold text-[var(--od-brand)] underline underline-offset-2">Listing terms</Link>
            </p>
          </div>
        </section>

        <aside className="overflow-hidden rounded-3xl border border-[var(--od-border)] bg-white shadow-sm" aria-labelledby="listing-preview-title">
          <div className="bg-[var(--color-surface-2)] p-5 sm:p-6">
            <p className="od-eyebrow">{sample ? 'Live example' : 'Illustrative profile preview'}</p>
            <h2 id="listing-preview-title" className="mt-2 font-display text-2xl text-[var(--od-ink)]">
              See what a storefront can look like
            </h2>
          </div>
          <div className="p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-surface-2)] text-[var(--od-brand)]">
                <Store size={26} aria-hidden />
              </div>
              <div className="min-w-0">
                <p className="break-words text-lg font-bold text-[var(--od-ink)]">{sample?.name ?? 'Your Business Name'}</p>
                <p className="text-sm text-[var(--od-muted)]">{sample?.category ?? 'Your business category'}</p>
                {sample?.subdomain && (
                  <p className="mt-1 break-all text-xs font-medium text-[var(--od-brand)]">{sample.subdomain}.{siteConfig.domain}</p>
                )}
              </div>
            </div>
            {sample?.tagline && <p className="mt-4 text-sm leading-relaxed text-[var(--od-muted)]">{sample.tagline}</p>}
            <ul className="mt-5 grid gap-2 text-xs font-medium text-[var(--od-muted)] sm:grid-cols-2">
              <li className="flex items-center gap-2 rounded-xl border border-[var(--od-border)] px-3 py-3"><Globe2 size={16} aria-hidden /> Business profile</li>
              <li className="flex items-center gap-2 rounded-xl border border-[var(--od-border)] px-3 py-3"><MessageCircle size={16} aria-hidden /> Contact links</li>
              <li className="flex items-center gap-2 rounded-xl border border-[var(--od-border)] px-3 py-3 sm:col-span-2"><Star size={16} aria-hidden /> Photos, products and customer reviews</li>
            </ul>
            <Link href={sampleHref} className="od-button-secondary mt-5 flex min-h-11 items-center justify-center gap-2 px-4 py-3 text-center font-semibold">
              {sample ? 'View this live storefront' : 'Browse live business profiles'} <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        </aside>
      </div>

      <section className="mt-10" aria-labelledby="listing-onboarding-steps">
        <h2 id="listing-onboarding-steps" className="font-display text-3xl text-[var(--od-ink)]">How it works</h2>
        <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <li key={step.title} className="od-card p-5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-surface-2)] font-bold text-[var(--od-brand)]">
                {index + 1}
              </span>
              <h3 className="mt-3 font-semibold text-[var(--od-ink)]">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--od-muted)]">{step.description}</p>
            </li>
          ))}
        </ol>
        <div className="mt-6 text-center">
          <Link href={nextHref} className="od-button-primary inline-flex min-h-11 items-center justify-center gap-2 px-6 py-3 font-bold">
            Sign in to get started <ArrowRight size={16} aria-hidden />
          </Link>
          <p className="mt-3 text-sm text-[var(--od-muted)]">
            Already managing a listing?{' '}
            <Link className="font-semibold text-[var(--od-brand)] underline underline-offset-2" href={loginHref('/my-business')}>Open My Business</Link>
          </p>
        </div>
      </section>
    </div>
  )
}
