type RightPanelProps = {
  activeMode: string | null
}

export default function RightPanel({ activeMode }: RightPanelProps) {
  return (
    <div className="right-panel">
      {activeMode === null && (
        <div className="output-placeholder">
          Select an option:
          <br />
          Text / Summary / Quiz / YouTube
        </div>
      )}

      {activeMode === "text" && (
        <div className="text-context-panel">
          <h3>Text Context</h3>
          <textarea placeholder="Paste large paragraphs or context here..." />
        </div>
      )}

      {activeMode === "summary" && (
        <div className="output-placeholder">
          Summary output will appear here.
        </div>
      )}

      {activeMode === "quiz" && (
        <div className="output-placeholder">
          Quiz interface will appear here.
        </div>
      )}

      {activeMode === "youtube" && (
        <div className="output-placeholder">
          YouTube links will appear here.
        </div>
      )}
    </div>
  )
}
