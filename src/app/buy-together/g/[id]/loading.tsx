import { LoaderCircle, ShoppingBasket } from 'lucide-react'

/** Shown as soon as navigation into /buy-together/g/[id] starts. */
export default function BuyingGroupLoading() {
  return <div className="mx-auto max-w-3xl space-y-6" role="status" aria-live="polite" aria-label="Opening buying group">
    <div className="flex items-center gap-3 text-sm font-semibold text-[var(--od-brand)]">
      <LoaderCircle className="animate-spin" size={20} aria-hidden />
      Opening buying group…
    </div>
    <section className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8">
      <div className="flex items-center gap-3">
        <ShoppingBasket className="text-orange-500" size={22} aria-hidden />
        <span className="text-sm font-semibold text-gray-500">Checking buyers and offers</span>
      </div>
      <div aria-hidden="true" className="mt-6 space-y-4 animate-pulse">
        <div className="h-7 w-28 rounded-full bg-orange-100" />
        <div className="h-10 w-3/4 rounded-lg bg-stone-200" />
        <div className="h-4 w-1/2 rounded bg-stone-100" />
        <div className="mt-7 rounded-xl bg-stone-50 p-5">
          <div className="h-6 w-2/5 rounded bg-stone-200" />
          <div className="mt-4 h-3 w-full rounded-full bg-stone-200" />
          <div className="mt-4 h-4 w-3/5 rounded bg-stone-100" />
        </div>
      </div>
    </section>
    <div aria-hidden="true" className="rounded-2xl border border-stone-200 bg-white p-6">
      <div className="h-7 w-44 animate-pulse rounded-lg bg-stone-200" />
      <div className="mt-4 h-4 w-3/4 animate-pulse rounded bg-stone-100" />
    </div>
  </div>
}
