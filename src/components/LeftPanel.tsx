export default function LeftPanel() {
  return (
    <div className="left-panel">
      <h3>User</h3>

      <div className="user-item">
        <span>Name</span>
        <strong>Mohammad Ali</strong>
      </div>

      <div className="user-item">
        <span>Email</span>
        <strong>user@jarvis.ai</strong>
      </div>

      <div className="user-item">
        <span>Last Topic</span>
        <strong>Operating Systems</strong>
      </div>

      <div className="user-item">
        <span>Last Quiz Score</span>
        <strong>8 / 10</strong>
      </div>
      <div className="knowledge-section">
  <div className="knowledge-title">Knowledge Index</div>

  <div className="knowledge-ring">
    <svg width="90" height="90">
      <circle
        cx="45"
        cy="45"
        r="38"
        stroke="rgba(0,240,255,0.15)"
        strokeWidth="6"
        fill="none"
      />
      <circle
        cx="45"
        cy="45"
        r="38"
        stroke="#00f0ff"
        strokeWidth="6"
        fill="none"
        strokeDasharray="239"
        strokeDashoffset="67"   /* 72% */
        strokeLinecap="round"
      />
    </svg>

    <div className="knowledge-value">72%</div>
  </div>

  <div className="knowledge-rank">
    Top <strong>18%</strong> among users
  </div>
</div>

    </div>
    
  )
}
