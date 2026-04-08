import { useState } from "react"

export default function QuizHud({ onClose, onScore }: { onClose: () => void; onScore: (points: number) => void }) {
  const [topic, setTopic] = useState("")
  const [mode, setMode] = useState<"select" | "quiz">("select")
  const [questions, setQuestions] = useState<{q: string, options: string[], answer: number}[]>([])
  const [index, setIndex] = useState(0)
  const [loading, setLoading] = useState(false)
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({})

  const generateQuiz = () => {
    if (!topic.trim()) return
    setLoading(true)
    setTimeout(() => {
      setQuestions([
        {
          q: `What is the core concept behind ${topic}?`,
          options: ["First principle mechanics", "Secondary systematic effects", "Random background noise", "None of the above"],
          answer: 0
        },
        {
          q: `In the context of ${topic}, which statement is generally false?`,
          options: ["It applies broadly to multiple domains", "It is considered completely obsolete", "It requires context to understand", "It can be expanded upon"],
          answer: 1
        },
        {
          q: `Select the primary outcome of implementing ${topic}:`,
          options: ["Improved efficiency", "Intentional redundancy", "Slower processing times", "High unpredictability"],
          answer: 0
        }
      ])
      setIndex(0)
      setSelectedAnswers({})
      setMode("quiz")
      setLoading(false)
    }, 1500)
  }

  const prev = () => index > 0 && setIndex(index - 1)
  const next = () => index < questions.length - 1 && setIndex(index + 1)
  
  const handleSelect = (idx: number, optIdx: number) => {
    if (selectedAnswers[idx] !== undefined) return // already answered
    setSelectedAnswers(prev => ({ ...prev, [idx]: optIdx }))
    
    // Add points if correct
    if (questions[idx].answer === optIdx) {
      onScore(1)
    }
  }

  return (
    <div className="quiz-carousel-overlay" onClick={() => mode === "quiz" ? setMode("select") : onClose()}>
      {mode === "select" ? (
        <div 
          className="summary-hud-select-stage" 
          onClick={e => e.stopPropagation()}
          style={{ background: "linear-gradient(160deg, #1c1507, #0c0802)", padding: "30px", borderRadius: "14px", border: "1px solid rgba(255,200,100,0.45)", width: "80%", maxWidth: "500px" }}
        >
          <h3 style={{ color: "#ffda9f", marginBottom: "20px", letterSpacing: "2px" }}>QUIZ GENERATOR</h3>
          <div className="summary-input-container" style={{ width: "100%" }}>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Enter Quiz Topic..."
              className="summary-topic-input"
              style={{ width: "80%", borderColor: "rgba(255,200,100,0.4)", color: "#ffda9f" }}
              onKeyDown={(e) => e.key === "Enter" && generateQuiz()}
            />
            <button onClick={generateQuiz} style={{ padding: "10px 20px", background: "rgba(255,200,100,0.1)", border: "1px solid rgba(255,200,100,0.4)", color: "#ffda9f", cursor: "pointer", borderRadius: "8px", fontWeight: "bold", textTransform: "uppercase" }}>
              Generate Quiz
            </button>
          </div>
          {loading && <div className="loading-spinner" style={{ color: "#ffda9f" }}>Synthesizing Questions...</div>}
        </div>
      ) : (
        <div className="quiz-carousel" onClick={e => e.stopPropagation()}>
          <button className="arrow left" onClick={prev}>◀</button>
          <div className="cards">
            {questions.map((item, i) => {
              let position = "hidden"
              if (i === index) position = "center"
              else if (i === index - 1) position = "left"
              else if (i === index + 1) position = "right"

              const hasAnswered = selectedAnswers[i] !== undefined
              const selectedOpt = selectedAnswers[i]

              return (
                <div key={i} className={`quiz-card ${position}`} style={{ borderColor: "rgba(255,200,100,0.45)", boxShadow: i === index ? "0 0 35px rgba(255,200,100,0.35), inset 0 0 20px rgba(255,200,100,0.15)" : "" }}>
                  <h3 style={{ color: "#ffda9f" }}>{item.q}</h3>
                  <div className="options">
                    {item.options.map((op, k) => {
                      let bg = "rgba(255,200,100,0.03)"
                      let border = "rgba(255,200,100,0.35)"
                      let color = "#ffeed6"
                      
                      if (hasAnswered) {
                        if (k === item.answer) {
                          bg = "rgba(100,255,100,0.3)" // correct
                          border = "rgba(100,255,100,0.8)"
                          color = "#fff"
                        } else if (k === selectedOpt && k !== item.answer) {
                          bg = "rgba(255,100,100,0.3)" // incorrect
                          border = "rgba(255,100,100,0.8)"
                          color = "#fff"
                        }
                      }
                      
                      return (
                        <button 
                          key={k} 
                          onClick={() => handleSelect(i, k)}
                          className="option" 
                          style={{ 
                            borderColor: border, 
                            color: color, 
                            background: bg, 
                            width: "100%", 
                            textAlign: "left", 
                            cursor: hasAnswered ? "default" : "pointer", 
                            transition: "0.2s" 
                          }} 
                          onMouseOver={e => !hasAnswered && (e.currentTarget.style.background = "rgba(255,200,100,0.15)")} 
                          onMouseOut={e => !hasAnswered && (e.currentTarget.style.background = bg)}
                        >
                          {String.fromCharCode(65 + k)}. {op}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
          <button className="arrow right" onClick={next}>▶</button>
        </div>
      )}
    </div>
  )
}
