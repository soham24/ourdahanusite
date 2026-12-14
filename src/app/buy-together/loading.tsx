import { LoaderCircle } from 'lucide-react'
export default function BuyTogetherLoading() {
  return <div className="mx-auto flex max-w-3xl items-center justify-center gap-3 rounded-2xl border border-stone-200 bg-white px-6 py-16 text-sm font-semibold text-gray-700" role="status" aria-live="polite">
    <LoaderCircle className="animate-spin text-[var(--od-brand)]" aria-hidden size={22} />
    Loading Buy Together…
  </div>
}
