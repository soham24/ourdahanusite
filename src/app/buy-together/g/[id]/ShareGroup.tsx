'use client'

import { Copy, MessageCircle, Share2 } from 'lucide-react'
import { useState } from 'react'
import { groupShareText, groupShareUrls, type ShareableGroup } from '@/lib/buy-together-sharing'

export default function ShareGroup({ group }: { group: ShareableGroup }) {
  const { url, image } = groupShareUrls(group.id)
  const text = groupShareText(group)
  const [feedback, setFeedback] = useState('')
  const shareCopy = `${text}\n${url}`
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(shareCopy)}`
  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(shareCopy)
      setFeedback('Invitation copied.')
    } catch {
      setFeedback('Could not copy automatically. Select and copy the link below.')
    }
  }
  async function share() {
    if (typeof navigator.share !== 'function') return copyInvite()
    try {
      await navigator.share({ title: group.title, text, url })
      setFeedback('Share options opened.')
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setFeedback('Could not open share options. Use copy invitation or WhatsApp.')
      }
    }
  }
  return <section className="mt-5 rounded-2xl border border-orange-200 bg-orange-50/50 p-4 sm:p-5" aria-label="Invite friends">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="text-base font-bold">{group.status === 'open' ? 'Invite interested friends' : 'Share group progress'}</h2>
      <p className="mt-1 max-w-xl text-sm text-gray-600">Share this public group and buyer count only. Your or any other member&apos;s identity is never included.</p></div>
      <a href={image} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-[var(--od-brand)] underline">View shareable progress card ↗</a>
    </div>
    <div className="mt-4 flex flex-wrap gap-2">
      <button type="button" onClick={share} className="od-button-primary inline-flex min-h-11 items-center gap-2 px-4 py-2 text-sm"><Share2 size={16} aria-hidden /> Share invitation</button>
      <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-green-700 bg-white px-4 py-2 text-sm font-semibold text-green-800"><MessageCircle size={16} aria-hidden /> WhatsApp</a>
      <button type="button" onClick={copyInvite} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-semibold"><Copy size={16} aria-hidden /> Copy invitation</button>
    </div>
    <label className="mt-4 block text-xs font-semibold text-gray-600">Public invitation link<input readOnly value={url} onFocus={event => event.currentTarget.select()} className="mt-1 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs" /></label>
    {feedback && <p role="status" className="mt-2 text-sm text-gray-700">{feedback}</p>}
  </section>
}
