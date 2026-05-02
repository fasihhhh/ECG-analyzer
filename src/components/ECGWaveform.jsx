import { useMemo } from 'react'

export default function ECGWaveform({ csvData, label }) {
  const points = useMemo(() => {
    if (!csvData) return []
    const lines = csvData.trim().split('\n').slice(0, 2500)
    return lines.map(l => {
      const cols = l.split(',').map(parseFloat)
      return cols[1] ?? cols[0]
    }).filter(v => !isNaN(v))
  }, [csvData])

  if (!points.length) return null

  const W = 900, H = 180
  const pad = { l: 8, r: 8, t: 16, b: 16 }
  const plotW = W - pad.l - pad.r
  const plotH = H - pad.t - pad.b

  const min = Math.min(...points)
  const max = Math.max(...points)
  const range = max - min || 1

  // Downsample to ~600 points for performance
  const step = Math.max(1, Math.floor(points.length / 600))
  const sampled = points.filter((_, i) => i % step === 0)

  const pathD = sampled.map((v, i) => {
    const x = pad.l + (i / (sampled.length - 1)) * plotW
    const y = pad.t + plotH - ((v - min) / range) * plotH
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')

  // Grid lines
  const gridLines = []
  for (let g = 0; g <= 4; g++) {
    const y = pad.t + (g / 4) * plotH
    gridLines.push(<line key={g} x1={pad.l} y1={y} x2={W - pad.r} y2={y} stroke="rgba(0,210,150,0.08)" strokeWidth="1"/>)
  }
  // Vertical grid
  for (let g = 0; g <= 8; g++) {
    const x = pad.l + (g / 8) * plotW
    gridLines.push(<line key={`v${g}`} x1={x} y1={pad.t} x2={x} y2={H - pad.b} stroke="rgba(0,210,150,0.06)" strokeWidth="1"/>)
  }

  return (
    <div className="relative w-full rounded-xl overflow-hidden scanline" style={{ background: '#020d08', border: '1px solid rgba(0,210,150,0.15)' }}>
      {label && (
        <div className="absolute top-2 left-3 text-[10px] font-mono z-10" style={{ color: 'rgba(0,210,150,0.5)' }}>
          {label}
        </div>
      )}
      <div className="absolute top-2 right-3 text-[10px] font-mono z-10" style={{ color: 'rgba(0,210,150,0.4)' }}>
        {points.length} samples
      </div>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
        {gridLines}
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="1.5" result="blur"/>
            <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>
        <path d={pathD} className="ecg-line" filter="url(#glow)"/>
      </svg>
    </div>
  )
}
