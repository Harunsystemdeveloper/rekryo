import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const alt = 'Rekryo – Ett CV är mer än nyckelorden i det'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

// Delningsbilden följer sajten: mörkt temas yta, loggan med två punkter, startsidans
// rubrik och samma löfte som överallt annars (gratis under betan). Inga gradienter,
// glöd eller siffror utan källa.
const BG = '#111113'
const FG = '#EDEDEF'
const MUTED = '#A1A0A8'
const PRIMARY = '#8B7CF6'
const BORDER = 'rgba(255,255,255,0.08)'

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px',
          background: BG,
          fontFamily: 'sans-serif',
        }}
      >
        {/* Logga: två punkter förenade av ett streck, och ordmärket */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <svg width="40" height="40" viewBox="0 0 24 24" fill={PRIMARY}>
            <circle cx="6" cy="12" r="4" />
            <circle cx="18" cy="12" r="4" />
            <rect x="6" y="11" width="12" height="2" />
          </svg>
          <span style={{ color: FG, fontSize: '32px', fontWeight: 600, letterSpacing: '-0.01em' }}>Rekryo</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ color: FG, fontSize: '76px', fontWeight: 500, lineHeight: 1.05, letterSpacing: '-0.03em', maxWidth: '980px' }}>
            Ett CV är mer än nyckelorden i det.
          </span>
          <span style={{ color: MUTED, fontSize: '28px', lineHeight: 1.45, marginTop: '28px', maxWidth: '900px' }}>
            Rekryo visar hur väl CV och annons passar, och vad som fattas. Samma bedömning för den som söker och den som anställer.
          </span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `1px solid ${BORDER}`, paddingTop: '24px' }}>
          <span style={{ color: MUTED, fontSize: '22px' }}>Gratis under betan</span>
          <span style={{ color: MUTED, fontSize: '22px' }}>Uppgifterna lagras i EU</span>
        </div>
      </div>
    ),
    { ...size }
  )
}
