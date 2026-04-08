import { useState, useEffect } from "react"

type Props = {
  onClose: () => void
}

type Mode = "select" | "output"
type Format = "brief" | "concise" | "long" | "points" | null

export default function SummaryHud({ onClose }: Props) {
  const [mode, setMode] = useState<Mode>("select")
  const [format, setFormat] = useState<Format>(null)
  const [fullscreen, setFullscreen] = useState(false)

  // Voice AI States
  const [topic, setTopic] = useState("")
  const [loading, setLoading] = useState(false)
  const [sentences, setSentences] = useState<string[]>([])
  const [activeIndex, setActiveIndex] = useState(-1)
  const [includeExample, setIncludeExample] = useState(false)

  // Stop speaking when component unmounts
  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel()
    }
  }, [])

  const speak = (lines: string[]) => {
    const synth = window.speechSynthesis
    synth.cancel()

    lines.forEach((sentence, index) => {
      const utterance = new SpeechSynthesisUtterance(sentence)

      utterance.onstart = () => setActiveIndex(index)

      utterance.onend = () => {
        if (index === lines.length - 1) setActiveIndex(-1)
      }

      synth.speak(utterance)
    })
  }

  const generateExplanation = async (selectedFormat: Format) => {
    if (!topic.trim()) {
      alert("Please enter a topic first.")
      return
    }

    setFormat(selectedFormat)
    setMode("output")
    setLoading(true)
    setSentences([])
    setActiveIndex(-1)

    // Map format to backend depth
    let depth = "short"
    if (selectedFormat === "concise" || selectedFormat === "points") depth = "medium"
    if (selectedFormat === "long") depth = "detailed"

    try {
      const res = await fetch("http://localhost:5000/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          depth,
          includeExample: selectedFormat === "long" ? true : includeExample,
        })
      })

      const data = await res.json()
      const text = data[0]?.generated_text

      if (!text) {
        alert("No response from AI.")
        return
      }

      // Split sentences
      const split = text
        .split(/(?<=\.)\s+/) // Better regex for splitting by sentences
        .filter((s: string) => s.trim() !== "")
        .map((s: string) => (s.endsWith('.') ? s : s + '.'))

      setSentences(split)
      speak(split)
    } catch (err) {
      console.error(err)
      alert("Error: check connection to backend server on port 5000.")
      setMode("select")
      setFormat(null)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="summary-hud-overlay"
      onClick={() => {
        window.speechSynthesis.cancel()
        if (mode === "output") {
          setMode("select")
          setFullscreen(false)
          setFormat(null)
        } else {
          onClose()
        }
      }}
    >
      {/* ================= SELECT MODE ================= */}
      {mode === "select" && (
        <div
          className="summary-hud-select-stage"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="summary-input-container">
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Enter a topic to generate..."
              className="summary-topic-input"
            />
            <label className="summary-example-label">
              <input 
                type="checkbox" 
                checked={includeExample} 
                onChange={(e) => setIncludeExample(e.target.checked)} 
              />
              Include Example?
            </label>
          </div>

          <div className="summary-hud-cards">
            <HudOption label="BRIEF" onClick={() => generateExplanation("brief")} />
            <HudOption label="CONCISE" onClick={() => generateExplanation("concise")} />
            <HudOption label="LONG" onClick={() => generateExplanation("long")} />
            <HudOption label="POINTS" onClick={() => generateExplanation("points")} />
          </div>
        </div>
      )}

      {/* ================= OUTPUT MODE ================= */}
      {mode === "output" && format && (
        <div
          className={`summary-output-card ${
            fullscreen ? "fullscreen" : ""
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="summary-output-header">
            <span>{format.toUpperCase()} SUMMARY: {topic.toUpperCase()}</span>
            <button
              className="expand-btn"
              onClick={() => setFullscreen(!fullscreen)}
            >
              ⤢
            </button>
          </div>

          <div className="summary-output-body">
            {loading ? (
              <div className="loading-spinner">Generating response...</div>
            ) : (
              <div className="summary-sentences">
                {sentences.length > 0 ? sentences.map((s, i) => (
                  <span
                    key={i}
                    className={`sentence ${i === activeIndex ? "active-sentence" : ""}`}
                  >
                    {s}{" "}
                  </span>
                )) : "Waiting for model..."}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function HudOption({
  label,
  onClick
}: {
  label: string
  onClick: () => void
}) {
  return (
    <div className="summary-hud-card" onClick={onClick}>
      <span>{label}</span>
    </div>
  )
}
