import { useState } from "react"

type Props = {
  onClose: () => void
}

const questions = [
  {
    q: "What is an Operating System?",
    options: [
      "Interface between user and hardware",
      "Compiler software",
      "Antivirus program",
      "Hardware component"
    ]
  },
  {
    q: "Which OS is open source?",
    options: ["Windows", "Linux", "macOS", "DOS"]
  },
  {
    q: "What manages CPU scheduling?",
    options: [
      "Kernel",
      "Shell",
      "File system",
      "BIOS"
    ]
  }
]

export default function QuizHud({ onClose }: Props) {
  const [index, setIndex] = useState(0)

  const prev = () => index > 0 && setIndex(index - 1)
  const next = () => index < questions.length - 1 && setIndex(index + 1)

  return (
    <div className="quiz-carousel-overlay" onClick={onClose}>
      <div className="quiz-carousel" onClick={e => e.stopPropagation()}>
        
        <button className="arrow left" onClick={prev}>◀</button>

        <div className="cards">
          {questions.map((item, i) => {
            let position = "hidden"
            if (i === index) position = "center"
            else if (i === index - 1) position = "left"
            else if (i === index + 1) position = "right"

            return (
              <div key={i} className={`quiz-card ${position}`}>
                <h3>{item.q}</h3>
                <div className="options">
                  {item.options.map((op, k) => (
                    <div key={k} className="option">
                      {String.fromCharCode(65 + k)}. {op}
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        <button className="arrow right" onClick={next}>▶</button>

      </div>
    </div>
  )
}
