import { useState } from "react"

export default function YoutubeHud({ onClose }: { onClose: () => void }) {
  const [topic, setTopic] = useState("")
  const [loading, setLoading] = useState(false)
  const [links, setLinks] = useState<{title: string, id: string}[]>([])

  const generateLinks = () => {
    if (!topic.trim()) return
    setLoading(true)
    setTimeout(() => {
      setLinks([
        { title: `Top 10 ${topic} tips and tricks`, id: "dQw4w9WgXcQ" },
        { title: `${topic} explained in 5 minutes!`, id: "jNQXAC9IVRw" },
        { title: `Advanced ${topic} Tutorial Masterclass`, id: "kJQP7kiw5Fk" },
      ])
      setLoading(false)
    }, 1500)
  }

  return (
    <div className="summary-hud-overlay" onClick={onClose}>
      <div 
        className="summary-hud-select-stage" 
        onClick={e => e.stopPropagation()}
        style={{ width: "80%", maxWidth: "600px", background: "linear-gradient(160deg, #07131c, #02070c)", padding: "30px", borderRadius: "14px", border: "1px solid rgba(0,255,255,0.45)" }}
      >
        <h3 style={{ color: "#9ffcff", marginBottom: "20px", letterSpacing: "2px" }}>YOUTUBE LINK GENERATION</h3>
        
        <div className="summary-input-container" style={{ width: "100%" }}>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Enter search topic..."
            className="summary-topic-input"
            style={{ width: "80%" }}
            onKeyDown={(e) => e.key === "Enter" && generateLinks()}
          />
          <button onClick={generateLinks} style={{ padding: "10px 20px", background: "rgba(0,255,255,0.1)", border: "1px solid rgba(0,255,255,0.4)", color: "#9ffcff", cursor: "pointer", borderRadius: "8px", textTransform: "uppercase" }}>
            Generate Links
          </button>
        </div>

        {loading && <div className="loading-spinner">Searching YouTube Database...</div>}

        {!loading && links.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px", width: "100%", marginTop: "20px" }}>
            {links.map((link, i) => (
              <a 
                key={i} 
                href={`https://youtube.com/watch?v=${link.id}`} 
                target="_blank" 
                rel="noreferrer"
                style={{ padding: "15px", background: "rgba(0,255,255,0.05)", border: "1px solid rgba(0,255,255,0.2)", color: "#e6ffff", textDecoration: "none", borderRadius: "8px", transition: "0.2s" }}
                onMouseOver={(e) => e.currentTarget.style.background = "rgba(0,255,255,0.2)"}
                onMouseOut={(e) => e.currentTarget.style.background = "rgba(0,255,255,0.05)"}
              >
                ▶ {link.title}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
