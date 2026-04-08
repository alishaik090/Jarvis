import { useState } from "react"

export default function Login({ onLogin }: { onLogin: (user: any) => void }) {
  const [isRegistering, setIsRegistering] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [name, setName] = useState("")
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (!email || !password || (isRegistering && !name)) {
      setError("Please fill all fields")
      return
    }

    if (!email.endsWith("@gmail.com")) {
      setError("Please use a valid Gmail address (@gmail.com)")
      return
    }

    try {
      const endpoint = isRegistering ? "/auth/register" : "/auth/login"
      const res = await fetch(`http://localhost:5000${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name }),
      })
      const data = await res.json()
      
      if (data.error) {
        setError(data.error)
      } else {
        if (isRegistering) {
          // After registration, auto login
          const loginRes = await fetch("http://localhost:5000/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
          })
          const loginData = await loginRes.json()
          onLogin(loginData.user)
        } else {
          onLogin(data.user)
        }
      }
    } catch (err) {
      setError("Authentication server is offline")
    }
  }

  return (
    <div className="app-center" style={{ position: "fixed", inset: 0, zIndex: 9999 }}>
      <div 
        className="summary-hud-select-stage" 
        style={{ 
          background: "linear-gradient(160deg, #07131c, #02070c)", 
          padding: "40px", 
          borderRadius: "14px", 
          border: "1px solid rgba(0,255,255,0.45)", 
          boxShadow: "0 0 35px rgba(0,255,255,0.15)",
          width: "350px"
        }}
      >
        <div style={{ marginBottom: "20px", display: "flex", justifyContent: "center" }}>
          <div className="core" style={{ position: "relative", width: "60px", height: "60px", fontSize: "14px", cursor: "default" }}>J.</div>
        </div>
        
        <h3 style={{ color: "#9ffcff", marginBottom: "30px", letterSpacing: "2px", textAlign: "center" }}>
          {isRegistering ? "CREATE ACCOUNT" : "SYSTEM LOGIN"}
        </h3>

        <form onSubmit={handleSubmit} style={{ width: "100%", display: "flex", flexDirection: "column", gap: "15px" }}>
          {isRegistering && (
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="summary-topic-input"
              style={{ width: "100%", boxSizing: "border-box", textAlign: "left" }}
            />
          )}

          <input
            type="email"
            placeholder="Gmail Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="summary-topic-input"
            style={{ width: "100%", boxSizing: "border-box", textAlign: "left" }}
          />
          
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="summary-topic-input"
            style={{ width: "100%", boxSizing: "border-box", textAlign: "left" }}
          />

          {error && <div style={{ color: "rgba(255,100,100,0.9)", fontSize: "13px", textAlign: "center" }}>{error}</div>}

          <button 
            type="submit" 
            style={{ 
              marginTop: "10px", 
              padding: "12px", 
              background: "rgba(0,255,255,0.15)", 
              border: "1px solid rgba(0,255,255,0.4)", 
              color: "#9ffcff", 
              cursor: "pointer", 
              borderRadius: "8px", 
              fontWeight: "bold", 
              letterSpacing: "2px",
              transition: "0.2s"
            }}
            onMouseOver={e => e.currentTarget.style.background = "rgba(0,255,255,0.3)"}
            onMouseOut={e => e.currentTarget.style.background = "rgba(0,255,255,0.15)"}
          >
            {isRegistering ? "REGISTER" : "AUTHENTICATE"}
          </button>
        </form>

        <div style={{ marginTop: "20px", textAlign: "center" }}>
          <button 
            type="button" 
            onClick={() => { setIsRegistering(!isRegistering); setError(""); }} 
            style={{ background: "none", border: "none", color: "rgba(159,252,255,0.6)", cursor: "pointer", textDecoration: "underline", fontSize: "13px" }}
          >
            {isRegistering ? "Already have an account? Login" : "Need access? Register"}
          </button>
        </div>
      </div>
    </div>
  )
}
