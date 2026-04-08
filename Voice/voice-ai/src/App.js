import React, { useState } from "react";
import axios from "axios";

function App() {
  const [topic, setTopic] = useState("");
  const [sentences, setSentences] = useState([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [loading, setLoading] = useState(false);

  const [depth, setDepth] = useState("short");
  const [includeExample, setIncludeExample] = useState(false);

  // 🔊 Voice function
  const speak = (lines) => {
    const synth = window.speechSynthesis;
    synth.cancel();

    lines.forEach((sentence, index) => {
      const utterance = new SpeechSynthesisUtterance(sentence);

      utterance.onstart = () => setActiveIndex(index);

      utterance.onend = () => {
        if (index === lines.length - 1) setActiveIndex(-1);
      };

      synth.speak(utterance);
    });
  };

  // 🤖 Generate explanation
  const generateExplanation = async () => {
    if (!topic.trim()) {
      alert("Enter a topic");
      return;
    }

    try {
      setLoading(true);

      const res = await axios.post("http://localhost:5000/explain", {
        topic,
        depth,
        includeExample,
      });

      const text = res.data[0]?.generated_text;

      if (!text) {
        alert("No response from AI");
        return;
      }

      // ✂ Split sentences
      const split = text
        .split(".")
        .filter((s) => s.trim() !== "")
        .map((s) => s + ".");

      setSentences(split);

      // 🔊 Speak
      speak(split);
    } catch (err) {
      console.error(err);
      alert("Error check console");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "40px", fontFamily: "Arial" }}>
      <h1>Voice AI Tutor</h1>

      {/* 🔍 Input */}
      <input
        type="text"
        value={topic}
        onChange={(e) => setTopic(e.target.value)}
        placeholder="Enter topic"
        style={{ padding: "10px", width: "300px", marginRight: "10px" }}
      />

      <button onClick={generateExplanation}>🔍 Explain</button>

      {/* 🎚️ Controls */}
      <div style={{ marginTop: "15px" }}>
        <label>Depth: </label>
        <select
          value={depth}
          onChange={(e) => setDepth(e.target.value)}
        >
          <option value="short">Short</option>
          <option value="medium">Medium</option>
          <option value="detailed">Detailed</option>
        </select>

        <label style={{ marginLeft: "20px" }}>
          <input
            type="checkbox"
            checked={includeExample}
            onChange={(e) => setIncludeExample(e.target.checked)}
          />
          Include Example
        </label>
      </div>

      {/* ⏳ Loading */}
      {loading && <p>⏳ Generating...</p>}

      {/* 📄 Output */}
      <div style={{ marginTop: "20px" }}>
        {sentences.map((s, i) => (
          <p
            key={i}
            style={{
              background: i === activeIndex ? "#d1f7ff" : "transparent",
              padding: "10px",
              borderRadius: "8px",
              transition: "0.3s",
            }}
          >
            {s}
          </p>
        ))}
      </div>
    </div>
  );
}

export default App;