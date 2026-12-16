import { ImageResponse } from 'next/og'

export const runtime = 'nodejs'

// Public, session-independent PNG for WhatsApp and other social crawlers.
// The basket is the same Lucide ShoppingBasket mark used in the product header.
export async function GET() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#301b12', color: '#fff9f0', padding: 48 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 154, height: 154, borderRadius: 36, background: '#fff9f0', marginBottom: 28 }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="110" height="110" viewBox="0 0 24 24" fill="none" stroke="#C0582E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 11-1 9M19 11l-4-7M2 11h20M3.5 11l1.6 7.2A2 2 0 0 0 7.1 20h9.8a2 2 0 0 0 2-1.8l1.6-7.2M4.5 15.5h15M5 11l4-7M9 11l1 9" />
          </svg>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: 91, fontWeight: 700, letterSpacing: -3 }}>
          <span>Buy</span><span style={{ color: '#fdba74' }}>Together</span>
        </div>
        <div style={{ display: 'flex', fontSize: 35, marginTop: 16, color: '#ffedd5' }}>More buyers. Better bargaining power.</div>
        <div style={{ display: 'flex', fontSize: 23, marginTop: 36, color: '#fed7aa' }}>buytogether.ourdahanu.in</div>
      </div>
    ),
    { width: 1200, height: 630, headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=604800' } },
  )
}
