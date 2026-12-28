import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { ArrowRight, Compass } from 'lucide-react'
import TelegramNotificationPrompt from '@/components/TelegramNotificationPrompt'

import {
  getHomeNewListings,
  getHomePopularListings,
  getHomeRecentProducts,
  getHomeRecentReviews,
  getHomeStats,
} from '@/lib/data/home'
import { getCachedPricingConfig } from '@/lib/data/pricing'

import HeroSection from './page-components/HeroSection'
import BuyTogetherHomeSection from './page-components/BuyTogetherHomeSection'
import { BUY_TOGETHER_ENABLED } from '@/lib/buy-together-flags'
import FeaturedSpotlight from './page-components/FeaturedSpotlight'
import CategoryGrid from './page-components/CategoryGrid'
import FindProfessionalsSection from './page-components/FindProfessionalsSection'
import NewListingsSection from './page-components/NewListingsSection'
import RecentProductsSection from './page-components/RecentProductsSection'
import PopularBusinesses from './page-components/PopularBusinesses'
import BusinessOwnerCTA from './page-components/BusinessOwnerCTA'
import RecentReviewsSection from './page-components/RecentReviewsSection'
import HeritageSection from './page-components/HeritageSection'
import HomeSectionSkeleton from './page-components/HomeSectionSkeleton'
import { siteConfig } from '@/lib/site'

// Production on purpose, like the layout's metadataBase: a preview deployment
// must not tell search engines it is the canonical home page.
const HOME_URL = `https://${siteConfig.domain}/`
const LOGO_URL = `https://${siteConfig.domain}/logo.png`

export const metadata: Metadata = {
  title: `${siteConfig.town} Business Directory & Community`,
  description:
    `Discover ${siteConfig.town} businesses, restaurants, hotels, services, and community updates on ${siteConfig.name}.`,
  alternates: {
    canonical: HOME_URL,
  },
  openGraph: {
    title: `${siteConfig.town} Business Directory & Community`,
    description:
      `Discover ${siteConfig.town} businesses, restaurants, hotels, services, and community updates on ${siteConfig.name}.`,
    url: HOME_URL,
    type: 'website',
    images: [{ url: LOGO_URL }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${siteConfig.town} Business Directory & Community`,
    description:
      `Discover ${siteConfig.town} businesses, restaurants, hotels, services, and community updates on ${siteConfig.name}.`,
    images: [LOGO_URL],
  },
}

// The Hero forms a static shell so this route can prefetch
// instantly on client navigation; data-driven sections sit behind their
// own Suspense boundaries below. Validation is disabled because the root
// layout's auth-aware Navbar trips the static-shell check
// even though they're properly wrapped in Suspense.
export const unstable_instant = {
  prefetch: 'static',
  unstable_disableValidation: true,
}

// Hero renders synchronously so the search bar appears instantly.
// Each below-fold section has its own Suspense boundary fed by
// a focused cached fetcher in lib/data/home.ts, so the page streams in
// section-by-section as data lands instead of blocking the whole tree
// behind one big fetch.
export default function HomePage() {
  return (
    <>
      <HeroSection />
      <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6">
        <p className="text-sm font-semibold text-[var(--od-ink-2)]">Businesses, jobs, bookings, local shopping and more</p>
        <Link href="/explore" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--od-border)] bg-white px-4 py-2 text-sm font-bold text-[var(--od-brand)] hover:border-[var(--od-brand)]">
          <Compass size={17} aria-hidden /> Explore all experiences <ArrowRight size={14} aria-hidden />
        </Link>
      </div>
      <TelegramNotificationPrompt />
      {BUY_TOGETHER_ENABLED && <BuyTogetherHomeSection />}

      <Suspense fallback={<HomeSectionSkeleton variant="bar" />}>
        <StatsAndCategoriesAsync />
      </Suspense>

      <Suspense fallback={<HomeSectionSkeleton variant="row" label={`Popular in ${siteConfig.town}`} />}>
        <PopularBusinessesAsync />
      </Suspense>

      <Suspense fallback={<HomeSectionSkeleton variant="row" label="Newest businesses" />}>
        <NewListingsAsync />
      </Suspense>

      <Suspense fallback={<HomeSectionSkeleton variant="row" label="Just updated" />}>
        <RecentProductsAsync />
      </Suspense>

      <Suspense fallback={<HomeSectionSkeleton variant="row" label="What people are saying" />}>
        <RecentReviewsAsync />
      </Suspense>

      <Suspense fallback={<HomeSectionSkeleton variant="cta" />}>
        <BusinessOwnerCTAAsync />
      </Suspense>

      <HeritageSection />
    </>
  )
}

async function StatsAndCategoriesAsync() {
  const stats = await getHomeStats()
  return (
    <>
      <CategoryGrid groups={stats.categoryGroups} />
      <FindProfessionalsSection />
      {stats.featuredListing && <FeaturedSpotlight listing={stats.featuredListing} />}
    </>
  )
}

async function NewListingsAsync() {
  // The featured business already has a whole section above; showing it
  // again among the newest read as a mistake.
  const [listings, stats] = await Promise.all([getHomeNewListings(), getHomeStats()])
  const newListings = listings.filter((listing) => listing.id !== stats.featuredListing?.id)
  if (newListings.length === 0) return null
  return <NewListingsSection newListings={newListings} />
}

async function RecentProductsAsync() {
  const products = await getHomeRecentProducts()
  if (products.length === 0) return null
  return <RecentProductsSection products={products} />
}

async function PopularBusinessesAsync() {
  const listings = await getHomePopularListings()
  if (listings.length === 0) return null
  return <PopularBusinesses listings={listings} />
}

async function BusinessOwnerCTAAsync() {
  const pricing = await getCachedPricingConfig()
  return (
    <BusinessOwnerCTA
      currentPrice={pricing.current_price}
      basePrice={pricing.base_price}
    />
  )
}

async function RecentReviewsAsync() {
  const reviews = await getHomeRecentReviews()
  if (reviews.length === 0) return null
  return <RecentReviewsSection reviews={reviews} />
}
