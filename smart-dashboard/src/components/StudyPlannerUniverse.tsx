import { useState, useEffect, useRef } from "react"
import * as pdfjsLib from "pdfjs-dist"
import { jsPDF } from "jspdf"

// Set up PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`

const API_BASE = "http://localhost:5000"

// ===== TYPES =====
type ImportantTopic = {
  topic: string
  priority: string
  estimatedHours: number
  difficulty: string
}

type AnalyzedSubject = {
  name: string
  examDate: string | null
  importantTopics: ImportantTopic[]
  totalEstimatedHours: number
  keyFormulas: string[]
  quickTips: string[]
  color: string
}

type ScheduleBlock = {
  time: string
  endTime: string
  subject: string
  topic: string
  type: string
  color: string
  completed: boolean
}

type DayPlan = {
  day: string
  dayType: string
  blocks: ScheduleBlock[]
}

type PaperAnswer = {
  questionNumber: number
  question: string
  answer: string
  difficulty: string
  marks: string | null
  examTip: string
}

type AnsweredPaper = {
  paperTitle: string
  totalQuestions: number
  answers: PaperAnswer[]
  overallTips: string[]
}

type Phase = "setup" | "analysis" | "schedule" | "papers" | "progress"

const SUBJECT_COLORS = [
  "#a855f7", "#f472b6", "#38bdf8", "#34d399",
  "#fbbf24", "#f87171", "#818cf8", "#fb923c",
  "#06b6d4", "#ec4899", "#84cc16", "#e879f9"
]

// ===== PDF TEXT EXTRACTOR =====
async function extractPdfText(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  let fullText = ""
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const textContent = await page.getTextContent()
    const pageText = textContent.items.map((item: any) => item.str).join(" ")
    fullText += pageText + "\n"
  }
  return fullText
}

