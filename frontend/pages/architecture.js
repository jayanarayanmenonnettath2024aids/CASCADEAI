import Link from 'next/link'
import SiteShell, { SectionCard, StatRow } from '../components/SiteShell'

const stages = [
  { title: 'Ingestion', desc: 'Pub/Sub topics collect advisories, vessel updates, traffic, and weather signals.' },
  { title: 'AI Parsing', desc: 'Vertex AI extracts structured disruptions and recommends mitigation paths.' },
  { title: 'Fusion', desc: 'Confidence, severity, and loss estimates are combined into a single event view.' },
  { title: 'Storage', desc: 'BigQuery stores raw and processed records for reporting and future analysis.' },
]

export default function ArchitecturePage() {
  return (
    <SiteShell
      activePath="/architecture"
      eyebrow="System architecture"
      title="Pipeline architecture overview"
      subtitle="Four-step pipeline: ingestion, AI parsing, fusion, and storage."
      topRight={<Link href="/integrations" style={styles.button}>Integration details</Link>}
    >
      <div style={styles.banner}>Concise architecture overview for technical review and demo context.</div>
      <StatRow
        items={[
          { label: 'Input sources', value: '4', sub: 'advisory, vessel, traffic, weather' },
          { label: 'Storage', value: 'BigQuery', sub: 'raw + processed tables' },
          { label: 'AI layer', value: 'Vertex AI', sub: 'Gemini parsing and fusion' },
        ]}
      />

      <div style={styles.grid}>
        {stages.map((stage, index) => (
          <SectionCard key={stage.title} title={`${String(index + 1).padStart(2, '0')} · ${stage.title}`}>
            <div style={styles.stageText}>{stage.desc}</div>
          </SectionCard>
        ))}
      </div>
    </SiteShell>
  )
}

const styles = {
  button: {
    padding: '12px 16px',
    borderRadius: 999,
    background: 'linear-gradient(135deg, #60a5fa 0%, #2563eb 100%)',
    color: '#fff',
    textDecoration: 'none',
    fontWeight: 900,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: 20,
  },
  banner: {
    marginBottom: 18,
    padding: '14px 16px',
    borderRadius: 16,
    border: '1px solid rgba(34,197,94,0.18)',
    background: 'linear-gradient(135deg, rgba(34,197,94,0.1), rgba(59,130,246,0.06))',
    color: '#a7f3d0',
    fontWeight: 800,
  },
  stageText: {
    color: '#cbd5e1',
    lineHeight: 1.7,
    minHeight: 96,
  },
}
