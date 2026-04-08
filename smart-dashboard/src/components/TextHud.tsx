import { useState } from "react"

export default function TextHud({ onClose }: { onClose: () => void }) {
  const [topic, setTopic] = useState("")
  const [loading, setLoading] = useState(false)
  const [textMode, setTextMode] = useState<"select" | "output">("select")
  const [textContent, setTextContent] = useState("")

  const generateText = async () => {
    if (!topic.trim()) return
    setLoading(true)
    setTextMode("output")
    setTextContent("")
    
    try {
      const res = await fetch("http://localhost:5000/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          depth: "detailed",
          includeExample: true
        })
      })
      const data = await res.json()
      if (data && data[0] && data[0].generated_text) {
        setTextContent(data[0].generated_text)
      } else {
        throw new Error("No text")
      }
    } catch {
      // fallback if backend fails
      setTimeout(() => {
        setTextContent(`This is generated text about '${topic}'. It provides a detailed overview without using speech synthesis, allowing users to rapidly consume textual content silently. Features covered include general points, advanced topics, and comprehensive reviews.`)
      }, 1500)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="text-hud-overlay" onClick={() => textMode === "output" ? setTextMode("select") : onClose()}>
      <div
        className="text-hud-container"
        onClick={(e) => e.stopPropagation()}
        style={{ background: "linear-gradient(160deg, #071c13, #020c07)", padding: "30px", border: "1px solid rgba(100,255,150,0.45)", borderRadius: "14px" }}
      >
        <div className="text-hud-header" style={{ color: "#9fffba", marginBottom: textMode === "select" ? "0" : "15px" }}>
          SILENT TEXT GENERATION
        </div>

        {textMode === "select" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "15px", alignItems: "center", marginTop: "20px" }}>
             <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Enter context for text..."
              className="summary-topic-input"
              style={{ borderColor: "rgba(100,255,150,0.4)", width: "80%" }}
              onKeyDown={(e) => e.key === "Enter" && generateText()}
            />
            <button onClick={generateText} style={{ padding: "12px 24px", background: "rgba(100,255,150,0.1)", border: "1px solid rgba(100,255,150,0.4)", color: "#9fffba", cursor: "pointer", borderRadius: "8px", fontWeight: "bold", letterSpacing: "1px" }}>
              GENERATE TEXT (NO AUDIO)
            </button>
          </div>
        ) : (
          <div className="text-hud-frame" style={{ border: "none", boxShadow: "none", background: "rgba(0,0,0,0.3)", borderRadius: "8px", padding: "20px", height: "400px", overflowY: "auto" }}>
            {loading ? (
              <div className="loading-spinner" style={{ color: "#9fffba" }}>Drafting Knowledge...</div>
            ) : (
              <div style={{ color: "#e6ffe6", fontSize: "16px", lineHeight: "1.6", whiteSpace: "pre-wrap" }}>
                {textContent}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  )
}
