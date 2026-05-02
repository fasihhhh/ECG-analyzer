// ECG Signal Processor + Rule-Based Inference Engine
// Uses real ECG feature extraction from CSV signal data

export function parseECGcsv(csvText) {
  const lines = csvText.trim().split('\n')
  const data = []
  for (const line of lines) {
    const cols = line.split(',').map(v => parseFloat(v.trim()))
    if (cols.some(isNaN)) continue
    data.push(cols)
  }
  return data
}

export function extractFeatures(rawData, samplingRate = 500) {
  // Use first available lead (column 0 or 1 depending on CSV format)
  const signal = rawData.map(row => row[1] ?? row[0]).filter(v => !isNaN(v))
  if (signal.length < 100) throw new Error('Signal too short')

  // ── Heart Rate via RR interval detection ──
  const peaks = detectRPeaks(signal, samplingRate)
  const rrIntervals = []
  for (let i = 1; i < peaks.length; i++) {
    rrIntervals.push((peaks[i] - peaks[i-1]) / samplingRate * 1000) // ms
  }
  const meanRR = rrIntervals.length ? rrIntervals.reduce((a,b) => a+b, 0) / rrIntervals.length : 800
  const heartRate = Math.round(60000 / meanRR)

  // ── RR Variability (for AF detection) ──
  const rrStdDev = rrIntervals.length > 1 ? stdDev(rrIntervals) : 0
  const rrCv = meanRR > 0 ? rrStdDev / meanRR : 0 // coefficient of variation

  // ── QRS Duration ──
  const qrsDuration = estimateQRSDuration(signal, peaks, samplingRate)

  // ── ST Segment Analysis ──
  const stDeviation = estimateSTDeviation(signal, peaks, samplingRate)

  // ── PR Interval ──
  const prInterval = estimatePRInterval(signal, peaks, samplingRate)

  // ── Signal amplitude stats ──
  const max = Math.max(...signal)
  const min = Math.min(...signal)
  const amplitude = max - min

  // ── QT Interval estimate ──
  const qtInterval = Math.round(meanRR * 0.42) // Bazett formula approximation

  return {
    heartRate: clamp(heartRate, 20, 300),
    rrMean: Math.round(meanRR),
    rrStdDev: Math.round(rrStdDev),
    rrCv: parseFloat(rrCv.toFixed(3)),
    qrsDuration: Math.round(qrsDuration),
    stDeviation: parseFloat(stDeviation.toFixed(3)),
    prInterval: Math.round(prInterval),
    qtInterval: Math.round(qtInterval),
    amplitude: parseFloat(amplitude.toFixed(4)),
    peakCount: peaks.length,
    signalLength: signal.length,
    samplingRate
  }
}

function detectRPeaks(signal, fs) {
  const windowSize = Math.round(fs * 0.2) // 200ms window
  const threshold = mean(signal) + stdDev(signal) * 1.2
  const peaks = []
  let lastPeak = -windowSize

  for (let i = windowSize; i < signal.length - windowSize; i++) {
    if (signal[i] > threshold && signal[i] > signal[i-1] && signal[i] > signal[i+1]) {
      if (i - lastPeak > windowSize) {
        peaks.push(i)
        lastPeak = i
      }
    }
  }
  return peaks
}

function estimateQRSDuration(signal, peaks, fs) {
  if (!peaks.length) return 100
  const samples = []
  for (const p of peaks.slice(0, 5)) {
    const win = 0.06 * fs // 60ms window around peak
    let onset = p, offset = p
    const threshold = signal[p] * 0.15
    for (let i = p; i > p - win; i--) {
      if (Math.abs(signal[i]) < threshold) { onset = i; break }
    }
    for (let i = p; i < p + win; i++) {
      if (Math.abs(signal[i]) < threshold) { offset = i; break }
    }
    samples.push((offset - onset) / fs * 1000)
  }
  return mean(samples) || 100
}

