import { useEffect, useState } from "react"
import BootLoader from "./components/BootLoader"
import JarvisCore from "./components/JarvisCore"
import LeftPanel from "./components/LeftPanel"
import RightPanel from "./components/RightPanel"
import BottomInput from "./components/BottomInput"
import SummaryHud from "./components/SummaryHud"
import QuizHud from "./components/QuizHud"
import TextHud from "./components/TextHud"


import "../styles.css"

export default function App() {
  const [loading, setLoading] = useState(true)
  const [activeMode, setActiveMode] = useState<string | null>(null)
  const [showSummaryHud, setShowSummaryHud] = useState(false)
  const [showQuizHud, setShowQuizHud] = useState(false)
  const [showTextHud, setShowTextHud] = useState(false)


  // ⏳ Loader timer
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false)
    }, 8547)
    return () => clearTimeout(timer)
  }, [])

  const respond = (text: string) => {
    let reply = "Command not recognized."
    const t = text.toLowerCase()

    if (t.includes("hello jarvis")) reply = "Hello. I am online."
    else if (t.includes("hi") || t.includes("hello"))
      reply = "Hello. Awaiting instructions."
    else if (t.includes("how are you"))
      reply = "All systems operational."
    else if (t.includes("who are you"))
      reply = "I am Jarvis. Your personal assistant."
    else if (t.includes("how do you do"))
      reply = "Perfectly okay."
    else if (t.includes("whom do you love"))
      reply = "Wanda is my love."

    const u = new SpeechSynthesisUtterance(reply)
    u.rate = 0.9
    u.pitch = 0.8
    speechSynthesis.speak(u)
  }

  if (loading) return <BootLoader />

  return (
    <>
     <div className={`app-layout ${(showSummaryHud || showQuizHud || showTextHud) ? "hud-active" : ""}`}>


        <LeftPanel />

        <div className="center-area">
          <JarvisCore
            onTextClick={() => setShowTextHud(true)}

            onSummaryClick={() => setShowSummaryHud(true)}
            onQuizClick={() => setShowQuizHud(true)}

            onYoutubeClick={() => setActiveMode("youtube")}
            onRespond={respond}
          />
          <BottomInput onSend={respond} />
        </div>

        <RightPanel activeMode={activeMode} />
      </div>

      {showSummaryHud && (
        <SummaryHud onClose={() => setShowSummaryHud(false)} />
      )}
      {showQuizHud && (
  <QuizHud onClose={() => setShowQuizHud(false)} />
)}
{showTextHud && (
  <TextHud onClose={() => setShowTextHud(false)} />
)}


    </>
  )
}
