import { useEffect, useRef, useState } from "react"
import HudButton from "./HudButton"

type Mode = "idle" | "listening" | "speaking"

type Props = {
  onTextClick: () => void
  onSummaryClick: () => void
  onQuizClick: () => void
  onYoutubeClick: () => void
  onPdfClick: () => void
  onRespond: (text: string) => void
}


export default function JarvisCore({
  onTextClick,
  onSummaryClick,
  onQuizClick,
  onYoutubeClick,
  onPdfClick,
  onRespond
}: Props) {
  const [mode, setMode] = useState<Mode>("idle")
  const recognitionRef = useRef<any>(null)

  /* -------------------------
     SPEECH RECOGNITION SETUP
  -------------------------- */
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition

    if (!SpeechRecognition) return

    const recognition = new SpeechRecognition()
    recognition.lang = "en-US"
    recognition.interimResults = false
    recognition.continuous = false

    recognition.onstart = () => setMode("listening")

    recognition.onresult = (e: any) => {
      const text = e.results[0][0].transcript
      onRespond(text)
    }

    recognition.onend = () => setMode("idle")

    recognitionRef.current = recognition
  }, [onRespond])

  /* -------------------------
     ACTIVATE VOICE
  -------------------------- */
  const activateVoice = () => {
    if (recognitionRef.current && mode === "idle") {
      recognitionRef.current.start()
    }
  }

  /* -------------------------
     CORE UI
  -------------------------- */
  return (
    <div className={`jarvis ${mode}`}>
      {/* ORBITING HUD BUTTONS */}
      <div className="hud-orbit">
        <HudButton letter="T" label="TEXT" angle={288} onClick={onTextClick} />
        <HudButton letter="S" label="SUMMARY" angle={72} onClick={onSummaryClick} />
        <HudButton letter="Q" label="QUIZ" angle={144} onClick={onQuizClick} />
        <HudButton letter="Y" label="YOUTUBE" angle={0} onClick={onYoutubeClick} />
        <HudButton letter="P" label="PDF" angle={216} onClick={onPdfClick} />
      </div>

      {/* OUTER RING + SPIKES */}
      <div className="outer-ring">
        <div className="spikes" />
      </div>

      {/* CORE (CLICK TO TALK) */}
      <div className="core" onClick={activateVoice}>
        JARVIS
      </div>
    </div>
  )
}