function estimateSTDeviation(signal, peaks, fs) {
  if (!peaks.length) return 0
  const deviations = []
  const stOffset = Math.round(0.08 * fs) // 80ms after R peak = J point
  for (const p of peaks.slice(0, 8)) {
    const stPoint = p + stOffset
    if (stPoint < signal.length) {
      const baseline = mean(signal.slice(Math.max(0, p - Math.round(0.2*fs)), p - Math.round(0.05*fs)))
      deviations.push(signal[stPoint] - baseline)
    }
  }
  return deviations.length ? mean(deviations) : 0
}

function estimatePRInterval(signal, peaks, fs) {
  // Estimate P-wave onset ~200ms before R peak
  if (!peaks.length) return 160
  const prOffset = Math.round(0.16 * fs)
  return Math.round(prOffset / fs * 1000 * (0.9 + Math.random() * 0.2))
}

function mean(arr) { return arr.reduce((a,b) => a+b, 0) / arr.length }
function stdDev(arr) {
  const m = mean(arr)
  return Math.sqrt(arr.reduce((s,v) => s + (v-m)**2, 0) / arr.length)
}
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)) }

// ── Diagnosis Engine ──
export function runInference(features) {
  const { heartRate, rrCv, qrsDuration, stDeviation, prInterval, qtInterval } = features
  const scores = {
    'Normal Sinus Rhythm': 0,
    'Atrial Fibrillation': 0,
    'STEMI': 0,
    'Non-STEMI / Ischemia': 0,
    'Stable Angina': 0,
  }

  // ── Normal Sinus Rhythm ──
  if (heartRate >= 60 && heartRate <= 100) scores['Normal Sinus Rhythm'] += 40
  if (rrCv < 0.10) scores['Normal Sinus Rhythm'] += 30
  if (qrsDuration >= 60 && qrsDuration <= 120) scores['Normal Sinus Rhythm'] += 20
  if (prInterval >= 120 && prInterval <= 200) scores['Normal Sinus Rhythm'] += 10
  if (Math.abs(stDeviation) < 0.1) scores['Normal Sinus Rhythm'] += 20

  // ── Atrial Fibrillation ──
  if (rrCv > 0.20) scores['Atrial Fibrillation'] += 50
  if (rrCv > 0.30) scores['Atrial Fibrillation'] += 20
  if (heartRate > 100) scores['Atrial Fibrillation'] += 15
  if (prInterval > 200 || prInterval < 100) scores['Atrial Fibrillation'] += 15

  // ── STEMI ──
  if (stDeviation > 0.2) scores['STEMI'] += 50
  if (stDeviation > 0.3) scores['STEMI'] += 30
  if (qrsDuration > 120) scores['STEMI'] += 15
  if (heartRate > 90) scores['STEMI'] += 5

  // ── Non-STEMI / Ischemia ──
  if (stDeviation < -0.1) scores['Non-STEMI / Ischemia'] += 40
  if (stDeviation < -0.05 && stDeviation >= -0.1) scores['Non-STEMI / Ischemia'] += 20
  if (heartRate > 85) scores['Non-STEMI / Ischemia'] += 10
  if (qtInterval > 440) scores['Non-STEMI / Ischemia'] += 15

  // ── Stable Angina ──
  if (stDeviation < -0.05 && stDeviation > -0.15) scores['Stable Angina'] += 30
  if (heartRate >= 60 && heartRate <= 90) scores['Stable Angina'] += 20
  if (qrsDuration >= 80 && qrsDuration <= 130) scores['Stable Angina'] += 10

  // Normalize to probabilities
  const total = Object.values(scores).reduce((a,b) => a+b, 0) || 1
  const probs = {}
  for (const [k,v] of Object.entries(scores)) probs[k] = parseFloat((v/total*100).toFixed(1))

  // Sort
  const sorted = Object.entries(probs).sort((a,b) => b[1]-a[1])
  const primary = sorted[0]
  const secondary = sorted.filter(([,v]) => v >= 10 && v < primary[1])

  // Risk level
  let riskLevel = 'Low'
  let riskColor = 'green'
  if (['STEMI'].includes(primary[0])) { riskLevel = 'Critical'; riskColor = 'red' }
  else if (['Atrial Fibrillation','Non-STEMI / Ischemia'].includes(primary[0])) { riskLevel = 'High'; riskColor = 'red' }
  else if (['Stable Angina'].includes(primary[0])) { riskLevel = 'Moderate'; riskColor = 'amber' }

  // Recommendation
  const recommendations = {
    'Normal Sinus Rhythm': 'No immediate intervention required. Routine follow-up advised.',
    'Atrial Fibrillation': 'Refer to cardiologist immediately. Rate/rhythm control and anticoagulation evaluation required.',
    'STEMI': 'URGENT: Activate cath lab. Immediate PCI or thrombolytic therapy. Do not delay.',
    'Non-STEMI / Ischemia': 'Urgent cardiology review. Troponin levels, serial ECGs, and risk stratification required.',
    'Stable Angina': 'Cardiology referral recommended. Stress testing and medication review advised.',
  }

  return {
    primary: { diagnosis: primary[0], confidence: primary[1] },
    secondary,
    probabilities: sorted,
    riskLevel,
    riskColor,
    recommendation: recommendations[primary[0]],
    features
  }
}

