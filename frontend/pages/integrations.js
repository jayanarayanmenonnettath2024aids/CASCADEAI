import Link from 'next/link'
import SiteShell, { SectionCard, StatRow } from '../components/SiteShell'

export default function IntegrationsPage() {
  return (
    <SiteShell
      activePath="/integrations"
      eyebrow="Integration map"
      title="Integration map"
      subtitle="Repository integration points, endpoints, and runtime variables."
      topRight={<Link href="/demo" style={styles.button}>Open Live Demo</Link>}
    >
      <div style={styles.banner}>Integration endpoints and configuration for local and GCP modes.</div>
      <StatRow
        items={[
          { label: 'Frontend', value: 'Cascade-web', sub: 'Next.js presentation layer' },
          { label: 'AI engine', value: 'casecase-ai-work', sub: 'recommendation generator' },
          { label: 'Bridge', value: 'GSC backend', sub: 'route + compatibility API' },
        ]}
      />

      <div style={styles.grid}>
        <SectionCard title="Connection contract">
          <ul style={styles.list}>
            <li>Frontend calls `POST /simulate` for a one-click demo flow.</li>
            <li>Backend exposes `POST /recommendations` for engine-style output.</li>
            <li>`AI_ENGINE_URL` can forward requests to port `8050` on the external repo.</li>
            <li>`NEXT_PUBLIC_API_BASE_URL` points the UI at the backend.</li>
          </ul>
        </SectionCard>

        <SectionCard title="Judging takeaway">
          <div style={styles.text}>The product is organized as separate overview, demo, architecture, and integration pages so the path through the system stays clear.</div>
        </SectionCard>
      </div>
    </SiteShell>
  )
}

const styles = {
  button: {
    padding: '12px 16px',
    borderRadius: 999,
    background: 'linear-gradient(135deg, #86efac 0%, #22c55e 100%)',
    color: '#07111f',
    textDecoration: 'none',
    fontWeight: 900,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 20,
  },
  banner: {
    marginBottom: 18,
    padding: '14px 16px',
    borderRadius: 16,
    border: '1px solid rgba(59,130,246,0.18)',
    background: 'linear-gradient(135deg, rgba(59,130,246,0.1), rgba(34,197,94,0.06))',
    color: '#bfdbfe',
    fontWeight: 800,
  },
  list: {
    margin: 0,
    paddingLeft: 18,
    color: '#cbd5e1',
    lineHeight: 1.9,
  },
  text: {
    color: '#cbd5e1',
    lineHeight: 1.8,
  },
}
