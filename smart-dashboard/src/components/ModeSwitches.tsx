import { useState } from "react"

type ModeType = "study" | "interview" | null

type Props = {
  onModeActivate: (mode: ModeType) => void
  activeMode: ModeType
}

export default function ModeSwitches({ onModeActivate, activeMode }: Props) {
  const [hovered, setHovered] = useState<string | null>(null)

  return (
    <div className="mode-switches">
      <div className="mode-switches-title">MODE SELECT</div>

      {/* Study Planner Switch */}
      <div
        className={`mode-switch-card ${activeMode === "study" ? "active study-active" : ""}`}
        onMouseEnter={() => setHovered("study")}
        onMouseLeave={() => setHovered(null)}
        onClick={() => onModeActivate(activeMode === "study" ? null : "study")}
      >
        <div className="mode-switch-glow study-glow" />
        <div className="mode-switch-icon">📚</div>
        <div className="mode-switch-info">
          <div className="mode-switch-name">STUDY PLANNER</div>
          <div className="mode-switch-desc">AI Timetable</div>
        </div>
        <div className={`mode-toggle ${activeMode === "study" ? "on" : "off"}`}>
          <div className="toggle-knob" />
        </div>
        {hovered === "study" && activeMode !== "study" && (
          <div className="mode-tooltip">
            <span>⚡ Activate to enter Study Universe</span>
          </div>
        )}
      </div>

      {/* Interview Room Switch */}
      <div
        className={`mode-switch-card ${activeMode === "interview" ? "active interview-active" : ""}`}
        onMouseEnter={() => setHovered("interview")}
        onMouseLeave={() => setHovered(null)}
        onClick={() => onModeActivate(activeMode === "interview" ? null : "interview")}
      >
        <div className="mode-switch-glow interview-glow" />
        <div className="mode-switch-icon">💻</div>
        <div className="mode-switch-info">
          <div className="mode-switch-name">INTERVIEW</div>
          <div className="mode-switch-desc">Code Room</div>
        </div>
        <div className={`mode-toggle ${activeMode === "interview" ? "on" : "off"}`}>
          <div className="toggle-knob" />
        </div>
        {hovered === "interview" && activeMode !== "interview" && (
          <div className="mode-tooltip">
            <span>⚡ Activate to enter Interview Universe</span>
          </div>
        )}
      </div>
    </div>
  )
}