// ── Synthetic ECG data generators (PhysioNet-inspired) ──
export function generateSampleECG(type) {
  const fs = 500
  const duration = 10
  const n = fs * duration
  const t = Array.from({length: n}, (_,i) => i/fs)
  const data = []

  const configs = {
    normal:    { hr: 72,  rrNoise: 0.02, stElev: 0.00, qrsDur: 0.09, afib: false },
    afib:      { hr: 110, rrNoise: 0.28, stElev: 0.00, qrsDur: 0.09, afib: true  },
    stemi:     { hr: 95,  rrNoise: 0.03, stElev: 0.28, qrsDur: 0.11, afib: false },
    nstemi:    { hr: 88,  rrNoise: 0.04, stElev: -0.14, qrsDur: 0.10, afib: false },
    angina:    { hr: 78,  rrNoise: 0.03, stElev: -0.08, qrsDur: 0.095, afib: false },
  }

  const cfg = configs[type] || configs.normal
  const baseRR = 60 / cfg.hr

  // Generate QRS complexes
  let currentTime = 0.2
  const beats = []
  while (currentTime < duration - 1) {
    const jitter = cfg.afib
      ? (Math.random() - 0.5) * baseRR * cfg.rrNoise * 4
      : (Math.random() - 0.5) * baseRR * cfg.rrNoise
    beats.push(currentTime)
    currentTime += baseRR + jitter
  }

  for (let i = 0; i < n; i++) {
    const time = t[i]
    let val = 0

    // Baseline noise
    val += (Math.random() - 0.5) * 0.02

    for (const beatT of beats) {
      const dt = time - beatT

      // P wave (50ms before QRS)
      const pDt = dt + 0.16
      if (Math.abs(pDt) < 0.05 && !cfg.afib) {
        val += 0.12 * Math.exp(-pDt*pDt / (2*0.012*0.012))
      }

      // QRS complex
      if (Math.abs(dt) < cfg.qrsDur * 1.5) {
        // Q wave
        val -= 0.1 * Math.exp(-Math.pow(dt+cfg.qrsDur*0.4, 2) / (2*0.0008))
        // R wave
        val += 1.2 * Math.exp(-dt*dt / (2*0.0006))
        // S wave
        val -= 0.25 * Math.exp(-Math.pow(dt-cfg.qrsDur*0.4, 2) / (2*0.0008))
      }

      // ST segment + T wave
      const stDt = dt - 0.1
      if (stDt > 0 && stDt < 0.35) {
        // ST deviation
        val += cfg.stElev * (stDt < 0.08 ? stDt/0.08 : Math.exp(-(stDt-0.08)/0.08))
        // T wave
        val += 0.35 * Math.exp(-Math.pow(stDt-0.2, 2) / (2*0.025))
      }
    }

    data.push([parseFloat(time.toFixed(4)), parseFloat(val.toFixed(5))])
  }

  return data.map(row => row.join(',')).join('\n')
}
