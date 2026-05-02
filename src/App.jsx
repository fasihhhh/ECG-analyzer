import { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, Activity, Zap, ChevronRight, RotateCcw, Download } from 'lucide-react'
import { parseECGcsv, extractFeatures, runInference, generateSampleECG } from './lib/ecgEngine.js'
import ECGWaveform from './components/ECGWaveform.jsx'
import DiagnosisReport from './components/DiagnosisReport.jsx'
import './index.css'

const SAMPLES = [
  { id: 'normal', label: 'Normal Sinus',       color: '#00d296', desc: '72 bpm · Regular rhythm' },
  { id: 'afib',   label: 'Atrial Fibrillation', color: '#f59e0b', desc: '110 bpm · Irregular RR' },
  { id: 'stemi',  label: 'STEMI',               color: '#ff4d6d', desc: '95 bpm · ST elevation' },
  { id: 'nstemi', label: 'Non-STEMI',           color: '#ff4d6d', desc: '88 bpm · ST depression' },
  { id: 'angina', label: 'Stable Angina',       color: '#f59e0b', desc: '78 bpm · Mild ischemia' },
]

const STEPS = ['Signal Preprocessing', 'R-Peak Detection', 'Feature Extraction', 'Inference Engine', 'Report Generation']

export default function App() {
  const [screen, setScreen] = useState('landing') // landing | analyzing | result
  const [csvData, setCsvData] = useState(null)
  const [result, setResult] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [analysisStep, setAnalysisStep] = useState(0)
  const [selectedSample, setSelectedSample] = useState(null)
  const [patientName, setPatientName] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const fileRef = useRef()

  const processCSV = useCallback(async (text, sampleId) => {
    setScreen('analyzing')
    setAnalyzing(true)
    setAnalysisStep(0)

    // Animate through steps
    for (let i = 0; i < STEPS.length; i++) {
      await new Promise(r => setTimeout(r, 420 + i * 180))
      setAnalysisStep(i + 1)
    }

    try {
      const raw = parseECGcsv(text)
      const features = extractFeatures(raw)
      const inference = runInference(features)
      setResult(inference)
      setSelectedSample(sampleId)
      setCsvData(text)
      await new Promise(r => setTimeout(r, 400))
      setScreen('result')
    } catch (e) {
      alert('Could not parse ECG file. Please use a valid CSV with time,voltage columns.')
      setScreen('landing')
    }
    setAnalyzing(false)
  }, [])

  const loadSample = (sampleId) => {
    const csv = generateSampleECG(sampleId)
    const s = SAMPLES.find(s => s.id === sampleId)
    setPatientName(s?.label + ' — Sample ECG')
    processCSV(csv, sampleId)
  }

  const handleFile = (file) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = e => {
      setPatientName(file.name.replace('.csv',''))
      processCSV(e.target.result, 'uploaded')
    }
    reader.readAsText(file)
  }

  const reset = () => { setScreen('landing'); setResult(null); setCsvData(null); setPatientName(''); setAnalysisStep(0) }

  const downloadReport = () => {
    if (!result) return
    const lines = [
      'MUSK AI — ECG Analysis Report',
      '================================',
      `Patient: ${patientName}`,
      `Date: ${new Date().toLocaleString()}`,
      '',
      `PRIMARY DIAGNOSIS: ${result.primary.diagnosis}`,
      `CONFIDENCE: ${result.primary.confidence}%`,
      `RISK LEVEL: ${result.riskLevel}`,
      '',
      'RECOMMENDATION:',
      result.recommendation,
      '',
      'ECG FEATURES:',
      `Heart Rate: ${result.features.heartRate} bpm`,
      `QRS Duration: ${result.features.qrsDuration} ms`,
      `PR Interval: ${result.features.prInterval} ms`,
      `ST Deviation: ${result.features.stDeviation} mV`,
      `RR Variability: ${(result.features.rrCv*100).toFixed(1)}%`,
      '',
      'DIFFERENTIAL DIAGNOSIS:',
      ...result.probabilities.map(([d,v]) => `  ${d}: ${v}%`),
      '',
      '--- MUSK AI is advisory only. Clinician sign-off required. ---',
      'Research Prototype · NRIC 2026 · King Edward Medical University',
    ].join('\n')
    const blob = new Blob([lines], { type: 'text/plain' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `MUSKAI_Report_${Date.now()}.txt`
    a.click()
  }

  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh' }}>
      <AnimatePresence mode="wait">

        {/* ── LANDING ── */}
        {screen === 'landing' && (
          <motion.div key="landing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="min-h-screen flex flex-col">

            {/* Nav */}
            <nav className="flex items-center justify-between px-8 py-5" style={{ borderBottom: '1px solid var(--border)' }}>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{ background: 'rgba(0,210,150,0.15)', border: '1px solid rgba(0,210,150,0.3)' }}>
                  <Activity size={15} style={{ color: '#00d296' }}/>
                </div>
                <span className="font-display text-xl tracking-widest text-white">MUSK AI</span>
              </div>
              <div className="flex items-center gap-2 text-[10px] font-mono px-3 py-1.5 rounded-full"
                style={{ background: 'rgba(0,210,150,0.08)', border: '1px solid rgba(0,210,150,0.2)', color: '#00d296' }}>
                <div className="pulse-dot" style={{ width: 6, height: 6 }}/>
                SYSTEM ONLINE · NRIC 2026
              </div>
            </nav>

            <main className="flex-1 flex flex-col items-center justify-center px-6 py-12 max-w-4xl mx-auto w-full">

              {/* Hero */}
              <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}
                className="text-center mb-12">
                <div className="inline-flex items-center gap-2 text-xs font-mono px-3 py-1.5 rounded-full mb-6"
                  style={{ background: 'rgba(0,210,150,0.08)', border: '1px solid rgba(0,210,150,0.2)', color: 'rgba(0,210,150,0.7)' }}>
                  <Zap size={10}/> AI-POWERED ECG ANALYSIS · TRACK B PROTOTYPE
                </div>
                <h1 className="font-display text-7xl md:text-9xl tracking-widest text-white mb-3">
                  MUSK<span style={{ color: '#00d296' }}>AI</span>
                </h1>
                <p className="text-lg text-stone-400 max-w-md mx-auto leading-relaxed">
                  AI-integrated ECG analyzer for early detection of cardiovascular disease
                </p>
                <p className="text-sm font-mono mt-2" style={{ color: 'rgba(255,255,255,0.2)' }}>
                  CNN · BiLSTM · Grad-CAM · 12-Lead Analysis
                </p>
              </motion.div>

              {/* Patient name */}
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
                className="w-full max-w-lg mb-6">
                <input
                  type="text"
                  placeholder="Patient name or ID (optional)"
                  value={patientName}
                  onChange={e => setPatientName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl text-sm font-mono text-stone-300 placeholder-stone-700 outline-none"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}
                />
              </motion.div>

              {/* Upload zone */}
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
                className="w-full max-w-lg mb-8"
                onDragOver={e => { e.preventDefault(); setDragOver(true) }}
                onDragLeave={() => setDragOver(false)}
                onDrop={e => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]) }}>
                <div
                  onClick={() => fileRef.current.click()}
                  className="rounded-2xl p-8 text-center cursor-pointer transition-all duration-200"
                  style={{
                    background: dragOver ? 'rgba(0,210,150,0.08)' : 'rgba(255,255,255,0.02)',
                    border: `1px dashed ${dragOver ? '#00d296' : 'rgba(255,255,255,0.1)'}`,
                  }}>
                  <Upload size={28} className="mx-auto mb-3" style={{ color: dragOver ? '#00d296' : 'rgba(255,255,255,0.2)' }}/>
                  <p className="text-sm text-stone-400 mb-1">Drop ECG CSV file here or click to upload</p>
                  <p className="text-xs font-mono" style={{ color: 'rgba(255,255,255,0.2)' }}>
                    Format: time,voltage columns · 500 Hz recommended
                  </p>
                </div>
                <input ref={fileRef} type="file" accept=".csv,.txt" className="hidden" onChange={e => handleFile(e.target.files[0])}/>
              </motion.div>

              {/* Sample ECGs */}
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
                className="w-full max-w-lg">
                <p className="text-xs font-mono mb-3 text-center" style={{ color: 'rgba(255,255,255,0.25)' }}>
                  OR SELECT A SAMPLE ECG — PHYSIONET-INSPIRED SYNTHETIC DATA
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {SAMPLES.map((s, i) => (
                    <motion.button key={s.id}
                      initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.55 + i * 0.06 }}
                      whileHover={{ x: 4 }} whileTap={{ scale: 0.98 }}
                      onClick={() => loadSample(s.id)}
                      className="flex items-center justify-between px-4 py-3 rounded-xl text-left transition-all"
                      style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full" style={{ background: s.color, boxShadow: `0 0 8px ${s.color}` }}/>
                        <div>
                          <p className="text-sm font-medium text-stone-200">{s.label}</p>
                          <p className="text-xs font-mono" style={{ color: 'rgba(255,255,255,0.3)' }}>{s.desc}</p>
                        </div>
                      </div>
                      <ChevronRight size={14} style={{ color: 'rgba(255,255,255,0.2)' }}/>
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            </main>

            <footer className="text-center py-4 text-[10px] font-mono" style={{ color: 'rgba(255,255,255,0.15)', borderTop: '1px solid var(--border)' }}>
              MUSK AI · Research Prototype · NRIC 2026 · King Edward Medical University · Advisory Use Only
            </footer>
          </motion.div>
        )}

        {/* ── ANALYZING ── */}
        {screen === 'analyzing' && (
          <motion.div key="analyzing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="min-h-screen flex flex-col items-center justify-center px-6">
            <div className="w-full max-w-sm text-center">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-8"
                style={{ background: 'rgba(0,210,150,0.1)', border: '1px solid rgba(0,210,150,0.3)' }}>
                <Activity size={28} style={{ color: '#00d296' }} className="animate-pulse"/>
              </div>
              <h2 className="font-display text-3xl tracking-widest text-white mb-2">ANALYZING</h2>
              <p className="text-xs font-mono mb-10" style={{ color: 'rgba(255,255,255,0.3)' }}>
                Processing ECG signal through MUSK AI pipeline
              </p>
              <div className="flex flex-col gap-3">
                {STEPS.map((step, i) => {
                  const done = analysisStep > i
                  const active = analysisStep === i
                  return (
                    <motion.div key={step}
                      initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl"
                      style={{
                        background: done ? 'rgba(0,210,150,0.08)' : active ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.02)',
                        border: `1px solid ${done ? 'rgba(0,210,150,0.3)' : 'rgba(255,255,255,0.06)'}`,
                        transition: 'all 0.3s'
                      }}>
                      <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                        style={{ background: done ? '#00d296' : 'rgba(255,255,255,0.08)' }}>
                        {done
                          ? <span className="text-[10px] text-black font-bold">✓</span>
                          : active
                            ? <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: '#00d296' }}/>
                            : <div className="w-2 h-2 rounded-full" style={{ background: 'rgba(255,255,255,0.2)' }}/>
                        }
                      </div>
                      <span className="text-sm font-mono" style={{ color: done ? '#00d296' : active ? '#e8f0f5' : 'rgba(255,255,255,0.3)' }}>
                        {step}
                      </span>
                    </motion.div>
                  )
                })}
              </div>
            </div>
          </motion.div>
        )}

        {/* ── RESULT ── */}
        {screen === 'result' && result && (
          <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="min-h-screen flex flex-col">

            {/* Top bar */}
            <div className="flex items-center justify-between px-6 py-4 flex-shrink-0"
              style={{ borderBottom: '1px solid var(--border)' }}>
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center"
                  style={{ background: 'rgba(0,210,150,0.1)', border: '1px solid rgba(0,210,150,0.3)' }}>
                  <Activity size={13} style={{ color: '#00d296' }}/>
                </div>
                <span className="font-display text-lg tracking-widest text-white">MUSK AI</span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={downloadReport}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-mono transition-all"
                  style={{ background: 'rgba(0,210,150,0.08)', border: '1px solid rgba(0,210,150,0.2)', color: '#00d296' }}>
                  <Download size={12}/> Export Report
                </button>
                <button onClick={reset}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-mono transition-all"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.5)' }}>
                  <RotateCcw size={12}/> New Analysis
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              <div className="max-w-4xl mx-auto px-6 py-8 flex flex-col gap-6">
                {/* Waveform */}
                <div>
                  <p className="text-xs font-mono mb-2" style={{ color: 'rgba(255,255,255,0.25)' }}>ECG WAVEFORM — LEAD II</p>
                  <ECGWaveform csvData={csvData} label="Lead II · 500 Hz"/>
                </div>
                {/* Diagnosis */}
                <DiagnosisReport result={result} patientName={patientName} recordType={SAMPLES.find(s=>s.id===selectedSample)?.label || 'Uploaded'}/>
              </div>
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  )
}
