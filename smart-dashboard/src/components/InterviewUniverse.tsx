import { useState, useEffect, useRef } from "react"
import Editor from "@monaco-editor/react"
import "../../interview-styles.css"

// ===== TYPES =====
type InterviewType = "mixed" | "technical" | "behavioral" | "hr" | "coding"

type InterviewQuestion = {
  id: number
  question: string
  category: string
  difficulty: string
  type: "conceptual" | "mcq" | "coding"
  options?: string[]
  correctOption?: number
  starterCode?: string
  sampleInput?: string
  sampleOutput?: string
  expectedTopics: string[]
  idealAnswerPoints: string[]
}

type QuestionScore = {
  questionId: number
  score: number
  feedback: string
  missedPoints: string[]
  strengths: string[]
}

type ImprovementArea = {
  area: string
  description: string
  resources: string[]
}

type SkillRadar = {
  technicalKnowledge: number
  problemSolving: number
  communication: number
  codeQuality: number
  systemDesign: number
  behavioral: number
}

type EvaluationResult = {
  overallScore: number
  overallGrade: string
  verdict: string
  questionScores: QuestionScore[]
  strengths: string[]
  weaknesses: string[]
  improvementAreas: ImprovementArea[]
  skillRadar: SkillRadar
  readinessLevel: string
  nextSteps: string[]
}

type RequirementsData = {
  roleSummary: string
  technicalSkills: string[]
  softSkills: string[]
  keyTopics: string[]
  experienceLevel: string
  preparationTips: string[]
}

type Phase = "setup" | "requirements" | "interview" | "evaluating" | "report"

const API_BASE = "http://localhost:5000"

