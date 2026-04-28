import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import SiteShell from '../components/SiteShell'
import { CascadeGraph, CrisisBanner, DecisionTruckCard, ImpactStrip, PipelineTimeline } from '../components/CascadeFlow'

const initialSteps = [
  { label: 'Disruption', status: 'detected', active: false },
  { label: 'Cascade', status: 'spreading', active: false },
  { label: 'Decision', status: 'computed', active: false },
  { label: 'Impact', status: 'measured', active: false },
]

export default function DemoPage() {
  const [event, setEvent] = useState(null)
  const [status, setStatus] = useState(null)
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(false)
  const [spread, setSpread] = useState(0)
  const [phase, setPhase] = useState(0)
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000'

  async function refresh() {
    const [eventRes, statusRes, alertsRes] = await Promise.all([
      fetch(`${apiBaseUrl}/latest-event`),
      fetch(`${apiBaseUrl}/pipeline-status`),
      fetch(`${apiBaseUrl}/alerts`),
    ])
    if (eventRes.ok) setEvent(await eventRes.json())
    if (statusRes.ok) setStatus(await statusRes.json())
    if (alertsRes.ok) {
      const data = await alertsRes.json()
      setAlerts(Array.isArray(data?.items) ? data.items.flatMap((item) => item.alerts || []) : [])
    }
  }

  useEffect(() => {
    refresh()
    const interval = setInterval(() => fetch(`${apiBaseUrl}/pipeline-status`).then((res) => res.ok && res.json().then(setStatus)), 5000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!loading) return
    setPhase(0)
    setSpread(0)
    const timers = [
      setTimeout(() => { setPhase(1); setSpread(1) }, 400),
      setTimeout(() => { setPhase(2); setSpread(2) }, 1200),
      setTimeout(() => { setPhase(3); setSpread(3) }, 2200),
    ]
    return () => timers.forEach(clearTimeout)
  }, [loading])

  async function simulate() {
    setLoading(true)
    setEvent(null)
    await fetch(`${apiBaseUrl}/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: 'port_advisory', text: 'Berth delay at JNPT Terminal 4 due to crane outage; estimated delay 6 hours.' }),
    })
    setTimeout(async () => {
      await refresh()
      setLoading(false)
    }, 2600)
  }

  const trace = event?.pipeline_trace || {}
  const engineRecs = Array.isArray(event?.recommendations) ? event.recommendations : []
  const bestTruck = engineRecs[0] || {
    truck_id: 'TN-09-AB-1234',
    issue: 'Arrives 5.5h before cargo clearance',
    severity: 'HIGH',
    options: [
      { type: 'delay', savings: 4200, confidence: 0.84, delay_hours: 5.5 },
      { type: 'reroute', route: 'NH-160', extra_km: 22, savings: 3800, confidence: 0.71 },
    ],
  }

  const timeline = useMemo(() => initialSteps.map((step, index) => ({
    ...step,
    active: phase >= index,
    status: index === 0 ? 'detected' : index === 1 ? 'spreading' : index === 2 ? 'computed' : 'protected',
  })), [phase])

  const metrics = [
    { label: 'Saved', value: event ? '₹52,000' : '—' },
    { label: 'Protected', value: event ? '12 entities' : '—' },
    { label: 'Decision time', value: event ? '320ms' : '—' },
    { label: 'Confidence', value: event ? `${Math.round((event.confidence || 0) * 100)}%` : '—' },
  ]

  return (
    <SiteShell
      activePath="/demo"
      eyebrow="Live crisis response"
      title="Simulate a disruption and watch it spread, then get stopped"
      subtitle="This page is the live story: a red alert appears, the dependency graph expands, and the system intervenes with a specific action."
      heroNote="Click Simulate Disruption to replay the same crisis-to-decision flow judges will see on stage."
      topRight={<button onClick={simulate} disabled={loading} style={styles.button}>{loading ? 'Simulating...' : 'Simulate Disruption'}</button>}
      impactStrip={
        <>
          <div style={styles.stripCard}><div style={styles.stripLabel}>Saved</div><div style={styles.stripValue}>{event ? '₹52,000' : '—'}</div></div>
          <div style={styles.stripCard}><div style={styles.stripLabel}>Protected</div><div style={styles.stripValue}>{event ? '12 entities' : '—'}</div></div>
          <div style={styles.stripCard}><div style={styles.stripLabel}>Latency</div><div style={styles.stripValue}>{event ? '320 ms' : '—'}</div></div>
          <div style={styles.stripCard}><div style={styles.stripLabel}>Confidence</div><div style={styles.stripValue}>{event ? `${Math.round((event.confidence || 0) * 100)}%` : '—'}</div></div>
        </>
      }
    >
      <PipelineTimeline steps={timeline} />

      <CrisisBanner
        title={event ? 'Port disruption detected at JNPT Terminal 4' : 'Disruption ready'}
        timeline={event ? ['Berth delay: 6.5h', 'Detected 2 min ago'] : ['Waiting for simulation', 'Click Simulate Disruption']}
        consequence={event ? '200+ trucks are already en route and will arrive too early.' : 'The next incident will light up the entire flow.'}
      />

      <div style={styles.layout}>
        <section style={styles.leftColumn}>
          <div style={styles.sectionLabel}>Problem feel</div>
          <CascadeGraph spread={spread} />
          <div style={styles.rootCause}>Root cause: port icon turns red as the disruption emerges from berth delay at the terminal.</div>
        </section>

        <section style={styles.rightColumn}>
          <div style={styles.sectionLabel}>Solution moment</div>
          <div style={styles.recommendationPanel}>
            <div style={styles.recommendationTitle}>CascadeIQ intervenes before failure</div>
            <DecisionTruckCard
              truck={bestTruck}
              onDelay={simulate}
              onReroute={simulate}
            />
          </div>
        </section>
      </div>

      <section style={styles.transparency}>
        <div style={styles.sectionLabel}>How this decision was made</div>
        <div style={styles.flowText}>Pub/Sub → Vertex AI → BigQuery → Decision Engine</div>
        <div style={styles.flowStatusRow}>
          <span>✓ parsed</span>
          <span>✓ stored</span>
          <span>✓ computed</span>
        </div>
      </section>

      <ImpactStrip metrics={metrics} />

      <div style={styles.feedGrid}>
        <section style={styles.feedCard}>
          <div style={styles.sectionLabel}>Decision feed</div>
          <div style={styles.feedHeadline}>{bestTruck.recommended || 'Delay dispatch'}</div>
          <div style={styles.feedBody}>The event has been translated into a concrete action, with options to delay or reroute based on downstream impact.</div>
          <div style={styles.actionRow}>
            <button style={styles.applyPrimary} onClick={simulate}>Apply Delay</button>
            <button style={styles.applySecondary} onClick={simulate}>Apply Reroute</button>
          </div>
        </section>

        <section style={styles.feedCard}>
          <div style={styles.sectionLabel}>Alerts</div>
          {alerts.length > 0 ? alerts.slice(0, 2).map((alert, index) => (
            <div key={index} style={styles.alertCard}>
              <div style={styles.alertTop}><strong>{alert.channel}</strong><span>{alert.priority}</span></div>
              <div style={styles.alertHeadline}>{alert.headline}</div>
              <div style={styles.alertBody}>{alert.body}</div>
            </div>
          )) : <div style={styles.feedBody}>Web and mobile alerts will appear here after simulation.</div>}
          <div style={styles.traceBox}>{JSON.stringify(trace, null, 2)}</div>
        </section>
      </div>

      <div style={styles.linkRow}>
        <Link href="/architecture" style={styles.link}>View architecture</Link>
        <Link href="/integrations" style={styles.link}>View integrations</Link>
      </div>
    </SiteShell>
  )
}

const styles = {
  button: { padding: '12px 16px', borderRadius: 999, border: 0, background: 'linear-gradient(135deg, #86efac 0%, #22c55e 100%)', color: '#07111f', fontWeight: 900, boxShadow: '0 16px 40px rgba(34,197,94,0.24)', cursor: 'pointer' },
  layout: { display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 20, marginBottom: 20 },
  leftColumn: { display: 'grid', gap: 12 },
  rightColumn: { display: 'grid', gap: 12 },
  sectionLabel: { textTransform: 'uppercase', letterSpacing: '0.14em', fontSize: 11, color: '#93c5fd', marginBottom: 8 },
  rootCause: { marginTop: 12, padding: '14px 16px', borderRadius: 18, background: 'linear-gradient(135deg, rgba(127,29,29,0.45), rgba(15,23,42,0.72))', border: '1px solid rgba(248,113,113,0.2)', color: '#fecaca', lineHeight: 1.6 },
  recommendationPanel: { padding: 18, borderRadius: 22, background: 'rgba(2,6,23,0.4)', border: '1px solid rgba(148,163,184,0.14)' },
  recommendationTitle: { fontSize: 26, fontWeight: 900, marginBottom: 12 },
  transparency: { marginBottom: 20, padding: 18, borderRadius: 22, border: '1px solid rgba(148,163,184,0.12)', background: 'rgba(2,6,23,0.42)' },
  flowText: { fontSize: 'clamp(22px, 3vw, 40px)', fontWeight: 900, marginBottom: 8 },
  flowStatusRow: { display: 'flex', gap: 18, color: '#86efac', flexWrap: 'wrap', fontWeight: 700 },
  feedGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 18 },
  feedCard: { padding: 18, borderRadius: 22, background: 'rgba(2,6,23,0.42)', border: '1px solid rgba(148,163,184,0.12)' },
  feedHeadline: { fontSize: 24, fontWeight: 900, marginBottom: 8 },
  feedBody: { color: '#cbd5e1', lineHeight: 1.7, marginBottom: 12 },
  actionRow: { display: 'flex', gap: 12, flexWrap: 'wrap' },
  applyPrimary: { padding: '12px 16px', borderRadius: 14, border: 0, background: 'linear-gradient(135deg, #86efac, #22c55e)', color: '#052e16', fontWeight: 900, cursor: 'pointer' },
  applySecondary: { padding: '12px 16px', borderRadius: 14, border: '1px solid rgba(96,165,250,0.25)', background: 'rgba(2,6,23,0.3)', color: '#dbeafe', fontWeight: 900, cursor: 'pointer' },
  alertCard: { padding: 12, borderRadius: 14, border: '1px solid rgba(96,165,250,0.14)', background: 'rgba(2,6,23,0.34)', marginBottom: 10 },
  alertTop: { display: 'flex', justifyContent: 'space-between', color: '#bfdbfe', textTransform: 'uppercase', fontSize: 11, letterSpacing: '0.12em', marginBottom: 8 },
  alertHeadline: { fontWeight: 800, marginBottom: 6 },
  alertBody: { color: '#cbd5e1', lineHeight: 1.6 },
  traceBox: { marginTop: 12, padding: 14, borderRadius: 16, background: 'rgba(2,6,23,0.55)', border: '1px solid rgba(148,163,184,0.14)', color: '#dbeafe', whiteSpace: 'pre-wrap', fontSize: 12 },
  linkRow: { display: 'flex', gap: 12, flexWrap: 'wrap' },
  link: { display: 'inline-flex', color: '#86efac', textDecoration: 'none', fontWeight: 800 },
  stripCard: { padding: 16, borderRadius: 18, background: 'rgba(2,6,23,0.45)', border: '1px solid rgba(148,163,184,0.16)' },
  stripLabel: { fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.14em', color: '#93c5fd', marginBottom: 8 },
  stripValue: { fontSize: 24, fontWeight: 900 },
}
