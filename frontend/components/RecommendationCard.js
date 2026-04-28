import {useState} from 'react'

export default function RecommendationCard({rec}){
  const [open, setOpen] = useState(false)
  return (
    <div style={{...styles.card, ...(open? styles.cardOpen : {})}} onClick={() => setOpen(!open)}>
      <div style={styles.top}><div style={styles.id}>{rec.truck_id || 'Truck'}</div><div style={styles.sev}>{rec.severity || 'HIGH'}</div></div>
      <div style={styles.issue}>{rec.issue}</div>
      <div style={styles.row}><div>Action</div><div style={styles.action}>{rec.recommended}</div></div>
      <div style={styles.row}><div>Top Saving</div><div style={styles.saving}>₹{Number(rec.options?.[0]?.savings||0).toLocaleString('en-IN')}</div></div>
      <div style={{...styles.details, maxHeight: open ? 320 : 0}}>
        <pre style={styles.detailsPre}>{JSON.stringify(rec, null, 2)}</pre>
      </div>
    </div>
  )
}

const styles = {
  card: {
    padding: 14,
    borderRadius: 12,
    background: 'linear-gradient(180deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01))',
    border: '1px solid rgba(148,163,184,0.08)',
    boxShadow: '0 12px 36px rgba(2,6,23,0.36)'
  },
  cardOpen: { boxShadow: '0 28px 80px rgba(2,6,23,0.6)', transform: 'translateY(-4px)' },
  top: {display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8},
  id: {fontWeight:900},
  sev: {fontSize:11, padding:'4px 8px', borderRadius:999, background:'rgba(239,68,68,0.12)', color:'#fca5a5', border:'1px solid rgba(239,68,68,0.12)'},
  issue: {color:'#cbd5e1', marginBottom:8},
  row: {display:'flex', justifyContent:'space-between', borderTop:'1px solid rgba(148,163,184,0.06)', paddingTop:8, marginTop:8, color:'#e6eefc'},
  action: {fontWeight:900, color:'#86efac'},
  saving: {fontWeight:900}
  ,details: { overflow: 'hidden', transition: 'max-height 300ms ease', marginTop: 10, borderTop: '1px solid rgba(148,163,184,0.04)', paddingTop: 10 },
  detailsPre: { margin:0, color:'#cbd5e1', fontSize:12, whiteSpace:'pre-wrap' }
}
