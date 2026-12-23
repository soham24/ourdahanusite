import React from 'react'
import { ImageResponse } from 'next/og'
import { CATEGORY_LABELS } from './buy-together'
import { groupPhase, groupProgress, type ShareableGroup } from './buy-together-sharing'

function shorter(text: string, max: number) {
  const chars = Array.from(text)
  return chars.length > max ? chars.slice(0, max - 1).join('') + '…' : text
}

/** Render a public group aggregate as the same PNG served to crawlers. */
export function createBuyingGroupProgressImage(group: ShareableGroup) {
  const progress = groupProgress(group.memberCount, group.target_count)
  const phase = groupPhase(group.status, group.memberCount, group.target_count)
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', background: '#301b12', color: '#fff9f0', padding: '48px 68px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 58, height: 58, background: '#fff9f0', borderRadius: 14 }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#C0582E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 11-1 9M19 11l-4-7M2 11h20M3.5 11l1.6 7.2A2 2 0 0 0 7.1 20h9.8a2 2 0 0 0 2-1.8l1.6-7.2M4.5 15.5h15M5 11l4-7M9 11l1 9" />
          </svg>
        </div>
        <div style={{ display: 'flex', gap: 9, fontWeight: 700, fontSize: 34 }}><span>Buy</span><span style={{ color: '#fdba74' }}>Together</span></div>
        <div style={{ display: 'flex', marginLeft: 'auto', color: '#ffedd5', fontSize: 24 }}>{phase.label}</div>
      </div>
      <div style={{ display: 'flex', fontSize: 25, color: '#fed7aa', marginTop: 32 }}>{shorter(`${CATEGORY_LABELS[group.category]} · ${group.area}`, 66)}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', fontSize: 52, fontWeight: 700, marginTop: 12, maxHeight: 135, overflow: 'hidden' }}>{shorter(group.title, 65)}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, marginTop: 24 }}>
        <span style={{ fontSize: 58, fontWeight: 700, color: '#fdba74' }}>{group.memberCount}/{group.target_count}</span>
        <span style={{ fontSize: 30 }}>interested buyers</span>
      </div>
      <div style={{ display: 'flex', width: '100%', height: 18, background: '#644d41', borderRadius: 12, marginTop: 8, overflow: 'hidden' }}>
        {progress.percent > 0 && <div style={{ display: 'flex', width: `${progress.percent}%`, height: '100%', background: '#fdba74', borderRadius: 12 }} />}
      </div>
      <div style={{ display: 'flex', fontSize: 23, marginTop: 18, color: '#fed7aa' }}>{progress.label}</div>
      <div style={{ display: 'flex', fontSize: 21, marginTop: 28, color: '#ffedd5' }}>Private buyers · No obligation to buy · Open the group for live progress</div>
    </div>,
    { width: 1200, height: 630, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } },
  )
}
