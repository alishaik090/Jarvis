type Props = {
  onClose: () => void
}

export default function TextHud({ onClose }: Props) {
  return (
    <div className="text-hud-overlay" onClick={onClose}>
      <div
        className="text-hud-container"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-hud-header">
          TEXT INPUT MODE
        </div>

        <div className="text-hud-frame">
          <textarea
            autoFocus
            placeholder="Inject your thoughts here..."
          />
          <div className="cursor-beam" />
        </div>

        <div className="text-hud-hint">
          Press outside to exit
        </div>
      </div>
    </div>
  )
}
