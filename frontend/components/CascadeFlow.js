export function CrisisBanner({title, timeline, consequence}){
  return (
    <div style={styles.banner}>
      <div style={styles.dot} />
      <div>
        <div style={styles.title}>{title}</div>
        <div style={styles.timeline}>{timeline.join(' • ')}</div>
        <div style={styles.consequence}>{consequence}</div>
      </div>
    </div>
  )
}

export function CascadeGraph({spread = 0}){
  const level = Math.max(0, Math.min(3, spread))
  return (
    <div style={styles.graphWrap}>
      <div style={styles.graphHeader}>Cascade map</div>
      <div style={styles.graph}>
        <Node label="Port" tone={level >= 0 ? 'red' : 'neutral'} style={{left: 20, top: 92}} />
        <Node label="Trucks" tone={level >= 1 ? 'orange' : 'neutral'} style={{left: 190, top: 52}} />
        <Node label="Warehouse" tone={level >= 2 ? 'yellow' : 'neutral'} style={{left: 360, top: 92}} />
        <Node label="Rail" tone={level >= 3 ? 'blue' : 'neutral'} style={{left: 530, top: 52}} />
        <Line x1={92} y1={128} x2={220} y2={86} active={level >= 1} delay={0} />
        <Line x1={260} y1={86} x2={390} y2={128} active={level >= 2} delay={0.4} />
        <Line x1={430} y1={128} x2={560} y2={86} active={level >= 3} delay={0.8} />
      </div>
    </div>
  )
}

export function DecisionTruckCard({truck, onDelay, onReroute}){
  const delayOption = truck.options?.find((option) => option.type === 'delay') || truck.options?.[0] || {}
  const rerouteOption = truck.options?.find((option) => option.type === 'reroute') || truck.options?.[1] || {}
  return (
    <div style={styles.card}>
      <div style={styles.cardTop}>
        <div>
          <div style={styles.truckId}>{truck.truck_id || 'Truck'}</div>
          <div style={styles.problem}>{truck.issue}</div>
        </div>
        <div style={styles.badge}>{truck.severity || 'HIGH'}</div>
      </div>

      <div style={styles.optionPrimary}>
        <div style={styles.optionLabel}>Primary option</div>
        <div style={styles.optionTitle}>{`Delay dispatch to 14:00`}</div>
        <div style={styles.optionMeta}>Save ₹{Number(delayOption.savings || 4200).toLocaleString('en-IN')} • Confidence {delayOption.confidence ?? 0.84}</div>
        <button style={styles.primaryButton} onClick={onDelay}>Apply Delay</button>
      </div>

      <div style={styles.optionSecondary}>
        <div style={styles.optionLabel}>Alternative</div>
        <div style={styles.optionTitle}>{`Reroute via ${rerouteOption.route || 'NH-160'}`}</div>
        <div style={styles.optionMeta}>+{rerouteOption.extra_km || 22} km • Save ₹{Number(rerouteOption.savings || 3800).toLocaleString('en-IN')} • Confidence {rerouteOption.confidence ?? 0.71}</div>
        <button style={styles.secondaryButton} onClick={onReroute}>Apply Reroute</button>
      </div>
    </div>
  )
}

export function PipelineTimeline({steps}){
  return (
    <div style={styles.pipeline}>
      {steps.map((step, index) => (
        <div key={step.label} style={styles.stepWrap}>
          <div style={{...styles.stepDot, ...(step.active ? styles.stepDotActive : {})}}>{index + 1}</div>
          <div style={styles.stepLabel}>{step.label}</div>
          <div style={styles.stepStatus}>{step.status}</div>
          {index < steps.length - 1 ? <div style={{...styles.connector, ...(step.active ? styles.connectorActive : {})}} /> : null}
        </div>
      ))}
    </div>
  )
}

export function ImpactStrip({metrics}){
  return (
    <div style={styles.impactStrip}>
      {metrics.map((metric) => (
        <div key={metric.label} style={styles.metricCard}>
          <div style={styles.metricLabel}>{metric.label}</div>
          <div style={styles.metricValue}>{metric.value}</div>
        </div>
      ))}
    </div>
  )
}

function Node({label, tone, style}){
  return <div style={{...styles.node, ...styles[tone], ...style}}>{label}</div>
}

function Line({x1, y1, x2, y2, active, delay}){
  const left = Math.min(x1, x2)
  const top = Math.min(y1, y2)
  const width = Math.abs(x2 - x1)
  const rotate = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI
  return <div style={{...styles.line, left, top, width, transform:`rotate(${rotate}deg)`, opacity: active ? 1 : 0.3, animationDelay: `${delay}s`}} />
}

