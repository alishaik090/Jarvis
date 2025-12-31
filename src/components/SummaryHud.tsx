import { useState } from "react"

type Props = {
  onClose: () => void
}

type Mode = "select" | "output"
type Format = "brief" | "concise" | "long" | "points" | null

export default function SummaryHud({ onClose }: Props) {
  const [mode, setMode] = useState<Mode>("select")
  const [format, setFormat] = useState<Format>(null)
  const [fullscreen, setFullscreen] = useState(false)

  const summaryText = {
    brief:
      "An operating system is system software that acts as an interface between the user and the computer hardware.",
    concise:
      "An operating system manages computer hardware and software resources and provides essential services for programs.",
    long:
      "An operating system is a collection of system software that manages computer hardware resources, provides services for computer programs, and acts as an intermediary between users and the hardware.",
    points: `• Manages hardware resources
• Acts as user–hardware interface
• Controls program execution
• Provides security and file management`
  }

  return (
    <div
      className="summary-hud-overlay"
      onClick={() => {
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
          className="summary-hud-cards"
          onClick={(e) => e.stopPropagation()}
        >
          <HudOption label="BRIEF" onClick={() => select("brief")} />
          <HudOption label="CONCISE" onClick={() => select("concise")} />
          <HudOption label="LONG" onClick={() => select("long")} />
          <HudOption label="POINTS" onClick={() => select("points")} />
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
            <span>{format.toUpperCase()} SUMMARY</span>
            <button
              className="expand-btn"
              onClick={() => setFullscreen(!fullscreen)}
            >
              {fullscreen ? "⤢" : "⤢"}
            </button>
          </div>

          <div className="summary-output-body">
            <pre>{summaryText[format]}</pre>
          </div>
        </div>
      )}
    </div>
  )

  function select(f: Format) {
    setFormat(f)
    setMode("output")
  }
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
