import type { Metadata } from 'next'
import { permanentRedirect, redirect } from 'next/navigation'

import ListingsDirectoryContent from './ListingsDirectoryContent'
import { getListingsDirectoryData } from './directory-data'
import { findCategoryGroupBySlug, getCategoryPath, getCategoryGroupPath } from '@/lib/listing-category'
import { buildAbsoluteUrl } from '@/lib/site'
import { siteConfig } from '@/lib/site'

export const metadata: Metadata = {
  title: `Business Listings in ${siteConfig.town}`,
  description:
    `Browse trusted businesses, shops, hotels, restaurants, clinics, and local services in ${siteConfig.areas} on ${siteConfig.name}.`,
  keywords: [
    `${siteConfig.town} business directory`,
    `${siteConfig.name} listings`,
    `businesses in ${siteConfig.town}`,
    `shops in ${siteConfig.town}`,
    `services in ${siteConfig.town}`,
    `restaurants in ${siteConfig.town}`,
  ],
  alternates: {
    canonical: '/listings',
  },
  openGraph: {
    title: `Business Listings in ${siteConfig.town}`,
    description:
      `Browse trusted businesses, shops, hotels, restaurants, clinics, and local services in ${siteConfig.areas} on ${siteConfig.name}.`,
    url: '/listings',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `Business Listings in ${siteConfig.town}`,
    description:
      `Browse trusted businesses, shops, hotels, restaurants, clinics, and local services in ${siteConfig.areas} on ${siteConfig.name}.`,
  },
}

export const unstable_instant = false

interface ListingsPageProps {
  searchParams: Promise<{ category?: string | string[]; q?: string; group?: string | string[] }>
}

export default async function ListingsPage({ searchParams }: ListingsPageProps) {
  const { category: rawCategory, group } = await searchParams

  if (typeof rawCategory === 'string' && rawCategory && rawCategory !== 'All') {
    permanentRedirect(getCategoryPath(rawCategory))
  }

  const activeGroup = typeof group === 'string' ? findCategoryGroupBySlug(group) : null
  if (group && !activeGroup) redirect('/listings')

  const directory = await getListingsDirectoryData(null, activeGroup && typeof group === 'string' ? group : null)

  return (
    <ListingsDirectoryContent
      activeCategory={null}
      activeGroup={activeGroup?.label ?? null}
      listings={directory.listings}
      sortedCategories={directory.sortedCategories}
      categoryCounts={directory.categoryCounts}
      currentPrice={directory.currentPrice}
      basePrice={directory.basePrice}
      canonicalUrl={buildAbsoluteUrl(activeGroup ? getCategoryGroupPath(activeGroup.label) : '/listings')}
    />
  )
}
