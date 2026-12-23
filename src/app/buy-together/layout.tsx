import Link from 'next/link'
import type { Metadata } from 'next'
import { Plus, ShoppingBasket } from 'lucide-react'
import { siteConfig } from '@/lib/site'

const title = 'Buy Together — OurDahanu'
const description = 'Join neighbours to negotiate better prices. Private buyers, public group counts. No obligation to purchase.'
const socialImage = `https://buytogether.${siteConfig.domain}/api/buy-together/social-image/v1`

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  applicationName: 'Buy Together',
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: 'Buy Together',
    title,
    description,
    images: [{ url: socialImage, width: 1200, height: 630, type: 'image/png', alt: 'Buy Together — More buyers. Better bargaining power.' }],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: [socialImage],
  },
}

export default function BuyTogetherLayout({ children }: { children: React.ReactNode }) {
  return <div className="od-page min-h-dvh bg-[#faf9f6] text-[var(--od-ink)]">
    <div className="border-b bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4">
        <Link href="/buy-together" className="flex items-center gap-2 font-bold"><ShoppingBasket className="text-[var(--od-brand)]" size={23} />
          <span className="text-xl">Buy <span className="text-[var(--od-brand)]">Together</span></span>
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/buy-together/my" className="text-sm font-semibold hover:underline">My groups</Link>
          <Link href="/buy-together/new" className="od-button-primary flex items-center gap-1 px-3 py-2 text-sm"><Plus size={16} /> Start group</Link>
        </div>
      </div>
    </div>
    <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    <footer className="mt-12 border-t bg-white px-4 py-6 text-center text-xs text-gray-500">
      <p className="mb-2">Participation is free and non-binding; no price or discount is guaranteed.</p>
      <p className="mb-2"><a className="underline" href={`https://${siteConfig.domain}/privacy`}>Privacy</a> · <a className="underline" href={`https://${siteConfig.domain}/terms`}>Terms</a></p>
      Part of <a href={`https://${siteConfig.domain}`} className="font-semibold underline">{siteConfig.name}</a>. Joining is free and does not commit you to buy. Your contact details are private.
    </footer>
  </div>
}
