import ModeSwitches from "./ModeSwitches"

type Props = {
  user: { name: string; email: string; score?: number } | null;
  onLogout: () => void;
  onModeActivate: (mode: "study" | "interview" | null) => void;
  activeUniverseMode: "study" | "interview" | null;
  history: string[];
  isOpen: boolean;
  setIsMobileMenuOpen: (open: boolean) => void;
}

export default function LeftPanel({ user, onLogout, onModeActivate, activeUniverseMode, history, isOpen, setIsMobileMenuOpen }: Props) {
  return (
    <div className={`left-panel ${isOpen ? "open" : ""}`}>
      <div className="left-panel-header">
        <h3>User Control</h3>
        <div className="mobile-close" onClick={() => setIsMobileMenuOpen(false)}>×</div>
      </div>

      <div className="user-profile-section">
        <div className="user-item">
          <span>Name</span>
          <strong>{user ? user.name : "Guest"}</strong>
        </div>

        <div className="user-item">
          <span>Email</span>
          <strong>{user ? user.email : "Undefined"}</strong>
        </div>

        <div className="user-item">
          <span>Experience</span>
          <strong>Senior Tier</strong>
        </div>

        <div className="user-item">
          <span>Total Quiz Score</span>
          <strong>{user ? (user.score || 0) : 0} Points</strong>
        </div>
        
        <div style={{ marginTop: "15px", textAlign: "center" }}>
          <button onClick={onLogout} className="logout-btn">LOGOUT</button>
        </div>
      </div>

      {/* ===== MODE ACTIVATION SWITCHES ===== */}
      <div className="modes-section">
        <div className="section-title">Universes</div>
        <ModeSwitches onModeActivate={onModeActivate} activeMode={activeUniverseMode} />
      </div>

      {/* ===== SEARCH HISTORY ===== */}
      <div className="history-section">
        <div className="section-title">Recent Activity</div>
        <div className="history-list">
          {history.length > 0 ? (
            history.map((h, i) => (
              <div key={i} className="history-item">
                <span className="history-icon">⏱</span>
                <span className="history-text">{h}</span>
              </div>
            ))
          ) : (
            <div className="empty-history">No recent activity</div>
          )}
        </div>
      </div>

      <div className="knowledge-section">
        <div className="knowledge-title">Knowledge Index</div>
        <div className="knowledge-ring">
          <svg width="70" height="70">
            <circle cx="35" cy="35" r="30" stroke="rgba(0,240,255,0.1)" strokeWidth="4" fill="none" />
            <circle cx="35" cy="35" r="30" stroke="#00f0ff" strokeWidth="4" fill="none" strokeDasharray="188" strokeDashoffset="52" strokeLinecap="round" />
          </svg>
          <div className="knowledge-value">72%</div>
        </div>
        <div className="knowledge-rank">
          Top <strong>18%</strong>
        </div>
      </div>
    </div>
  )
}
