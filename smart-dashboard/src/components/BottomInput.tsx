import { useState } from "react"

type Props = {
  onSend: (text: string) => void
}

export default function BottomInput({ onSend }: Props) {
  const [value, setValue] = useState("")

  const send = () => {
    if (!value.trim()) return
    onSend(value)
    setValue("")
  }

  return (
    <div className="bottom-input">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Ask Jarvis..."
        onKeyDown={(e) => e.key === "Enter" && send()}
      />
      <button onClick={send}>Send</button>
    </div>
  )
}