// ===== COMPONENT =====
export default function StudyPlannerUniverse({ onExit }: { onExit: () => void }) {
  const [phase, setPhase] = useState<Phase>("setup")
  const [entranceAnim, setEntranceAnim] = useState(true)

  // Setup
  const [subjects, setSubjects] = useState<string[]>([])
  const [newSubject, setNewSubject] = useState("")
  const [examScheduleFile, setExamScheduleFile] = useState<File | null>(null)
  const [syllabusFile, setSyllabusFile] = useState<File | null>(null)
  const [examScheduleText, setExamScheduleText] = useState("")
  const [syllabusText, setSyllabusText] = useState("")
  const [hoursPerDay, setHoursPerDay] = useState(6)
  const [includeRevision, setIncludeRevision] = useState(true)

  // Analysis
  const [analyzedSubjects, setAnalyzedSubjects] = useState<AnalyzedSubject[]>([])
  const [loadingAnalysis, setLoadingAnalysis] = useState(false)

  // Schedule
  const [weekPlan, setWeekPlan] = useState<DayPlan[]>([])
  const [selectedDay, setSelectedDay] = useState(0)
  const [studyTips, setStudyTips] = useState<string[]>([])
  const [loadingSchedule, setLoadingSchedule] = useState(false)
  const [completedBlocks, setCompletedBlocks] = useState<Set<string>>(new Set())

  // Model papers
  const [modelPaperFile, setModelPaperFile] = useState<File | null>(null)
  const [modelPaperSubject, setModelPaperSubject] = useState("")
  const [answeredPaper, setAnsweredPaper] = useState<AnsweredPaper | null>(null)
  const [loadingPaper, setLoadingPaper] = useState(false)

  // Refs
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animRef = useRef<number>(0)
  const scheduleFileRef = useRef<HTMLInputElement>(null)
  const syllabusFileRef = useRef<HTMLInputElement>(null)
  const paperFileRef = useRef<HTMLInputElement>(null)

  // Entrance animation
  useEffect(() => {
    const t = setTimeout(() => setEntranceAnim(false), 1200)
    return () => clearTimeout(t)
  }, [])

  // Particle system
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    const particles = Array.from({ length: 50 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: Math.random() * 2.5 + 0.5,
      speed: Math.random() * 0.4 + 0.1,
      opacity: Math.random() * 0.5 + 0.1
    }))

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      particles.forEach(p => {
        p.y -= p.speed
        if (p.y < -10) { p.y = canvas.height + 10; p.x = Math.random() * canvas.width }
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(168, 85, 247, ${p.opacity})`
        ctx.fill()
      })
      animRef.current = requestAnimationFrame(animate)
    }
    animate()
    return () => cancelAnimationFrame(animRef.current)
  }, [])

  // ===== HANDLERS =====
  const addSubject = () => {
    if (newSubject.trim() && !subjects.includes(newSubject.trim())) {
      setSubjects([...subjects, newSubject.trim()])
      setNewSubject("")
    }
  }

  const handleScheduleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setExamScheduleFile(file)
      try {
        const text = await extractPdfText(file)
        setExamScheduleText(text)
      } catch { setExamScheduleText("") }
    }
  }

  const handleSyllabusFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSyllabusFile(file)
      try {
        const text = await extractPdfText(file)
        setSyllabusText(text)
      } catch { setSyllabusText("") }
    }
  }

  const handlePaperFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) setModelPaperFile(file)
  }

  // ===== AI: ANALYZE =====
  const analyzeSubjects = async () => {
    if (subjects.length === 0) return
    setLoadingAnalysis(true)
    try {
      const res = await fetch(`${API_BASE}/study/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjects, syllabusText, examScheduleText }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      const colored = (data.subjects || []).map((s: any, i: number) => ({
        ...s,
        color: SUBJECT_COLORS[i % SUBJECT_COLORS.length]
      }))
      setAnalyzedSubjects(colored)
      setPhase("analysis")
    } catch (err: any) {
      alert("Analysis failed: " + err.message)
    }
    setLoadingAnalysis(false)
  }

  // ===== AI: GENERATE SCHEDULE =====
  const generateSchedule = async () => {
    setLoadingSchedule(true)
    try {
      const res = await fetch(`${API_BASE}/study/schedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjects: analyzedSubjects,
          daysUntilExam: 30,
          hoursPerDay,
          includeRevision,
        }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      const plan = (data.weekPlan || []).map((day: any) => ({
        ...day,
        blocks: (day.blocks || []).map((b: any) => ({ ...b, completed: false }))
      }))
      setWeekPlan(plan)
      setStudyTips(data.studyTips || [])
      setSelectedDay(0)
      setCompletedBlocks(new Set())
      setPhase("schedule")
    } catch (err: any) {
      alert("Schedule generation failed: " + err.message)
    }
    setLoadingSchedule(false)
  }

  // ===== AI: ANSWER MODEL PAPER =====
  const answerPaper = async () => {
    if (!modelPaperFile) return
    setLoadingPaper(true)
    try {
      const text = await extractPdfText(modelPaperFile)
      const res = await fetch(`${API_BASE}/study/answer-paper`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paperText: text, subject: modelPaperSubject }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setAnsweredPaper(data)
    } catch (err: any) {
      alert("Failed to answer paper: " + err.message)
    }
    setLoadingPaper(false)
  }

  // ===== EXPORT ANSWERS AS PDF =====
  const exportAnswersPDF = () => {
    if (!answeredPaper) return
    const doc = new jsPDF()
    let y = 20
    doc.setFontSize(18)
    doc.text(answeredPaper.paperTitle || "Model Paper Answers", 15, y)
    y += 12

    answeredPaper.answers.forEach((a) => {
      if (y > 260) { doc.addPage(); y = 20 }
      doc.setFontSize(12)
      doc.setFont("helvetica", "bold")
      doc.text(`Q${a.questionNumber}. ${a.question}`, 15, y, { maxWidth: 175 })
      const qLines = doc.splitTextToSize(`Q${a.questionNumber}. ${a.question}`, 175)
      y += qLines.length * 6 + 4

      doc.setFont("helvetica", "normal")
      doc.setFontSize(11)
      const ansLines = doc.splitTextToSize(`Answer: ${a.answer}`, 175)
      ansLines.forEach((line: string) => {
        if (y > 280) { doc.addPage(); y = 20 }
        doc.text(line, 15, y)
        y += 5.5
      })

      doc.setFontSize(10)
      doc.setTextColor(100, 100, 100)
      doc.text(`[${a.difficulty}] Tip: ${a.examTip || ""}`, 15, y)
      doc.setTextColor(0, 0, 0)
      y += 12
    })

    doc.save(`${answeredPaper.paperTitle || "answers"}.pdf`)
  }

  // ===== TOGGLE BLOCK DONE =====
  const toggleBlock = (dayIdx: number, blockIdx: number) => {
    const key = `${dayIdx}-${blockIdx}`
    const next = new Set(completedBlocks)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    setCompletedBlocks(next)
  }

  const isBlockDone = (dayIdx: number, blockIdx: number) => completedBlocks.has(`${dayIdx}-${blockIdx}`)

  // Progress calc
  const totalBlocks = weekPlan.reduce((a, d) => a + d.blocks.filter(b => b.type !== "break").length, 0)
  const doneBlocks = completedBlocks.size
  const progressPct = totalBlocks > 0 ? Math.round((doneBlocks / totalBlocks) * 100) : 0

  const getPriorityColor = (p: string) => {
    switch (p) {
      case "Critical": return "#ef4444"
      case "High": return "#f59e0b"
      case "Medium": return "#3b82f6"
      default: return "#6b7280"
    }
  }

  const getTypeIcon = (t: string) => {
    switch (t) {
      case "study": return "📖"
      case "revision": return "🔄"
      case "practice": return "✍️"
      case "break": return "☕"
      default: return "📌"
    }
  }

  // ===== RENDER =====
  return (
    <div className={`study-universe ${entranceAnim ? "entering" : ""}`}>
      <canvas ref={canvasRef} className="study-particles" />

      {/* HEADER */}
      <div className="study-header">
        <button className="study-exit-btn" onClick={onExit}>
          <span className="exit-icon">◀</span>
          <span>EXIT PLANNER</span>
        </button>
        <div className="study-title-group">
          <div className="study-title">SMART STUDY PLANNER</div>
          <div className="study-subtitle">AI-POWERED EXAM PREPARATION</div>
        </div>
        <div className="exam-countdown">
          <div className="countdown-number">{progressPct}%</div>
          <div className="countdown-label">PROGRESS</div>
        </div>
      </div>

      {/* NAV */}
      <div className="study-nav">
        <button className={`study-nav-btn ${phase === "setup" ? "active" : ""}`} onClick={() => setPhase("setup")}>
          <span className="nav-icon">📋</span> SETUP
        </button>
        <button className={`study-nav-btn ${phase === "analysis" ? "active" : ""}`} onClick={() => setPhase("analysis")} disabled={analyzedSubjects.length === 0}>
          <span className="nav-icon">🔍</span> ANALYSIS
        </button>
        <button className={`study-nav-btn ${phase === "schedule" ? "active" : ""}`} onClick={() => setPhase("schedule")} disabled={weekPlan.length === 0}>
          <span className="nav-icon">📅</span> SCHEDULE
        </button>
        <button className={`study-nav-btn ${phase === "papers" ? "active" : ""}`} onClick={() => setPhase("papers")}>
          <span className="nav-icon">📝</span> MODEL PAPERS
        </button>
        <button className={`study-nav-btn ${phase === "progress" ? "active" : ""}`} onClick={() => setPhase("progress")} disabled={weekPlan.length === 0}>
          <span className="nav-icon">📊</span> PROGRESS
        </button>
      </div>

      {/* CONTENT */}
      <div className="study-content">

        {/* ===== SETUP PHASE ===== */}
        {phase === "setup" && (
          <div className="study-setup" style={{ animation: "fadeSlideUp 0.5s ease" }}>
            <div className="setup-card" style={{ gridColumn: "1 / -1", textAlign: "center", padding: "20px" }}>
              <h2 style={{ color: "#e9d5ff", fontSize: "22px", letterSpacing: "3px", margin: "0 0 6px" }}>🎓 CONFIGURE YOUR EXAM PREP</h2>
              <p style={{ color: "rgba(196,132,252,0.5)", fontSize: "13px", margin: 0 }}>Upload your exam schedule & syllabus PDFs for AI-powered analysis</p>
            </div>

            {/* Left: Subjects + PDFs */}
            <div className="setup-card">
              <h3>📚 Subjects</h3>
              <div className="subject-input-row">
                <input
                  type="text"
                  value={newSubject}
                  onChange={e => setNewSubject(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && addSubject()}
                  placeholder="e.g., Mathematics, Physics..."
                  className="study-input"
                />
                <button className="study-add-btn" onClick={addSubject}>+</button>
              </div>

              <div className="subjects-list">
                {subjects.map((sub, i) => (
                  <div key={i} className="subject-chip" style={{ borderColor: SUBJECT_COLORS[i % SUBJECT_COLORS.length] }}>
                    <div className="chip-color" style={{ background: SUBJECT_COLORS[i % SUBJECT_COLORS.length] }} />
                    <span className="chip-name">{sub}</span>
                    <button className="chip-remove" onClick={() => setSubjects(subjects.filter((_, j) => j !== i))}>×</button>
                  </div>
                ))}
                {subjects.length === 0 && (
                  <div className="empty-subjects">
                    <div className="empty-icon">📖</div>
                    <p>Add your subjects to get started</p>
                  </div>
                )}
              </div>

              {/* PDF Uploads */}
              <div style={{ marginTop: "20px", display: "flex", flexDirection: "column", gap: "12px" }}>
                <div
                  onClick={() => scheduleFileRef.current?.click()}
                  style={{
                    padding: "16px", background: "rgba(168,85,247,0.06)", border: "1px dashed rgba(168,85,247,0.35)",
                    borderRadius: "10px", cursor: "pointer", textAlign: "center", transition: "all 0.3s ease"
                  }}
                >
                  <input ref={scheduleFileRef} type="file" accept=".pdf" onChange={handleScheduleFile} hidden />
                  <div style={{ fontSize: "24px", marginBottom: "6px" }}>📄</div>
                  <div style={{ color: "#c084fc", fontSize: "12px", letterSpacing: "1px" }}>
                    {examScheduleFile ? `✓ ${examScheduleFile.name}` : "UPLOAD EXAM SCHEDULE (PDF)"}
                  </div>
                  {examScheduleText && <div style={{ color: "rgba(196,132,252,0.4)", fontSize: "10px", marginTop: "4px" }}>
                    {examScheduleText.length} chars extracted
                  </div>}
                </div>

                <div
                  onClick={() => syllabusFileRef.current?.click()}
                  style={{
                    padding: "16px", background: "rgba(168,85,247,0.06)", border: "1px dashed rgba(168,85,247,0.35)",
                    borderRadius: "10px", cursor: "pointer", textAlign: "center", transition: "all 0.3s ease"
                  }}
                >
                  <input ref={syllabusFileRef} type="file" accept=".pdf" onChange={handleSyllabusFile} hidden />
                  <div style={{ fontSize: "24px", marginBottom: "6px" }}>📚</div>
                  <div style={{ color: "#c084fc", fontSize: "12px", letterSpacing: "1px" }}>
                    {syllabusFile ? `✓ ${syllabusFile.name}` : "UPLOAD SYLLABUS (PDF)"}
                  </div>
                  {syllabusText && <div style={{ color: "rgba(196,132,252,0.4)", fontSize: "10px", marginTop: "4px" }}>
                    {syllabusText.length} chars extracted
                  </div>}
                </div>
              </div>
            </div>

            {/* Right: Config */}
            <div className="setup-card">
              <h3>⚙️ Settings</h3>

              <div style={{ marginBottom: "20px" }}>
                <label style={{ color: "rgba(196,132,252,0.7)", fontSize: "12px", letterSpacing: "1px", display: "block", marginBottom: "8px" }}>
                  STUDY HOURS PER DAY
                </label>
                <div style={{ display: "flex", gap: "8px" }}>
                  {[4, 6, 8, 10, 12].map(h => (
                    <button
                      key={h}
                      onClick={() => setHoursPerDay(h)}
                      style={{
                        flex: 1, padding: "10px", background: hoursPerDay === h ? "rgba(168,85,247,0.2)" : "rgba(0,0,0,0.3)",
                        border: `1px solid ${hoursPerDay === h ? "rgba(168,85,247,0.6)" : "rgba(168,85,247,0.15)"}`,
                        borderRadius: "8px", color: hoursPerDay === h ? "#e9d5ff" : "rgba(196,132,252,0.5)",
                        cursor: "pointer", fontSize: "14px", fontWeight: "700", transition: "all 0.3s ease"
                      }}
                    >
                      {h}h
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: "20px" }}>
                <label
                  style={{ color: "rgba(196,132,252,0.7)", fontSize: "12px", letterSpacing: "1px", display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }}
                  onClick={() => setIncludeRevision(!includeRevision)}
                >
                  <div style={{
                    width: "40px", height: "20px", borderRadius: "10px", position: "relative",
                    background: includeRevision ? "rgba(168,85,247,0.5)" : "rgba(255,255,255,0.1)",
                    border: `1px solid ${includeRevision ? "rgba(168,85,247,0.8)" : "rgba(255,255,255,0.15)"}`,
                    transition: "all 0.3s ease"
                  }}>
                    <div style={{
                      width: "14px", height: "14px", borderRadius: "50%", background: "#fff", position: "absolute",
                      top: "2px", left: includeRevision ? "22px" : "2px", transition: "all 0.3s ease",
                      boxShadow: includeRevision ? "0 0 8px rgba(168,85,247,0.6)" : "none"
                    }} />
                  </div>
                  INCLUDE REVISION BLOCKS
                </label>
              </div>

              <button
                className={`generate-btn ${subjects.length > 0 ? "ready" : "disabled"}`}
                onClick={analyzeSubjects}
                disabled={subjects.length === 0 || loadingAnalysis}
                style={{ marginTop: "30px" }}
              >
                {loadingAnalysis ? (
                  <div className="gen-loading"><div className="gen-spinner" /><span>AI ANALYZING...</span></div>
                ) : (
                  <><span className="gen-icon">🧠</span><span>ANALYZE SUBJECTS WITH AI</span></>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ===== ANALYSIS PHASE ===== */}
        {phase === "analysis" && (
          <div style={{ maxWidth: "1100px", margin: "0 auto", animation: "fadeSlideUp 0.5s ease" }}>
            <div style={{ textAlign: "center", marginBottom: "30px" }}>
              <h2 style={{ color: "#e9d5ff", fontSize: "22px", letterSpacing: "3px" }}>🔍 AI ANALYSIS RESULTS</h2>
              <p style={{ color: "rgba(196,132,252,0.5)", fontSize: "13px" }}>Topics prioritized by exam importance</p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
              {analyzedSubjects.map((sub, i) => (
                <div key={i} className="setup-card" style={{ borderColor: sub.color, borderLeftWidth: "3px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                    <h3 style={{ color: "#e9d5ff", margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
                      <span style={{ width: "12px", height: "12px", borderRadius: "50%", background: sub.color, display: "inline-block" }} />
                      {sub.name}
                    </h3>
                    <span style={{ color: "rgba(196,132,252,0.5)", fontSize: "11px" }}>
                      ~{sub.totalEstimatedHours}h total
                    </span>
                  </div>

                  {/* Important topics */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "16px" }}>
                    {sub.importantTopics?.map((t, j) => (
                      <div key={j} style={{
                        display: "flex", alignItems: "center", gap: "10px", padding: "8px 12px",
                        background: "rgba(0,0,0,0.25)", borderRadius: "6px",
                        borderLeft: `3px solid ${getPriorityColor(t.priority)}`
                      }}>
                        <span style={{
                          fontSize: "9px", fontWeight: "800", letterSpacing: "1px",
                          color: getPriorityColor(t.priority), minWidth: "55px"
                        }}>
                          {t.priority.toUpperCase()}
                        </span>
                        <span style={{ flex: 1, color: "#e9d5ff", fontSize: "13px" }}>{t.topic}</span>
                        <span style={{ color: "rgba(196,132,252,0.4)", fontSize: "11px" }}>{t.estimatedHours}h</span>
                        <span style={{ color: "rgba(196,132,252,0.4)", fontSize: "10px" }}>{t.difficulty}</span>
                      </div>
                    ))}
                  </div>

                  {/* Quick tips */}
                  {sub.quickTips?.length > 0 && (
                    <div style={{ borderTop: "1px solid rgba(168,85,247,0.1)", paddingTop: "10px" }}>
                      <div style={{ color: "rgba(196,132,252,0.5)", fontSize: "10px", letterSpacing: "1px", marginBottom: "6px" }}>QUICK TIPS</div>
                      {sub.quickTips.map((tip, k) => (
                        <div key={k} style={{ color: "rgba(196,132,252,0.7)", fontSize: "12px", marginBottom: "4px" }}>💡 {tip}</div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div style={{ textAlign: "center", marginTop: "30px" }}>
              <button
                className="generate-btn ready"
                onClick={generateSchedule}
                disabled={loadingSchedule}
              >
                {loadingSchedule ? (
                  <div className="gen-loading"><div className="gen-spinner" /><span>GENERATING SCHEDULE...</span></div>
                ) : (
                  <><span className="gen-icon">📅</span><span>GENERATE WEEKLY SCHEDULE</span></>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ===== SCHEDULE PHASE ===== */}
        {phase === "schedule" && weekPlan.length > 0 && (
          <div style={{ maxWidth: "1100px", margin: "0 auto", animation: "fadeSlideUp 0.5s ease" }}>
            {/* Day tabs */}
            <div style={{ display: "flex", gap: "8px", marginBottom: "24px", overflowX: "auto", paddingBottom: "4px" }}>
              {weekPlan.map((day, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedDay(i)}
                  style={{
                    padding: "12px 20px", borderRadius: "10px", cursor: "pointer", transition: "all 0.3s ease",
                    background: selectedDay === i ? "rgba(168,85,247,0.2)" : "rgba(0,0,0,0.3)",
                    border: `1px solid ${selectedDay === i ? "rgba(168,85,247,0.6)" : "rgba(168,85,247,0.1)"}`,
                    color: selectedDay === i ? "#e9d5ff" : "rgba(196,132,252,0.5)",
                    whiteSpace: "nowrap", fontSize: "12px", letterSpacing: "1px", fontWeight: "600"
                  }}
                >
                  {day.day}
                  <span style={{ display: "block", fontSize: "9px", opacity: 0.6, marginTop: "2px" }}>
                    {day.dayType}
                  </span>
                </button>
              ))}
            </div>

            {/* Schedule timeline */}
            <div className="study-schedule">
              <div className="schedule-title-row">
                <h3>{weekPlan[selectedDay].day} — {weekPlan[selectedDay].dayType}</h3>
                <div className="schedule-date">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</div>
              </div>
              <div className="schedule-timeline">
                {weekPlan[selectedDay].blocks.map((block, i) => (
                  <div
                    key={i}
                    className={`timeline-block ${isBlockDone(selectedDay, i) ? "completed" : ""}`}
                    onClick={() => block.type !== "break" && toggleBlock(selectedDay, i)}
                    style={{ cursor: block.type !== "break" ? "pointer" : "default" }}
                  >
                    <div className="block-time">{block.time}</div>
                    <div className="block-connector">
                      <div className="connector-dot" style={{ background: block.color || "#a855f7" }} />
                      {i < weekPlan[selectedDay].blocks.length - 1 && <div className="connector-line" />}
                    </div>
                    <div className="block-content" style={{ borderLeftColor: block.color || "#a855f7" }}>
                      <div style={{ flex: 1 }}>
                        <div className="block-subject">
                          {getTypeIcon(block.type)} {block.subject}
                        </div>
                        {block.topic && (
                          <div style={{ color: "rgba(196,132,252,0.5)", fontSize: "11px", marginTop: "2px" }}>
                            {block.topic}
                          </div>
                        )}
                      </div>
                      <div className="block-duration">{block.endTime ? `→ ${block.endTime}` : ""}</div>
                      {isBlockDone(selectedDay, i) && <div className="block-check">✓</div>}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Study tips */}
            {studyTips.length > 0 && (
              <div className="setup-card" style={{ marginTop: "20px", padding: "20px" }}>
                <h3 style={{ color: "#e9d5ff", marginBottom: "12px" }}>💡 AI Study Tips</h3>
                {studyTips.map((tip, i) => (
                  <div key={i} style={{ color: "rgba(196,132,252,0.7)", fontSize: "13px", marginBottom: "8px", paddingLeft: "12px", borderLeft: "2px solid rgba(168,85,247,0.3)" }}>
                    {tip}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ===== MODEL PAPERS PHASE ===== */}
        {phase === "papers" && (
          <div style={{ maxWidth: "900px", margin: "0 auto", animation: "fadeSlideUp 0.5s ease" }}>
            <div style={{ textAlign: "center", marginBottom: "30px" }}>
              <h2 style={{ color: "#e9d5ff", fontSize: "22px", letterSpacing: "3px" }}>📝 MODEL PAPER SOLVER</h2>
              <p style={{ color: "rgba(196,132,252,0.5)", fontSize: "13px" }}>Upload a model/previous year paper and AI will answer all questions</p>
            </div>

            <div className="setup-card" style={{ marginBottom: "20px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "16px", alignItems: "end" }}>
                <div>
                  <label style={{ color: "rgba(196,132,252,0.7)", fontSize: "12px", letterSpacing: "1px", display: "block", marginBottom: "8px" }}>SUBJECT</label>
                  <select
                    value={modelPaperSubject}
                    onChange={e => setModelPaperSubject(e.target.value)}
                    className="study-input"
                    style={{ background: "rgba(0,0,0,0.4)", color: "#e9d5ff" }}
                  >
                    <option value="">Select subject...</option>
                    {subjects.map((s, i) => <option key={i} value={s}>{s}</option>)}
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div
                  onClick={() => paperFileRef.current?.click()}
                  style={{
                    padding: "16px 28px", background: "rgba(168,85,247,0.06)", border: "1px dashed rgba(168,85,247,0.35)",
                    borderRadius: "10px", cursor: "pointer", textAlign: "center"
                  }}
                >
                  <input ref={paperFileRef} type="file" accept=".pdf" onChange={handlePaperFile} hidden />
                  <div style={{ color: "#c084fc", fontSize: "12px", letterSpacing: "1px" }}>
                    {modelPaperFile ? `✓ ${modelPaperFile.name}` : "📄 UPLOAD MODEL PAPER"}
                  </div>
                </div>
              </div>

              <button
                className={`generate-btn ${modelPaperFile ? "ready" : "disabled"}`}
                onClick={answerPaper}
                disabled={!modelPaperFile || loadingPaper}
                style={{ marginTop: "20px" }}
              >
                {loadingPaper ? (
                  <div className="gen-loading"><div className="gen-spinner" /><span>AI SOLVING PAPER...</span></div>
                ) : (
                  <><span className="gen-icon">🧠</span><span>SOLVE WITH AI</span></>
                )}
              </button>
            </div>

            {/* Answered Paper Display */}
            {answeredPaper && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                  <h3 style={{ color: "#e9d5ff", letterSpacing: "2px" }}>
                    {answeredPaper.paperTitle} — {answeredPaper.totalQuestions} Questions
                  </h3>
                  <button
                    onClick={exportAnswersPDF}
                    style={{
                      padding: "10px 22px", background: "rgba(168,85,247,0.15)", border: "1px solid rgba(168,85,247,0.4)",
                      borderRadius: "8px", color: "#c084fc", cursor: "pointer", fontSize: "12px", letterSpacing: "1px",
                      transition: "all 0.3s ease"
                    }}
                  >
                    📥 EXPORT AS PDF
                  </button>
                </div>

                {answeredPaper.answers.map((a, i) => (
                  <div key={i} className="setup-card" style={{ marginBottom: "12px", padding: "18px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
                      <div style={{ color: "#e9d5ff", fontWeight: "600", fontSize: "14px" }}>
                        Q{a.questionNumber}. {a.question}
                      </div>
                      <span style={{
                        padding: "3px 10px", borderRadius: "12px", fontSize: "10px", fontWeight: "700",
                        background: a.difficulty === "Hard" ? "rgba(239,68,68,0.15)" : a.difficulty === "Medium" ? "rgba(245,158,11,0.15)" : "rgba(52,211,153,0.15)",
                        color: a.difficulty === "Hard" ? "#f87171" : a.difficulty === "Medium" ? "#fbbf24" : "#34d399",
                        border: `1px solid ${a.difficulty === "Hard" ? "rgba(239,68,68,0.3)" : a.difficulty === "Medium" ? "rgba(245,158,11,0.3)" : "rgba(52,211,153,0.3)"}`
                      }}>
                        {a.difficulty}
                      </span>
                    </div>
                    <div style={{
                      color: "rgba(196,132,252,0.8)", fontSize: "13px", lineHeight: "1.7",
                      background: "rgba(0,0,0,0.2)", padding: "14px", borderRadius: "8px",
                      borderLeft: "3px solid rgba(168,85,247,0.4)", whiteSpace: "pre-wrap"
                    }}>
                      {a.answer}
                    </div>
                    {a.examTip && (
                      <div style={{ marginTop: "8px", color: "rgba(196,132,252,0.5)", fontSize: "11px" }}>
                        💡 <strong>Exam Tip:</strong> {a.examTip}
                      </div>
                    )}
                  </div>
                ))}

                {answeredPaper.overallTips?.length > 0 && (
                  <div className="setup-card" style={{ padding: "18px" }}>
                    <h4 style={{ color: "#e9d5ff", marginBottom: "10px" }}>🎯 Overall Tips</h4>
                    {answeredPaper.overallTips.map((t, i) => (
                      <div key={i} style={{ color: "rgba(196,132,252,0.7)", fontSize: "12px", marginBottom: "6px" }}>▸ {t}</div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ===== PROGRESS PHASE ===== */}
        {phase === "progress" && (
          <div style={{ maxWidth: "800px", margin: "0 auto", animation: "fadeSlideUp 0.5s ease" }}>
            <div style={{ textAlign: "center", marginBottom: "30px" }}>
              <h2 style={{ color: "#e9d5ff", fontSize: "22px", letterSpacing: "3px" }}>📊 STUDY PROGRESS</h2>
            </div>

            <div className="setup-card" style={{ textAlign: "center", marginBottom: "20px", padding: "30px" }}>
              <svg width="180" height="180" viewBox="0 0 180 180" style={{ display: "block", margin: "0 auto" }}>
                <circle cx="90" cy="90" r="78" stroke="rgba(168,85,247,0.15)" strokeWidth="10" fill="none" />
                <circle
                  cx="90" cy="90" r="78"
                  stroke="url(#progGrad)"
                  strokeWidth="10"
                  fill="none"
                  strokeDasharray={`${2 * Math.PI * 78}`}
                  strokeDashoffset={`${2 * Math.PI * 78 * (1 - progressPct / 100)}`}
                  strokeLinecap="round"
                  style={{ transition: "stroke-dashoffset 1s ease", transform: "rotate(-90deg)", transformOrigin: "center" }}
                />
                <defs>
                  <linearGradient id="progGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#a855f7" />
                    <stop offset="100%" stopColor="#f472b6" />
                  </linearGradient>
                </defs>
              </svg>
              <div style={{ position: "relative", top: "-105px", color: "#e9d5ff", fontSize: "36px", fontWeight: "800" }}>{progressPct}%</div>
              <div style={{ color: "rgba(196,132,252,0.5)", fontSize: "12px", letterSpacing: "2px", marginTop: "-60px" }}>
                {doneBlocks}/{totalBlocks} BLOCKS COMPLETED
              </div>
            </div>

            {/* Per-subject breakdown */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {analyzedSubjects.map((sub, i) => {
                const subBlocks = weekPlan.flatMap((d, di) =>
                  d.blocks.map((b, bi) => ({ ...b, dayIdx: di, blockIdx: bi }))
                ).filter(b => b.subject === sub.name)
                const subDone = subBlocks.filter(b => completedBlocks.has(`${b.dayIdx}-${b.blockIdx}`)).length
                const subPct = subBlocks.length > 0 ? Math.round((subDone / subBlocks.length) * 100) : 0

                return (
                  <div key={i} className="setup-card" style={{ padding: "14px 18px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                      <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: sub.color }} />
                      <span style={{ flex: 1, color: "#e9d5ff", fontSize: "14px", fontWeight: "500" }}>{sub.name}</span>
                      <span style={{ color: "#c084fc", fontWeight: "700" }}>{subPct}%</span>
                    </div>
                    <div style={{ height: "6px", background: "rgba(168,85,247,0.1)", borderRadius: "3px", overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${subPct}%`, background: sub.color, borderRadius: "3px", transition: "width 0.5s ease" }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
