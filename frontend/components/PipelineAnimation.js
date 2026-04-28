export default function PipelineAnimation({style}){
  return (
    <div style={{...styles.wrap, ...style}}>
      <div style={styles.track} className="pipeline-track">
        <div style={{...styles.dot, ...styles.dotA}} className="pipeline-dot a" />
        <div style={{...styles.dot, ...styles.dotB}} className="pipeline-dot b" />
        <div style={{...styles.dot, ...styles.dotC}} className="pipeline-dot c" />
      </div>
    </div>
  )
}

const styles = {
  wrap: { width: '100%', display:'flex', justifyContent:'center', alignItems:'center' },
  track: { width: '100%', height: 10, borderRadius:999, background:'linear-gradient(90deg, rgba(34,197,94,0.12), rgba(59,130,246,0.08))', position:'relative', overflow:'hidden' },
  dot: { position:'absolute', width:12, height:12, borderRadius:999, background:'linear-gradient(90deg,#86efac,#22c55e)', boxShadow:'0 8px 18px rgba(34,197,94,0.18)', top:-1, animationTimingFunction:'linear', animationIterationCount:'infinite' },
  dotA: { left:'-8%', animationName:'dotA', animationDuration:'3.3s' },
  dotB: { left:'-20%', animationName:'dotB', animationDuration:'4.6s' },
  dotC: { left:'-36%', animationName:'dotC', animationDuration:'5.8s' },
}
