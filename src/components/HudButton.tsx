interface HudButtonProps {
  letter: string
  label: string
  angle: number
  onClick?: () => void
}

export default function HudButton({
  letter,
  label,
  angle,
  onClick
}: HudButtonProps) {
  const radius = 185

  return (
    <div
      className="hud-btn-wrapper"
      style={{ transform: `rotate(${angle}deg) translate(${radius}px)` }}
    >
      <div style={{ transform: `rotate(-${angle}deg)` }}>
        <div
          className="hud-btn-inner"
          onClick={onClick}
          style={{ animationDelay: `${angle / 60}s` }}
        >
          <span className="hud-letter">{letter}</span>
          <span className="hud-label">{label}</span>
        </div>
      </div>
    </div>
  )
}
