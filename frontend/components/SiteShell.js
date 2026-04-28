import Link from 'next/link'
import PipelineAnimation from './PipelineAnimation'

const navItems = [
  { href: '/', label: 'Overview' },
  { href: '/demo', label: 'Live Demo' },
  { href: '/architecture', label: 'Architecture' },
  { href: '/integrations', label: 'Integrations' },
]

export default function SiteShell({
  activePath = '/',
  eyebrow,
  title,
  subtitle,
  children,
  topRight,
  impactStrip,
  heroNote,
}) {
  return (
    <div style={styles.page}>
      <div style={styles.glowA} />
      <div style={styles.glowB} />

      <div style={styles.shell}>
        <header style={styles.header}>
          <div>
            <div style={styles.brand}>CascadeIQ</div>
            <div style={styles.tagline}>Real-time disruption intelligence</div>
          </div>

          <nav style={styles.nav}>
            {navItems.map((item) => {
              const active = item.href === activePath
              return (
                <Link key={item.href} href={item.href} style={{...styles.navLink, ...(active ? styles.navLinkActive : {})}}>
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <div style={styles.headerRight}>{topRight}</div>
        </header>

        <section style={styles.hero}>
          <div style={styles.heroLeft}>
            {eyebrow ? <div style={styles.eyebrow}>{eyebrow}</div> : null}
            <h1 style={styles.title}>{title}</h1>
            <p style={styles.subtitle}>{subtitle}</p>
            {heroNote ? <div style={styles.heroNote}>{heroNote}</div> : null}
            <div style={styles.heroKpis}>{/* reserved for small KPI pills if needed */}</div>
          </div>

          <div style={styles.heroRight}>
            <div style={styles.judgeCard}>
              <div style={styles.judgeLabel}>Operational view</div>
              <div style={styles.judgeValue}>One click · Full pipeline trace</div>
              <div style={styles.judgeSub}>Simulate, inspect, and capture impact in seconds.</div>
              <div style={styles.heroCTA}>{topRight}</div>
            </div>
            <div style={styles.pipelineAnim} aria-hidden>
              <PipelineAnimation />
            </div>
          </div>
        </section>

        {impactStrip ? <div style={styles.impactStrip}>{impactStrip}</div> : null}

        {children}
      </div>
    </div>
  )
}

export function SectionCard({ title, children, style }) {
  return (
    <section style={{...styles.card, ...style}}>
      <div style={styles.sectionTitle}>{title}</div>
      {children}
    </section>
  )
}

export function MetricPill({ label, value, accent }) {
  return (
    <div style={{...styles.metric, ...(accent ? styles.metricAccent : {})}}>
      <div style={styles.metricLabel}>{label}</div>
      <div style={styles.metricValue}>{value}</div>
    </div>
  )
}

export function StatRow({ items }) {
  return (
    <div style={styles.statRow}>
      {items.map((item) => (
        <div key={item.label} style={styles.statCard}>
          <div style={styles.statLabel}>{item.label}</div>
          <div style={styles.statValue}>{item.value}</div>
          {item.sub ? <div style={styles.statSub}>{item.sub}</div> : null}
        </div>
      ))}
    </div>
  )
}

const styles = {
  page: {
    minHeight: '100vh',
    background: 'radial-gradient(circle at top left, #14213d 0%, #090b14 45%, #05070c 100%)',
    color: '#eef2ff',
    position: 'relative',
    overflow: 'hidden',
    fontFamily: 'Inter, Segoe UI, Arial, sans-serif',
  },
  glowA: {
    position: 'absolute',
    width: 360,
    height: 360,
    borderRadius: '50%',
    background: 'rgba(34,197,94,0.18)',
    filter: 'blur(50px)',
    top: -80,
    right: 40,
  },
  glowB: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: '50%',
    background: 'rgba(249,115,22,0.14)',
    filter: 'blur(60px)',
    bottom: -100,
    left: -60,
  },
  shell: {
    position: 'relative',
    zIndex: 1,
    maxWidth: 1280,
    margin: '0 auto',
    padding: '24px 24px 48px',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 18,
    padding: '12px 0 26px',
    flexWrap: 'wrap',
  },
  brand: {
    fontSize: 18,
    fontWeight: 900,
    letterSpacing: '0.18em',
    textTransform: 'uppercase',
    color: '#e0f2fe',
  },
  tagline: {
    marginTop: 6,
    fontSize: 12,
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: '0.18em',
  },
  nav: {
    display: 'flex',
    gap: 10,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  navLink: {
    color: '#cbd5e1',
    textDecoration: 'none',
    padding: '10px 14px',
    borderRadius: 999,
    border: '1px solid rgba(148,163,184,0.14)',
    background: 'rgba(15,23,42,0.55)',
    transition: 'all 0.2s ease',
    fontSize: 14,
  },
  navLinkActive: {
    color: '#07111f',
    background: 'linear-gradient(135deg, #86efac 0%, #22c55e 100%)',
    borderColor: 'rgba(34,197,94,0.45)',
    boxShadow: '0 12px 32px rgba(34,197,94,0.18)',
  },
  headerRight: {
    minWidth: 140,
    display: 'flex',
    justifyContent: 'flex-end',
  },
  hero: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 24,
    marginBottom: 24,
    padding: '14px 0 14px',
  },
  eyebrow: {
    textTransform: 'uppercase',
    letterSpacing: '0.18em',
    fontSize: 12,
    color: '#7dd3fc',
    marginBottom: 10,
  },
  title: {
    fontSize: 'clamp(32px, 4vw, 58px)',
    lineHeight: 1.02,
    margin: 0,
    maxWidth: 900,
  },
  subtitle: {
    marginTop: 14,
    maxWidth: 840,
    color: '#cbd5e1',
    fontSize: 16,
    lineHeight: 1.6,
  },
  impactStrip: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
    gap: 14,
    marginBottom: 22,
    padding: 16,
    borderRadius: 22,
    border: '1px solid rgba(34,197,94,0.18)',
    background: 'linear-gradient(135deg, rgba(15,23,42,0.88), rgba(2,6,23,0.72))',
    boxShadow: '0 24px 70px rgba(0,0,0,0.28)',
  },
  card: {
    background: 'rgba(15, 23, 42, 0.72)',
    border: '1px solid rgba(148, 163, 184, 0.18)',
    borderRadius: 24,
    padding: 22,
    boxShadow: '0 22px 60px rgba(0,0,0,0.24)',
    backdropFilter: 'blur(14px)',
    marginBottom: 20,
  },
  sectionTitle: {
    textTransform: 'uppercase',
    letterSpacing: '0.14em',
    fontSize: 12,
    color: '#93c5fd',
    marginBottom: 14,
  },
  metric: {
    background: 'rgba(2, 6, 23, 0.45)',
    border: '1px solid rgba(148,163,184,0.15)',
    borderRadius: 16,
    padding: 14,
  },
  metricAccent: {
    borderColor: 'rgba(34,197,94,0.55)',
    background: 'rgba(34,197,94,0.12)',
  },
  metricLabel: {
    fontSize: 12,
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    marginBottom: 6,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: 800,
  },
  statRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: 14,
  },
  statCard: {
    padding: 18,
    borderRadius: 18,
    border: '1px solid rgba(148,163,184,0.16)',
    background: 'linear-gradient(180deg, rgba(30,41,59,0.82), rgba(15,23,42,0.9))',
  },
  statLabel: {
    fontSize: 11,
    letterSpacing: '0.14em',
    textTransform: 'uppercase',
    color: '#93c5fd',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 900,
    marginBottom: 4,
  },
  statSub: {
    color: '#94a3b8',
    fontSize: 13,
  },
  heroLeft: {
    flex: 1,
    minWidth: 420,
  },
  heroRight: {
    width: 360,
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    alignItems: 'stretch',
  },
  judgeCard: {
    padding: 18,
    borderRadius: 18,
    background: 'linear-gradient(180deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01))',
    border: '1px solid rgba(148,163,184,0.06)',
    boxShadow: '0 18px 46px rgba(2,6,23,0.48)',
    textAlign: 'center',
  },
  judgeLabel: {
    fontSize: 11,
    color: '#86efac',
    textTransform: 'uppercase',
    letterSpacing: '0.12em',
    marginBottom: 8,
  },
  judgeValue: {
    fontSize: 20,
    fontWeight: 900,
    marginBottom: 6,
  },
  judgeSub: {
    color: '#cbd5e1',
    marginBottom: 12,
  },
  heroCTA: { display: 'flex', justifyContent: 'center' },
  heroNote: {
    marginTop: 16,
    padding: '14px 16px',
    borderRadius: 18,
    border: '1px solid rgba(248,113,113,0.2)',
    background: 'linear-gradient(135deg, rgba(127,29,29,0.58), rgba(15,23,42,0.78))',
    color: '#fecaca',
    fontSize: 15,
    lineHeight: 1.6,
    maxWidth: 760,
  },
  pipelineAnim: { marginTop: 8, height: 26, display: 'flex', alignItems: 'center', gap: 8 },
  pipeLineBar: {
    height: 6,
    borderRadius: 999,
    width: '100%',
    background: 'linear-gradient(90deg, rgba(34,197,94,0.9), rgba(56,189,248,0.8), rgba(96,165,250,0.65))',
    boxShadow: '0 8px 24px rgba(34,197,94,0.12)',
    animation: 'flow 3s linear infinite',
  },
  // keyframes fallback for inline styles; Next will ignore but some browsers will respect global
  '@keyframes flow': {},
}