import Link from 'next/link'
import SiteShell, { SectionCard, StatRow } from '../components/SiteShell'
import { CrisisBanner, CascadeGraph, DecisionTruckCard, PipelineTimeline, ImpactStrip } from '../components/CascadeFlow'

const sampleTruck = {
  truck_id: 'TN-09-AB-1234',
  issue: 'Arrives 5.5h before cargo clearance',
  severity: 'HIGH',
  options: [
    { type: 'delay', savings: 4200, confidence: 0.84, delay_hours: 5.5 },
    { type: 'reroute', route: 'NH-160', extra_km: 22, savings: 3800, confidence: 0.71 },
  ],
}

export default function Home() {
  return (
    <SiteShell
      activePath="/"
      eyebrow="CascadeIQ · Crisis response"
      title="From disruption to intervention in one flowing narrative"
      subtitle="The site is organized as a live incident story: detect the break, see the cascade, then watch the system stop it."
      heroNote="Every screen answers three questions: What broke? Who is affected? What should I do now?"
      topRight={<Link href="/demo" style={styles.heroButton}>Open Live Demo</Link>}
      impactStrip={
        <>
          <div style={styles.stripCard}><div style={styles.stripLabel}>Entities protected</div><div style={styles.stripValue}>12+</div></div>
          <div style={styles.stripCard}><div style={styles.stripLabel}>Loss prevented</div><div style={styles.stripValue}>₹52,000</div></div>
          <div style={styles.stripCard}><div style={styles.stripLabel}>Response latency</div><div style={styles.stripValue}>320 ms</div></div>
          <div style={styles.stripCard}><div style={styles.stripLabel}>Decision confidence</div><div style={styles.stripValue}>87%</div></div>
        </>
      }
    >
      <CrisisBanner
        title="Port disruption detected at JNPT Terminal 4"
        timeline={['Berth delay: 6.5h', 'Detected 2 min ago']}
        consequence="200+ trucks are already en route and will arrive too early."
      />

      <SectionCard title="This disruption is spreading">
        <CascadeGraph spread={3} />
        <StatRow
          items={[
            { label: 'Affected entities', value: '12', sub: 'trucks, warehouse, rail' },
            { label: 'Potential loss', value: '₹52,000', sub: 'if no action is taken' },
            { label: 'Idle-time risk', value: '5.5h', sub: 'waiting at the terminal' },
          ]}
        />
      </SectionCard>

      <div style={styles.grid}>
        <SectionCard title="CascadeIQ intervenes before failure">
          <DecisionTruckCard
            truck={sampleTruck}
            onDelay={() => {}}
            onReroute={() => {}}
          />
        </SectionCard>

        <SectionCard title="How this decision was made">
          <PipelineTimeline
            steps={[
              { label: 'Pub/Sub', status: 'ingested', active: true },
              { label: 'Vertex AI', status: 'parsed', active: true },
              { label: 'BigQuery', status: 'stored', active: true },
              { label: 'Decision Engine', status: 'computed', active: true },
            ]}
          />
          <div style={styles.textBlock}>
            Pub/Sub streams the disruption, Vertex AI extracts the signal, BigQuery stores the record, and the decision engine computes propagation and response.
          </div>
        </SectionCard>
      </div>

      <ImpactStrip
        metrics={[
          { label: 'Saved', value: '₹52,000' },
          { label: 'Protected', value: '12 entities' },
          { label: 'Decision time', value: '320ms' },
          { label: 'Confidence', value: '87%' },
        ]}
      />
    </SiteShell>
  )
}

const styles = {
  heroButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '12px 16px',
    borderRadius: 999,
    color: '#07111f',
    background: 'linear-gradient(135deg, #86efac 0%, #22c55e 100%)',
    textDecoration: 'none',
    fontWeight: 900,
    boxShadow: '0 16px 40px rgba(34,197,94,0.24)',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: 20,
    marginTop: 20,
  },
  textBlock: {
    color: '#cbd5e1',
    lineHeight: 1.7,
    marginBottom: 18,
  },
  linkRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 12,
  },
  linkCard: {
    padding: '12px 14px',
    borderRadius: 14,
    border: '1px solid rgba(148,163,184,0.18)',
    background: 'rgba(15,23,42,0.56)',
    color: '#e2e8f0',
    textDecoration: 'none',
    fontWeight: 700,
  },
  stripCard: {
    padding: 16,
    borderRadius: 18,
    background: 'rgba(2,6,23,0.45)',
    border: '1px solid rgba(148,163,184,0.16)',
  },
  stripLabel: {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: '0.14em',
    color: '#93c5fd',
    marginBottom: 8,
  },
  stripValue: {
    fontSize: 26,
    fontWeight: 900,
  },
}