const styles = {
  banner: { display: 'flex', gap: 14, alignItems: 'flex-start', padding: 18, borderRadius: 22, border: '1px solid rgba(248,113,113,0.28)', background: 'linear-gradient(135deg, rgba(127,29,29,0.86), rgba(15,23,42,0.82))', boxShadow: '0 18px 60px rgba(127,29,29,0.24)', marginBottom: 18 },
  dot: { width: 12, height: 12, borderRadius: 999, background: '#f87171', boxShadow: '0 0 0 0 rgba(248,113,113,0.65)', animation: 'pulseRed 1.5s ease-in-out infinite' },
  title: { fontSize: 30, fontWeight: 900, marginBottom: 6 },
  timeline: { fontSize: 14, color: '#fecaca', marginBottom: 8, letterSpacing: '0.02em' },
  consequence: { color: '#fff1f2', fontSize: 16, lineHeight: 1.6, maxWidth: 760 },
  graphWrap: { marginBottom: 18 },
  graphHeader: { textTransform: 'uppercase', letterSpacing: '0.14em', fontSize: 12, color: '#93c5fd', marginBottom: 10 },
  graph: { position: 'relative', height: 180, borderRadius: 24, border: '1px solid rgba(148,163,184,0.12)', background: 'radial-gradient(circle at center, rgba(15,23,42,0.98), rgba(2,6,23,0.98))', overflow: 'hidden' },
  node: { position: 'absolute', minWidth: 112, textAlign: 'center', padding: '12px 14px', borderRadius: 999, fontWeight: 900, boxShadow: '0 16px 40px rgba(0,0,0,0.35)', border: '1px solid transparent' },
  red: { background: 'linear-gradient(135deg, #ef4444, #b91c1c)', color: '#fff1f2', borderColor: 'rgba(248,113,113,0.4)' },
  orange: { background: 'linear-gradient(135deg, #f97316, #ea580c)', color: '#fff7ed', borderColor: 'rgba(251,146,60,0.4)' },
  yellow: { background: 'linear-gradient(135deg, #facc15, #eab308)', color: '#1f2937', borderColor: 'rgba(250,204,21,0.4)' },
  blue: { background: 'linear-gradient(135deg, #60a5fa, #2563eb)', color: '#eff6ff', borderColor: 'rgba(96,165,250,0.4)' },
  neutral: { background: 'linear-gradient(135deg, rgba(148,163,184,0.18), rgba(148,163,184,0.1))', color: '#e2e8f0', borderColor: 'rgba(148,163,184,0.18)' },
  line: { position: 'absolute', height: 4, borderRadius: 999, background: 'linear-gradient(90deg, rgba(248,113,113,0.2), rgba(251,191,36,0.85), rgba(96,165,250,0.9))', transformOrigin: '0 50%', animation: 'flowLine 2.2s linear infinite' },
  card: { padding: 16, borderRadius: 18, border: '1px solid rgba(148,163,184,0.14)', background: 'rgba(2,6,23,0.46)', boxShadow: '0 18px 50px rgba(2,6,23,0.28)' },
  cardTop: { display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 14 },
  truckId: { fontSize: 22, fontWeight: 900, marginBottom: 6 },
  problem: { color: '#fecaca', lineHeight: 1.5 },
  badge: { alignSelf: 'flex-start', padding: '6px 10px', borderRadius: 999, border: '1px solid rgba(248,113,113,0.18)', background: 'rgba(248,113,113,0.12)', color: '#fecaca', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.14em' },
  optionPrimary: { padding: 14, borderRadius: 16, background: 'linear-gradient(135deg, rgba(34,197,94,0.16), rgba(15,23,42,0.68))', border: '1px solid rgba(34,197,94,0.22)', marginBottom: 12 },
  optionSecondary: { padding: 14, borderRadius: 16, background: 'linear-gradient(135deg, rgba(59,130,246,0.12), rgba(15,23,42,0.68))', border: '1px solid rgba(59,130,246,0.2)' },
  optionLabel: { fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.14em', color: '#86efac', marginBottom: 8 },
  optionTitle: { fontSize: 16, fontWeight: 900, marginBottom: 6 },
  optionMeta: { color: '#dbeafe', fontSize: 13, lineHeight: 1.5, marginBottom: 10 },
  primaryButton: { width: '100%', padding: '12px 14px', borderRadius: 14, border: 0, background: 'linear-gradient(135deg, #86efac, #22c55e)', color: '#052e16', fontWeight: 900, cursor: 'pointer' },
  secondaryButton: { width: '100%', padding: '12px 14px', borderRadius: 14, border: '1px solid rgba(96,165,250,0.25)', background: 'rgba(2,6,23,0.3)', color: '#dbeafe', fontWeight: 900, cursor: 'pointer' },
  pipeline: { display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 14, marginBottom: 18 },
  stepWrap: { position: 'relative', padding: 14, borderRadius: 18, border: '1px solid rgba(148,163,184,0.12)', background: 'rgba(2,6,23,0.42)', overflow: 'hidden' },
  stepDot: { width: 34, height: 34, borderRadius: 999, display: 'grid', placeItems: 'center', marginBottom: 10, background: 'rgba(148,163,184,0.15)', color: '#cbd5e1', fontWeight: 900 },
  stepDotActive: { background: 'linear-gradient(135deg, #86efac, #22c55e)', color: '#052e16', boxShadow: '0 0 0 6px rgba(34,197,94,0.08)' },
  stepLabel: { fontWeight: 900, marginBottom: 4 },
  stepStatus: { color: '#94a3b8', fontSize: 13 },
  connector: { position: 'absolute', top: 30, right: -10, width: 20, height: 4, borderRadius: 999, background: 'rgba(148,163,184,0.22)' },
  connectorActive: { background: 'linear-gradient(90deg, rgba(34,197,94,0.7), rgba(59,130,246,0.8))' },
  impactStrip: { display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 14 },
  metricCard: { padding: 18, borderRadius: 18, background: 'linear-gradient(180deg, rgba(30,41,59,0.88), rgba(15,23,42,0.92))', border: '1px solid rgba(34,197,94,0.18)' },
  metricLabel: { textTransform: 'uppercase', letterSpacing: '0.14em', fontSize: 11, color: '#93c5fd', marginBottom: 8 },
  metricValue: { fontSize: 26, fontWeight: 900 },
}