// ===== COMPONENT =====
export default function InterviewUniverse({ onExit }: { onExit: () => void }) {
  const [phase, setPhase] = useState<Phase>("setup")
  const [entranceAnim, setEntranceAnim] = useState(true)

  // Setup state
  const [companyName, setCompanyName] = useState("")
  const [jobTitle, setJobTitle] = useState("")
  const [jobDescription, setJobDescription] = useState("")
  const [interviewType, setInterviewType] = useState<InterviewType>("mixed")
  const [questionCount, setQuestionCount] = useState(8)

  // Requirements state
  const [requirements, setRequirements] = useState<RequirementsData | null>(null)
  const [loadingRequirements, setLoadingRequirements] = useState(false)

  // Interview state
  const [questions, setQuestions] = useState<InterviewQuestion[]>([])
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState<string[]>([])
  const [currentAnswer, setCurrentAnswer] = useState("")
  const [loadingQuestions, setLoadingQuestions] = useState(false)
  const [timerSeconds, setTimerSeconds] = useState(0)
  const [timerRunning, setTimerRunning] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [selectedMcq, setSelectedMcq] = useState<number | null>(null)
  const [codeAnswer, setCodeAnswer] = useState("")
  const [codeLang, setCodeLang] = useState("javascript")
  const [codeOutput, setCodeOutput] = useState("")
  const [isRunningCode, setIsRunningCode] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const answerRef = useRef<HTMLTextAreaElement>(null)

  // Report state
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null)
  const [loadingEvaluation, setLoadingEvaluation] = useState(false)
  const [activeReportTab, setActiveReportTab] = useState<"overview" | "details" | "skills" | "improvement">("overview")

  // Entrance animation
  useEffect(() => {
    const t = setTimeout(() => setEntranceAnim(false), 1200)
    return () => clearTimeout(t)
  }, [])

  // Timer
  useEffect(() => {
    if (timerRunning) {
      timerRef.current = setInterval(() => {
        setTimerSeconds(prev => prev + 1)
      }, 1000)
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [timerRunning])

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
  }

  // ===== FETCH REQUIREMENTS =====
  const fetchRequirements = async () => {
    setLoadingRequirements(true)
    try {
      const res = await fetch(`${API_BASE}/interview/requirements`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyName, jobTitle, jobDescription }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setRequirements(data)
      setPhase("requirements")
    } catch (err: any) {
      alert("Failed to fetch requirements: " + err.message)
    }
    setLoadingRequirements(false)
  }

  const runCode = async () => {
    setIsRunningCode(true);
    try {
      const res = await fetch(`${API_BASE}/compile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          code: codeAnswer || currentAnswer || questions[currentQuestionIndex]?.starterCode, 
          lang: codeLang, 
          input: questions[currentQuestionIndex]?.sampleInput 
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setCodeOutput(data.output || "Program finished with no output.");
    } catch (err: any) {
      setCodeOutput("Compilation service unavailable: " + err.message);
    }
    setIsRunningCode(false);
  }

  // ===== START INTERVIEW =====
  const startInterview = async () => {
    setLoadingQuestions(true)
    try {
      const res = await fetch(`${API_BASE}/interview/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyName, jobTitle, jobDescription, interviewType, questionCount }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setQuestions(data.questions)
      setAnswers(new Array(data.questions.length).fill(""))
      setCurrentQuestionIndex(0)
      setCurrentAnswer("")
      setSelectedMcq(null)
      setCodeAnswer("")
      setCodeOutput("")
      setTimerSeconds(0)
      setTimerRunning(true)
      setPhase("interview")
    } catch (err: any) {
      alert("Failed to start interview: " + err.message)
    }
    setLoadingQuestions(false)
  }

  // ===== SUBMIT ANSWER & NEXT =====
  const submitAnswer = () => {
    const newAnswers = [...answers]
    newAnswers[currentQuestionIndex] = currentAnswer
    setAnswers(newAnswers)

    // Reset temporary states for next
    setSelectedMcq(null)
    setCodeAnswer("")
    setCodeOutput("")

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1)
      setCurrentAnswer(newAnswers[currentQuestionIndex + 1] || "")
      if (answerRef.current) answerRef.current.focus()
    }
  }

  const goToPreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      const newAnswers = [...answers]
      newAnswers[currentQuestionIndex] = currentAnswer
      setAnswers(newAnswers)
      setCurrentQuestionIndex(prev => prev - 1)
      setCurrentAnswer(newAnswers[currentQuestionIndex - 1] || "")
    }
  }

  // ===== FINISH & EVALUATE =====
  const finishInterview = async () => {
    const finalAnswers = [...answers]
    finalAnswers[currentQuestionIndex] = currentAnswer
    setAnswers(finalAnswers)
    setTimerRunning(false)
    setPhase("evaluating")
    setLoadingEvaluation(true)

    try {
      const res = await fetch(`${API_BASE}/interview/evaluate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyName, jobTitle, questions, answers: finalAnswers }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setEvaluation(data)
      setPhase("report")
    } catch (err: any) {
      alert("Failed to evaluate: " + err.message)
      setPhase("interview")
      setTimerRunning(true)
    }
    setLoadingEvaluation(false)
  }

  // ===== VOICE INPUT =====
  const toggleVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      alert("Speech recognition is not supported in this browser.")
      return
    }

    if (isRecording) {
      setIsRecording(false)
      return
    }

    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition
    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = "en-US"

    recognition.onresult = (event: any) => {
      let transcript = ""
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript
      }
      setCurrentAnswer(prev => prev + " " + transcript)
    }

    recognition.onerror = () => setIsRecording(false)
    recognition.onend = () => setIsRecording(false)

    recognition.start()
    setIsRecording(true)
  }

  // ===== HELPERS =====
  const getScoreColor = (score: number) => {
    if (score >= 80) return "#34d399"
    if (score >= 60) return "#fbbf24"
    if (score >= 40) return "#fb923c"
    return "#f87171"
  }

  const getGradeColor = (grade: string) => {
    if (grade.startsWith("A")) return "#34d399"
    if (grade.startsWith("B")) return "#60a5fa"
    if (grade.startsWith("C")) return "#fbbf24"
    return "#f87171"
  }

  const getReadinessColor = (level: string) => {
    if (level === "Top Candidate" || level === "Interview Ready") return "#34d399"
    if (level === "Almost Ready") return "#60a5fa"
    if (level === "Needs Work") return "#fbbf24"
    return "#f87171"
  }

  const getCategoryIcon = (cat: string) => {
    if (cat.toLowerCase().includes("technical")) return "⚙️"
    if (cat.toLowerCase().includes("behavioral")) return "🧠"
    if (cat.toLowerCase().includes("hr")) return "💼"
    return "📋"
  }

  const getDiffColor = (diff: string) => {
    if (diff === "Easy") return "#34d399"
    if (diff === "Medium") return "#fbbf24"
    return "#f87171"
  }

  // ===== SKILL RADAR (Canvas-based SVG) =====
  const SkillRadarChart = ({ data }: { data: SkillRadar }) => {
    const skills = [
      { key: "technicalKnowledge", label: "Technical", value: data.technicalKnowledge },
      { key: "problemSolving", label: "Problem Solving", value: data.problemSolving },
      { key: "communication", label: "Communication", value: data.communication },
      { key: "codeQuality", label: "Code Quality", value: data.codeQuality },
      { key: "systemDesign", label: "System Design", value: data.systemDesign },
      { key: "behavioral", label: "Behavioral", value: data.behavioral },
    ]

    const cx = 150, cy = 150, maxR = 110
    const angleStep = (2 * Math.PI) / skills.length

    const getPoint = (value: number, index: number) => {
      const angle = angleStep * index - Math.PI / 2
      const r = (value / 100) * maxR
      return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) }
    }

    const polygonPoints = skills.map((s, i) => {
      const p = getPoint(s.value, i)
      return `${p.x},${p.y}`
    }).join(" ")

    return (
      <svg viewBox="0 0 300 300" className="radar-chart">
        {/* Grid circles */}
        {[20, 40, 60, 80, 100].map(v => (
          <polygon
            key={v}
            points={skills.map((_, i) => {
              const p = getPoint(v, i)
              return `${p.x},${p.y}`
            }).join(" ")}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1"
          />
        ))}

        {/* Axis lines */}
        {skills.map((_, i) => {
          const p = getPoint(100, i)
          return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
        })}

        {/* Data polygon */}
        <polygon
          points={polygonPoints}
          fill="rgba(99, 102, 241, 0.25)"
          stroke="#818cf8"
          strokeWidth="2"
        />

        {/* Data points */}
        {skills.map((s, i) => {
          const p = getPoint(s.value, i)
          return <circle key={i} cx={p.x} cy={p.y} r="4" fill="#818cf8" stroke="#fff" strokeWidth="1.5" />
        })}

        {/* Labels */}
        {skills.map((s, i) => {
          const p = getPoint(118, i)
          return (
            <text
              key={i}
              x={p.x}
              y={p.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="rgba(255,255,255,0.7)"
              fontSize="10"
              fontFamily="'Inter', sans-serif"
            >
              {s.label}
            </text>
          )
        })}

        {/* Value labels */}
        {skills.map((s, i) => {
          const p = getPoint(s.value, i)
          return (
            <text
              key={`v-${i}`}
              x={p.x}
              y={p.y - 12}
              textAnchor="middle"
              fill={getScoreColor(s.value)}
              fontSize="11"
              fontWeight="bold"
              fontFamily="'Inter', sans-serif"
            >
              {s.value}%
            </text>
          )
        })}
      </svg>
    )
  }

  // ===== RENDER =====
  return (
    <div className={`interview-universe ${entranceAnim ? "entering" : ""}`}>
      <div className="interview-grid-bg" />

      {/* ===== SETUP PHASE ===== */}
      {phase === "setup" && (
        <div className="interview-setup">
          <button className="interview-exit-btn" onClick={onExit}>
            <span className="exit-icon">◀</span>
            <span>EXIT</span>
          </button>

          <div className="setup-container">
            <div className="setup-hero">
              <div className="hero-glow" />
              <div className="setup-icon-ring">
                <div className="setup-icon">🎯</div>
              </div>
              <h1 className="setup-title">AI MOCK INTERVIEW</h1>
              <p className="setup-subtitle">Powered by advanced AI to simulate real interview scenarios</p>
            </div>

            <div className="setup-form-grid">
              {/* Left column — Job Details */}
              <div className="setup-card">
                <div className="card-header">
                  <span className="card-icon">🏢</span>
                  <h3>Job Details</h3>
                </div>

                <div className="form-group">
                  <label>Company Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Google, Microsoft, Amazon..."
                    value={companyName}
                    onChange={e => setCompanyName(e.target.value)}
                    className="setup-input"
                  />
                </div>

                <div className="form-group">
                  <label>Job Title / Role</label>
                  <input
                    type="text"
                    placeholder="e.g. Frontend Developer, Data Scientist..."
                    value={jobTitle}
                    onChange={e => setJobTitle(e.target.value)}
                    className="setup-input"
                  />
                </div>

                <div className="form-group">
                  <label>Job Description <span className="optional-tag">(optional)</span></label>
                  <textarea
                    placeholder="Paste the job description here for more accurate questions..."
                    value={jobDescription}
                    onChange={e => setJobDescription(e.target.value)}
                    className="setup-textarea"
                    rows={5}
                  />
                </div>
              </div>

              {/* Right column — Configuration */}
              <div className="setup-card">
                <div className="card-header">
                  <span className="card-icon">⚙️</span>
                  <h3>Interview Settings</h3>
                </div>

                <div className="form-group">
                  <label>Interview Type</label>
                  <div className="type-selector">
                    {([
                      { value: "mixed", label: "Mixed", icon: "🎯", desc: "All categories" },
                      { value: "coding", label: "Coding Skill", icon: "💻", desc: "Strict DSA & Logic" },
                      { value: "technical", label: "System Design", icon: "⚙️", desc: "Architecture & Theory" },
                      { value: "behavioral", label: "Behavioral", icon: "🧠", desc: "STAR Method" },
                      { value: "hr", label: "HR", icon: "💼", desc: "Culture & Goals" },
                    ] as { value: InterviewType; label: string; icon: string; desc: string }[]).map(t => (
                      <button
                        key={t.value}
                        className={`type-btn ${interviewType === t.value ? "active" : ""}`}
                        onClick={() => setInterviewType(t.value)}
                      >
                        <span className="type-icon">{t.icon}</span>
                        <span className="type-label">{t.label}</span>
                        <span className="type-desc">{t.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label>Number of Questions</label>
                  <div className="count-selector">
                    {[5, 8, 10, 15].map(n => (
                      <button
                        key={n}
                        className={`count-btn ${questionCount === n ? "active" : ""}`}
                        onClick={() => setQuestionCount(n)}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="setup-actions">
                  <button
                    className="requirements-btn"
                    onClick={fetchRequirements}
                    disabled={(!companyName && !jobTitle) || loadingRequirements}
                  >
                    {loadingRequirements ? (
                      <><span className="btn-spinner" /> Analyzing Role...</>
                    ) : (
                      <><span className="btn-icon">📋</span> View Requirements First</>
                    )}
                  </button>

                  <button
                    className="start-interview-btn"
                    onClick={startInterview}
                    disabled={(!companyName && !jobTitle) || loadingQuestions}
                  >
                    {loadingQuestions ? (
                      <><span className="btn-spinner" /> Generating Questions...</>
                    ) : (
                      <><span className="btn-icon">⚡</span> Start Mock Interview</>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== REQUIREMENTS PHASE ===== */}
      {phase === "requirements" && requirements && (
        <div className="interview-requirements">
          <button className="interview-exit-btn" onClick={() => setPhase("setup")}>
            <span className="exit-icon">◀</span>
            <span>BACK TO SETUP</span>
          </button>

          <div className="requirements-container">
            <div className="requirements-header">
              <div className="req-glow" />
              <h1>📋 ROLE REQUIREMENTS</h1>
              <p className="req-role">{jobTitle} {companyName ? `at ${companyName}` : ""}</p>
              <span className={`experience-badge exp-${requirements.experienceLevel?.toLowerCase()}`}>
                {requirements.experienceLevel} Level
              </span>
            </div>

            <div className="req-summary-card">
              <p>{requirements.roleSummary}</p>
            </div>

            <div className="requirements-grid">
              <div className="req-card">
                <h3><span className="req-icon">⚙️</span> Technical Skills</h3>
                <div className="skill-tags">
                  {requirements.technicalSkills?.map((skill, i) => (
                    <span key={i} className="skill-tag technical">{skill}</span>
                  ))}
                </div>
              </div>

              <div className="req-card">
                <h3><span className="req-icon">🤝</span> Soft Skills</h3>
                <div className="skill-tags">
                  {requirements.softSkills?.map((skill, i) => (
                    <span key={i} className="skill-tag soft">{skill}</span>
                  ))}
                </div>
              </div>

              <div className="req-card">
                <h3><span className="req-icon">📚</span> Key Topics to Prepare</h3>
                <div className="topic-list">
                  {requirements.keyTopics?.map((topic, i) => (
                    <div key={i} className="topic-item">
                      <span className="topic-num">{i + 1}</span>
                      <span>{topic}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="req-card">
                <h3><span className="req-icon">💡</span> Preparation Tips</h3>
                <div className="tips-list">
                  {requirements.preparationTips?.map((tip, i) => (
                    <div key={i} className="tip-item">
                      <span className="tip-bullet">▸</span>
                      <span>{tip}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="req-actions">
              <button className="start-interview-btn" onClick={startInterview} disabled={loadingQuestions}>
                {loadingQuestions ? (
                  <><span className="btn-spinner" /> Generating Questions...</>
                ) : (
                  <><span className="btn-icon">⚡</span> I'm Ready — Start Interview</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== INTERVIEW PHASE ===== */}
      {phase === "interview" && questions.length > 0 && (
        <div className="interview-room">
          {/* Top bar */}
          <div className="interview-topbar">
            <div className="topbar-left">
              <span className="topbar-company">{companyName || "Mock"} Interview</span>
              <span className="topbar-role">{jobTitle}</span>
            </div>

            <div className="topbar-center">
              <div className="question-progress">
                {questions.map((_, i) => (
                  <div
                    key={i}
                    className={`progress-dot ${i === currentQuestionIndex ? "current" : ""} ${answers[i] ? "answered" : ""}`}
                    onClick={() => {
                      const newAnswers = [...answers]
                      newAnswers[currentQuestionIndex] = currentAnswer
                      setAnswers(newAnswers)
                      setCurrentQuestionIndex(i)
                      setCurrentAnswer(newAnswers[i] || "")
                    }}
                    title={`Question ${i + 1}`}
                  />
                ))}
              </div>
              <span className="question-counter">
                {currentQuestionIndex + 1} / {questions.length}
              </span>
            </div>

            <div className="topbar-right">
              <div className="timer-display">
                <span className="timer-icon">⏱️</span>
                <span className="timer-text">{formatTime(timerSeconds)}</span>
              </div>
              <button className="end-btn" onClick={finishInterview}>
                FINISH & GET REPORT
              </button>
            </div>
          </div>

          {/* Interview content */}
          <div className="interview-content">
            {/* Question panel */}
            <div className="question-panel">
              <div className="question-meta">
                <span className="q-category" title={questions[currentQuestionIndex].category}>
                  {getCategoryIcon(questions[currentQuestionIndex].category)} {questions[currentQuestionIndex].category}
                </span>
                <span className="q-difficulty" style={{ color: getDiffColor(questions[currentQuestionIndex].difficulty) }}>
                  {questions[currentQuestionIndex].difficulty}
                </span>
                <span className="q-number">Q{currentQuestionIndex + 1}</span>
              </div>

              <div className="question-text-wrapper">
                <h2 className="question-text">{questions[currentQuestionIndex].question}</h2>
              </div>

              <div className="question-topics">
                <span className="topics-label">Expected Topics:</span>
                <div className="topic-tags">
                  {questions[currentQuestionIndex].expectedTopics?.map((t, i) => (
                    <span key={i} className="topic-tag">{t}</span>
                  ))}
                </div>
              </div>

              {/* Navigation */}
              <div className="question-nav">
                <button
                  className="nav-btn prev"
                  onClick={goToPreviousQuestion}
                  disabled={currentQuestionIndex === 0}
                >
                  ← Previous
                </button>

                {currentQuestionIndex < questions.length - 1 ? (
                  <button className="nav-btn next" onClick={submitAnswer}>
                    Next →
                  </button>
                ) : (
                  <button className="nav-btn finish" onClick={finishInterview}>
                    Finish Interview →
                  </button>
                )}
              </div>
            </div>

            {/* Answer panel (Branch based on type) */}
            <div className="answer-panel">
              {questions[currentQuestionIndex].type === "mcq" ? (
                <div className="mcq-answer-view">
                  <h3 className="section-title-alt">Select Correct Option</h3>
                  <div className="mcq-options">
                    {questions[currentQuestionIndex].options?.map((opt, idx) => (
                      <button
                        key={idx}
                        className={`mcq-opt-btn ${selectedMcq === idx || currentAnswer === opt ? "selected" : ""}`}
                        onClick={() => {
                          setSelectedMcq(idx);
                          setCurrentAnswer(opt);
                        }}
                      >
                        <span className="opt-letter">{String.fromCharCode(65 + idx)}</span>
                        <span className="opt-text">{opt}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : questions[currentQuestionIndex].type === "coding" ? (
                <div className="coding-answer-view">
                  <div className="coding-header">
                    <div className="lang-picker">
                      {["javascript", "python", "cpp"].map(l => (
                        <button 
                          key={l}
                          className={codeLang === l ? "active" : ""} 
                          onClick={() => setCodeLang(l)}
                        >
                          {l.toUpperCase()}
                        </button>
                      ))}
                    </div>
                    <button className="run-code-btn" onClick={runCode} disabled={isRunningCode}>
                      {isRunningCode ? "Running..." : "▶ Run Code"}
                    </button>
                  </div>
                  
                  <div className="monaco-wrapper">
                    <Editor
                      height="450px"
                      theme="vs-dark"
                      language={codeLang === "cpp" ? "cpp" : codeLang}
                      value={codeAnswer || currentAnswer || questions[currentQuestionIndex]?.starterCode || ""}
                      onChange={(val) => {
                        const newVal = val || "";
                        setCodeAnswer(newVal);
                        setCurrentAnswer(newVal);
                      }}
                      options={{
                        fontSize: 14,
                        minimap: { enabled: false },
                        scrollBeyondLastLine: false,
                        automaticLayout: true,
                        padding: { top: 10, bottom: 10 },
                        fontFamily: "'Fira Code', 'Space Mono', monospace",
                        renderLineHighlight: "all",
                        cursorBlinking: "smooth",
                        cursorSmoothCaretAnimation: "on"
                      }}
                    />
                  </div>

                  {codeOutput && (
                    <div className="code-output-pane">
                      <h4>Execution Output:</h4>
                      <pre>{codeOutput}</pre>
                    </div>
                  )}

                  {questions[currentQuestionIndex].sampleInput && (
                    <div className="sample-io-pane">
                      <div className="sample-block">
                        <strong>Sample Input:</strong> <code>{questions[currentQuestionIndex].sampleInput}</code>
                      </div>
                      <div className="sample-block">
                        <strong>Expected Output:</strong> <code>{questions[currentQuestionIndex].sampleOutput}</code>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="answer-header">
                    <h3>Your Answer</h3>
                    <button
                      className={`voice-btn ${isRecording ? "recording" : ""}`}
                      onClick={toggleVoiceInput}
                      title="Voice input"
                    >
                      {isRecording ? "🔴 Stop Recording" : "🎤 Voice Input"}
                    </button>
                  </div>

                  <textarea
                    ref={answerRef}
                    className="answer-textarea"
                    value={currentAnswer}
                    onChange={e => setCurrentAnswer(e.target.value)}
                    placeholder="Type your answer here... Be detailed and provide examples where possible. You can also use the 🎤 voice input button above."
                    autoFocus
                  />

                  <div className="answer-footer">
                    <span className="char-count">{currentAnswer.length} characters</span>
                    <span className="answer-hint">
                      💡 Tip: Use the STAR method — Situation, Task, Action, Result
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===== EVALUATING PHASE ===== */}
      {phase === "evaluating" && (
        <div className="evaluating-screen">
          <div className="eval-loader">
            <div className="eval-ring" />
            <div className="eval-ring ring-2" />
            <div className="eval-ring ring-3" />
            <div className="eval-icon">🧠</div>
          </div>
          <h2 className="eval-title">Analyzing Your Performance</h2>
          <p className="eval-subtitle">AI is evaluating your answers against industry standards...</p>
          <div className="eval-steps">
            <div className="eval-step active">✓ Answers collected</div>
            <div className="eval-step active">→ Evaluating technical accuracy</div>
            <div className="eval-step">○ Analyzing communication skills</div>
            <div className="eval-step">○ Generating progress report</div>
          </div>
        </div>
      )}

      {/* ===== REPORT PHASE ===== */}
      {phase === "report" && evaluation && (
        <div className="interview-report">
          <button className="interview-exit-btn" onClick={onExit}>
            <span className="exit-icon">◀</span>
            <span>EXIT</span>
          </button>

          <div className="report-container">
            {/* Header */}
            <div className="report-header">
              <div className="report-glow" />
              <h1>📊 PERFORMANCE REPORT</h1>
              <p className="report-meta">{jobTitle} {companyName ? `at ${companyName}` : ""} • {formatTime(timerSeconds)} elapsed</p>
            </div>

            {/* Score hero */}
            <div className="score-hero">
              <div className="score-circle" style={{ borderColor: getScoreColor(evaluation.overallScore) }}>
                <div className="score-value" style={{ color: getScoreColor(evaluation.overallScore) }}>
                  {evaluation.overallScore}
                </div>
                <div className="score-label">SCORE</div>
              </div>
              <div className="grade-display" style={{ color: getGradeColor(evaluation.overallGrade) }}>
                {evaluation.overallGrade}
              </div>
              <div className="readiness-badge" style={{ borderColor: getReadinessColor(evaluation.readinessLevel), color: getReadinessColor(evaluation.readinessLevel) }}>
                {evaluation.readinessLevel}
              </div>
              <p className="verdict-text">{evaluation.verdict}</p>
            </div>

            {/* Tabs */}
            <div className="report-tabs">
              {([
                { key: "overview", label: "Overview", icon: "📊" },
                { key: "details", label: "Question Details", icon: "📝" },
                { key: "skills", label: "Skill Analysis", icon: "🎯" },
                { key: "improvement", label: "Improvement Plan", icon: "📈" },
              ] as { key: typeof activeReportTab; label: string; icon: string }[]).map(tab => (
                <button
                  key={tab.key}
                  className={`report-tab ${activeReportTab === tab.key ? "active" : ""}`}
                  onClick={() => setActiveReportTab(tab.key)}
                >
                  <span>{tab.icon}</span> {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="report-content">
              {/* Overview Tab */}
              {activeReportTab === "overview" && (
                <div className="tab-overview">
                  <div className="overview-grid">
                    <div className="overview-card strengths-card">
                      <h3>✅ Strengths</h3>
                      <ul>
                        {evaluation.strengths?.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="overview-card weaknesses-card">
                      <h3>⚠️ Areas to Improve</h3>
                      <ul>
                        {evaluation.weaknesses?.map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="overview-card nextsteps-card">
                      <h3>🚀 Next Steps</h3>
                      <ol>
                        {evaluation.nextSteps?.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </div>
              )}

              {/* Details Tab */}
              {activeReportTab === "details" && (
                <div className="tab-details">
                  {evaluation.questionScores?.map((qs, i) => (
                    <div key={i} className="question-detail-card">
                      <div className="detail-header">
                        <div className="detail-q-info">
                          <span className="detail-q-num">Q{qs.questionId}</span>
                          <span className="detail-q-text">{questions[i]?.question}</span>
                        </div>
                        <div className="detail-score" style={{ color: getScoreColor(qs.score) }}>
                          {qs.score}/100
                        </div>
                      </div>

                      <div className="detail-score-bar">
                        <div
                          className="score-fill"
                          style={{ width: `${qs.score}%`, background: getScoreColor(qs.score) }}
                        />
                      </div>

                      <div className="detail-body">
                        <div className="detail-section">
                          <h4>Your Answer:</h4>
                          <p className="user-answer-text">{answers[i] || "(No answer provided)"}</p>
                        </div>

                        <div className="detail-section">
                          <h4>Feedback:</h4>
                          <p>{qs.feedback}</p>
                        </div>

                        {qs.strengths?.length > 0 && (
                          <div className="detail-section">
                            <h4>✅ What you did well:</h4>
                            <ul>
                              {qs.strengths.map((s, j) => <li key={j}>{s}</li>)}
                            </ul>
                          </div>
                        )}

                        {qs.missedPoints?.length > 0 && (
                          <div className="detail-section">
                            <h4>❌ Missed Points:</h4>
                            <ul>
                              {qs.missedPoints.map((m, j) => <li key={j}>{m}</li>)}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Skills Tab */}
              {activeReportTab === "skills" && evaluation.skillRadar && (
                <div className="tab-skills">
                  <div className="radar-container">
                    <SkillRadarChart data={evaluation.skillRadar} />
                  </div>

                  <div className="skill-bars">
                    {Object.entries(evaluation.skillRadar).map(([key, value]) => (
                      <div key={key} className="skill-bar-row">
                        <span className="skill-name">
                          {key.replace(/([A-Z])/g, " $1").replace(/^./, s => s.toUpperCase())}
                        </span>
                        <div className="skill-bar-track">
                          <div
                            className="skill-bar-fill"
                            style={{ width: `${value}%`, background: getScoreColor(value as number) }}
                          />
                        </div>
                        <span className="skill-value" style={{ color: getScoreColor(value as number) }}>
                          {value}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Improvement Tab */}
              {activeReportTab === "improvement" && (
                <div className="tab-improvement">
                  {evaluation.improvementAreas?.map((area, i) => (
                    <div key={i} className="improvement-card">
                      <div className="improvement-header">
                        <span className="improvement-num">{i + 1}</span>
                        <h3>{area.area}</h3>
                      </div>
                      <p className="improvement-desc">{area.description}</p>
                      <div className="improvement-resources">
                        <h4>📚 Suggested Actions:</h4>
                        <ul>
                          {area.resources?.map((r, j) => (
                            <li key={j}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Report actions */}
            <div className="report-actions">
              <button className="retry-btn" onClick={() => {
                setPhase("setup")
                setTimerSeconds(0)
                setEvaluation(null)
                setQuestions([])
                setAnswers([])
              }}>
                ↻ Try Another Interview
              </button>
              <button className="exit-results-btn" onClick={onExit}>
                Exit Interview Room
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
