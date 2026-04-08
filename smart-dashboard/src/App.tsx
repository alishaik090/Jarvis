import { useEffect, useState } from "react"
import BootLoader from "./components/BootLoader"
import JarvisCore from "./components/JarvisCore"
import LeftPanel from "./components/LeftPanel"
import BottomInput from "./components/BottomInput"
import SummaryHud from "./components/SummaryHud"
import QuizHud from "./components/QuizHud"
import TextHud from "./components/TextHud"
import YoutubeHud from "./components/YoutubeHud"
import PdfHud from "./components/PdfHud"
import Login from "./components/Login"
import StudyPlannerUniverse from "./components/StudyPlannerUniverse"
import InterviewUniverse from "./components/InterviewUniverse"

import "../styles.css"

type UniverseMode = "study" | "interview" | null

export default function App() {
  const [loading, setLoading] = useState(true)
  const [activeMode, setActiveMode] = useState<string | null>(null)
  const [showSummaryHud, setShowSummaryHud] = useState(false)
  const [showQuizHud, setShowQuizHud] = useState(false)
  const [showTextHud, setShowTextHud] = useState(false)
  const [showYoutubeHud, setShowYoutubeHud] = useState(false)
  const [showPdfHud, setShowPdfHud] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [jarvisReply, setJarvisReply] = useState("")
  const [jarvisThinking, setJarvisThinking] = useState(false)
  const [universeMode, setUniverseMode] = useState<UniverseMode>(null)
  const [universeTransition, setUniverseTransition] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [searchHistory, setSearchHistory] = useState<string[]>([])

  // Recurse: Fetch history from DB when user changes
  useEffect(() => {
    if (user?.email) {
      fetch(`http://localhost:5000/history/${user.email}`)
        .then(res => res.json())
        .then(data => {
          if (data.history) setSearchHistory(data.history)
        })
    }
  }, [user])

  const addToHistory = async (query: string) => {
    if (!query.trim()) return
    
    // Update locally
    setSearchHistory(prev => {
      const filtered = prev.filter(h => h !== query)
      return [query, ...filtered.slice(0, 9)]
    })

    // Sync to backend DB
    if (user?.email) {
      try {
        await fetch("http://localhost:5000/history/add", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: user.email, query }),
        })
      } catch (err) { console.error("History sync failed") }
    }
  }

  // ⏳ Loader timer
  useEffect(() => {
    const session = localStorage.getItem("jarvis_session")
    if (session) {
      setUser(JSON.parse(session))
    }
    const timer = setTimeout(() => {
      setLoading(false)
    }, 8547)
    return () => clearTimeout(timer)
  }, [])

  const handleLogin = (u: any) => {
    setUser(u)
    localStorage.setItem("jarvis_session", JSON.stringify(u))
  }

  const handleLogout = () => {
    setUser(null)
    localStorage.removeItem("jarvis_session")
  }

  const handleScoreUpdate = async (points: number) => {
    if (user) {
      // Sync to backend DB
      try {
        const res = await fetch("http://localhost:5000/auth/update-score", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: user.email, points }),
        })
        if (res.ok) {
          const nextUser = { ...user, score: (user.score || 0) + points }
          setUser(nextUser)
          localStorage.setItem("jarvis_session", JSON.stringify(nextUser))
        }
      } catch (err) { console.error("Score sync failed") }
    }
  }

  const activateUniverse = (mode: UniverseMode) => {
    if (mode === null) {
      // Exit universe
      setUniverseTransition(true)
      setTimeout(() => {
        setUniverseMode(null)
        setUniverseTransition(false)
      }, 600)
    } else {
      // Enter universe
      setUniverseTransition(true)
      setTimeout(() => {
        setUniverseMode(mode)
        setUniverseTransition(false)
      }, 600)
    }
  }

  const respond = async (text: string) => {
    if (!text.trim()) return

    setJarvisThinking(true)
    setJarvisReply("Thinking...")

    try {
      const res = await fetch("http://localhost:5000/jarvis/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          message: text, 
          email: user?.email,
          history: searchHistory 
        }),
      })
      const data = await res.json()
      
      const reply = data.reply
      setJarvisReply(reply)
      
      // Speak the reply
      const u = new SpeechSynthesisUtterance(reply)
      u.rate = 1.1
      u.pitch = 1.0
      window.speechSynthesis.speak(u)

    } catch (err) {
      setJarvisReply("I am offline. Please check your connection.")
    } finally {
      setJarvisThinking(false)
    }
  }

  if (loading) return <BootLoader />
  if (!user) return <Login onLogin={handleLogin} />

  // Universe transition overlay
  const transitionOverlay = universeTransition && (
    <div className="universe-transition-overlay">
      <div className="transition-ripple" />
      <div className="transition-text">
        {universeMode ? "RETURNING TO BASE" : "ENTERING UNIVERSE"}
      </div>
    </div>
  )

  // Full universe modes — completely replace the dashboard
  if (universeMode === "study" && !universeTransition) {
    return (
      <>
        {transitionOverlay}
        <StudyPlannerUniverse onExit={() => activateUniverse(null)} />
      </>
    )
  }

  if (universeMode === "interview" && !universeTransition) {
    return (
      <>
        {transitionOverlay}
        <InterviewUniverse onExit={() => activateUniverse(null)} />
      </>
    )
  }

  return (
    <>
      {transitionOverlay}

     <div className={`app-layout ${(showSummaryHud || showQuizHud || showTextHud || showYoutubeHud || showPdfHud) ? "hud-active" : ""} ${isMobileMenuOpen ? "mobile-menu-open" : ""}`}>
        
        {/* Mobile menu toggle icon */}
        <div className="mobile-menu-toggle" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
          <div className={`hamburger ${isMobileMenuOpen ? "open" : ""}`}>
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>

        <LeftPanel
          user={user}
          onLogout={handleLogout}
          onModeActivate={activateUniverse}
          activeUniverseMode={universeMode}
          history={searchHistory}
          isOpen={isMobileMenuOpen}
          setIsMobileMenuOpen={setIsMobileMenuOpen}
        />

        <div className="center-area">
          {jarvisReply && (
            <div className={`jarvis-response-hud ${jarvisThinking ? "thinking" : ""}`}>
              <div className="hud-line" />
              <p>{jarvisReply}</p>
              <button className="hud-close-btn" onClick={() => setJarvisReply("")}>×</button>
            </div>
          )}

          <JarvisCore
            onTextClick={() => { setShowTextHud(true); addToHistory("Text Analysis") }}
            onSummaryClick={() => { setShowSummaryHud(true); addToHistory("Summarization") }}
            onQuizClick={() => { setShowQuizHud(true); addToHistory("Quiz Generator") }}
            onYoutubeClick={() => { setShowYoutubeHud(true); addToHistory("YouTube Explanation") }}
            onPdfClick={() => { setShowPdfHud(true); addToHistory("PDF Interaction") }}
            onRespond={(text) => { respond(text); addToHistory(text) }}
          />
          <BottomInput onSend={(text) => { respond(text); addToHistory(text) }} />
        </div>
      </div>

      {showSummaryHud && (
        <SummaryHud onClose={() => setShowSummaryHud(false)} />
      )}
      {showQuizHud && (
        <QuizHud onClose={() => setShowQuizHud(false)} onScore={handleScoreUpdate} />
      )}
      {showTextHud && (
        <TextHud onClose={() => setShowTextHud(false)} />
      )}
      {showYoutubeHud && (
        <YoutubeHud onClose={() => setShowYoutubeHud(false)} />
      )}
      {showPdfHud && (
        <PdfHud onClose={() => setShowPdfHud(false)} />
      )}

    </>
  )
}
