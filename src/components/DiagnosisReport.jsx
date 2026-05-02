import { motion } from 'framer-motion'
import { AlertTriangle, CheckCircle, AlertCircle, Activity, Clock, FileText } from 'lucide-react'
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Cell, Tooltip } from 'recharts'

const RISK_CONFIG = {
  Critical: { color: '#ff4d6d', bg: 'rgba(255,77,109,0.1)', border: 'rgba(255,77,109,0.4)', icon: AlertTriangle },
  High:     { color: '#ff4d6d', bg: 'rgba(255,77,109,0.08)', border: 'rgba(255,77,109,0.3)', icon: AlertCircle },
  Moderate: { color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.3)', icon: AlertCircle },
  Low:      { color: '#00d296', bg: 'rgba(0,210,150,0.08)', border: 'rgba(0,210,150,0.3)', icon: CheckCircle },
}

const DIAG_COLORS = ['#00d296','#3b82f6','#f59e0b','#ff4d6d','#a855f7']

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="glass rounded-lg px-3 py-2 text-xs font-mono" style={{ border: '1px solid rgba(0,210,150,0.2)' }}>
      <p style={{ color: '#00d296' }}>{payload[0].payload.diagnosis}</p>
      <p style={{ color: '#e8f0f5' }}>{payload[0].value}%</p>
    </div>
  )
}

export default function DiagnosisReport({ result, patientName, recordType }) {
  if (!result) return null
  const { primary, probabilities, riskLevel, recommendation, features } = result
  const cfg = RISK_CONFIG[riskLevel] || RISK_CONFIG.Low
  const RiskIcon = cfg.icon

  const barData = probabilities.map(([diagnosis, value], i) => ({
    diagnosis: diagnosis.length > 20 ? diagnosis.slice(0,18)+'…' : diagnosis,
    fullName: diagnosis,
    value,
    fill: DIAG_COLORS[i % DIAG_COLORS.length]
  }))

  const featureItems = [
    { label: 'Heart Rate',     value: `${features.heartRate} bpm`,    normal: features.heartRate >= 60 && features.heartRate <= 100 },
    { label: 'QRS Duration',   value: `${features.qrsDuration} ms`,   normal: features.qrsDuration >= 60 && features.qrsDuration <= 120 },
    { label: 'PR Interval',    value: `${features.prInterval} ms`,    normal: features.prInterval >= 120 && features.prInterval <= 200 },
    { label: 'QT Interval',    value: `${features.qtInterval} ms`,    normal: features.qtInterval <= 440 },
    { label: 'ST Deviation',   value: `${features.stDeviation > 0 ? '+' : ''}${features.stDeviation} mV`, normal: Math.abs(features.stDeviation) < 0.1 },
    { label: 'RR Variability', value: `CV ${(features.rrCv * 100).toFixed(1)}%`, normal: features.rrCv < 0.10 },
  ]

  const timestamp = new Date().toLocaleString('en-PK', { timeZone: 'Asia/Karachi', hour12: true })

  return (
    <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
      className="flex flex-col gap-5">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-mono mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>ANALYSIS COMPLETE · MUSK AI v1.0</p>
          <h2 className="font-display text-3xl tracking-wider text-white">{patientName || 'ECG RECORD'}</h2>
          <p className="text-xs font-mono mt-1" style={{ color: 'rgba(255,255,255,0.3)' }}>{timestamp} · Sample: {recordType}</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono"
          style={{ background: 'rgba(0,210,150,0.1)', border: '1px solid rgba(0,210,150,0.3)', color: '#00d296' }}>
          <div className="pulse-dot" style={{ width: 6, height: 6 }}/>
          REPORT READY
        </div>
      </div>

      {/* Risk + Primary diagnosis */}
      <motion.div initial={{ scale: 0.97 }} animate={{ scale: 1 }} transition={{ delay: 0.1 }}
        className="rounded-2xl p-5 flex items-center justify-between"
        style={{ background: cfg.bg, border: `1px solid ${cfg.border}` }}>
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center"
            style={{ background: `${cfg.color}20`, border: `1px solid ${cfg.color}50` }}>
            <RiskIcon size={22} style={{ color: cfg.color }}/>
          </div>
          <div>
            <p className="text-xs font-mono mb-0.5" style={{ color: cfg.color, opacity: 0.7 }}>PRIMARY DIAGNOSIS</p>
            <p className="text-xl font-semibold" style={{ color: cfg.color }}>{primary.diagnosis}</p>
            <p className="text-xs font-mono mt-0.5" style={{ color: cfg.color, opacity: 0.6 }}>
              Confidence: {primary.confidence}%
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs font-mono mb-1" style={{ color: cfg.color, opacity: 0.6 }}>RISK LEVEL</p>
          <p className="font-display text-4xl tracking-widest" style={{ color: cfg.color }}>{riskLevel.toUpperCase()}</p>
        </div>
      </motion.div>

      {/* Recommendation */}
      <div className="rounded-xl p-4 flex gap-3"
        style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)' }}>
        <FileText size={16} className="mt-0.5 flex-shrink-0" style={{ color: '#3b82f6' }}/>
        <div>
          <p className="text-xs font-mono mb-1" style={{ color: 'rgba(59,130,246,0.7)' }}>CLINICAL RECOMMENDATION</p>
          <p className="text-sm text-stone-300 leading-relaxed">{recommendation}</p>
        </div>
      </div>

      {/* Feature grid */}
      <div>
        <p className="text-xs font-mono mb-3" style={{ color: 'rgba(255,255,255,0.3)' }}>EXTRACTED ECG FEATURES</p>
        <div className="grid grid-cols-3 gap-2">
          {featureItems.map((f, i) => (
            <motion.div key={f.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.05 }}
              className="rounded-xl p-3"
              style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${f.normal ? 'rgba(0,210,150,0.15)' : 'rgba(245,158,11,0.25)'}` }}>
              <p className="text-[10px] font-mono mb-1" style={{ color: 'rgba(255,255,255,0.35)' }}>{f.label}</p>
              <p className="text-base font-mono font-medium" style={{ color: f.normal ? '#00d296' : '#f59e0b' }}>{f.value}</p>
              <p className="text-[9px] font-mono mt-0.5" style={{ color: f.normal ? 'rgba(0,210,150,0.5)' : 'rgba(245,158,11,0.6)' }}>
                {f.normal ? 'NORMAL' : 'FLAGGED'}
              </p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Probability bar chart */}
      <div className="glass rounded-2xl p-5">
        <p className="text-xs font-mono mb-4" style={{ color: 'rgba(255,255,255,0.3)' }}>DIFFERENTIAL DIAGNOSIS — PROBABILITY DISTRIBUTION</p>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={barData} layout="vertical" margin={{ left: 0, right: 16, top: 0, bottom: 0 }}>
            <XAxis type="number" domain={[0,100]} tick={{ fill: 'rgba(255,255,255,0.25)', fontSize: 10, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} unit="%"/>
            <YAxis type="category" dataKey="diagnosis" width={145} tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false}/>
            <Tooltip content={<CustomTooltip/>}/>
            <Bar dataKey="value" radius={[0,4,4,0]}>
              {barData.map((d, i) => <Cell key={i} fill={d.fill} fillOpacity={i === 0 ? 1 : 0.5}/>)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Footer disclaimer */}
      <p className="text-center text-[10px] font-mono" style={{ color: 'rgba(255,255,255,0.2)' }}>
        MUSK AI output is advisory only · Clinician sign-off required before any clinical action · Research Prototype · NRIC 2026
      </p>
    </motion.div>
  )
}
