type Props = {
  onClose: () => void
}

export default function SummaryHud({ onClose }: Props) {
  return (
    <div className="summary-hud-overlay" onClick={onClose}>
      <div
        className="summary-hud-cards"
        onClick={(e) => e.stopPropagation()}
      >
        <HudCard label="BRIEF" />
        <HudCard label="CONCISE" />
        <HudCard label="LONG" />
        <HudCard label="POINTS" />
      </div>
    </div>
  )
}

function HudCard({ label }: { label: string }) {
  return (
    <div className="summary-hud-card">
      <span>{label}</span>
    </div>
  )
}
