const express = require("express");
const cors = require("cors");
const Groq = require("groq-sdk");

const app = express();
app.use(cors());
app.use(express.json());

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY || "YOUR_GROQ_API_KEY", // 🔴 replace with your key
});

const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("smart_dashboard.db");
const axios = require("axios");

// ===== COMPILER ENDPOINT (Wandbox) =====
app.post("/compile", async (req, res) => {
    const { code, lang, input } = req.body;
    
    let compiler = "nodejs-head";
    if (lang === "python" || lang === "python3") compiler = "cpython-head";
    if (lang === "cpp" || lang === "cpp17") compiler = "gcc-head";

    try {
        const response = await axios.post("https://wandbox.org/api/compile.json", {
            compiler: compiler,
            code: code,
            stdin: input || ""
        });
        
        let output = response.data.program_message || "";
        if (response.data.program_error) output += "\nError: " + response.data.program_error;
        if (response.data.compiler_message) output += "\nCompiler: " + response.data.compiler_message;

        res.json({ output });
    } catch (err) {
        console.error("Compile Error:", err);
        res.status(500).json({ error: "Compilation service unavailable" });
    }
});

// ===== DB INITIALIZATION =====
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE,
        password TEXT,
        name TEXT,
        score INTEGER DEFAULT 0
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_email TEXT,
        query TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
});

// ===== DYNAMIC AUTH ENDPOINTS =====
app.post("/auth/register", (req, res) => {
    const { email, password, name } = req.body;
    db.run(`INSERT INTO users (email, password, name) VALUES (?, ?, ?)`, [email, password, name], function (err) {
        if (err) return res.status(400).json({ error: "User already exists or failed to register" });
        res.json({ success: true, userId: this.lastID });
    });
});

app.post("/auth/login", (req, res) => {
    const { email, password } = req.body;
    db.get(`SELECT * FROM users WHERE email = ? AND password = ?`, [email, password], (err, user) => {
        if (err || !user) return res.status(401).json({ error: "Invalid credentials" });
        res.json({ success: true, user });
    });
});

app.post("/auth/update-score", (req, res) => {
    const { email, points } = req.body;
    db.run(`UPDATE users SET score = score + ? WHERE email = ?`, [points, email], (err) => {
        if (err) res.status(500).json({ error: "Failed to update score" });
        else res.json({ success: true });
    });
});

// ===== DYNAMIC HISTORY ENDPOINTS =====
app.get("/history/:email", (req, res) => {
    const email = req.params.email;
    db.all(`SELECT query, timestamp FROM history WHERE user_email = ? ORDER BY timestamp DESC LIMIT 10`, [email], (err, rows) => {
        if (err) res.status(500).json({ error: "Failed to fetch history" });
        else res.json({ history: rows.map(r => r.query) });
    });
});

app.post("/history/add", (req, res) => {
    const { email, query } = req.body;
    db.run(`INSERT INTO history (user_email, query) VALUES (?, ?)`, [email, query], (err) => {
        if (err) res.status(500).json({ error: "Failed to add to history" });
        else res.json({ success: true });
    });
});

// ===== DYNAMIC JARVIS CHAT =====
app.post("/jarvis/chat", async (req, res) => {
    try {
        const { message, email, history } = req.body;

        const systemPrompt = `You are JARVIS, an advanced, ultra-intelligent, and extremely efficient artificial intelligence assistant. 
        Personality: Futuristic, calm, sophisticated, slightly witty, and highly helpful.
        Direct and concise in your speech (unless asked for detail).
        You are part of the 'Smart Dashboard' ecosystem.
        Current User: ${email || "Guest"}.
        Task: Provide an intelligent response to the user's message.`;

        const messages = [
            { role: "system", content: systemPrompt },
        ];

        // Add some basic context history if provided
        if (history && history.length > 0) {
            history.slice(-3).forEach(h => {
                messages.push({ role: "user", content: h });
            });
        }
        
        messages.push({ role: "user", content: message });

        const response = await groq.chat.completions.create({
            model: "llama-3.1-8b-instant",
            messages: messages,
            temperature: 0.7,
            max_tokens: 500,
        });

        const reply = response.choices[0].message.content;

        // Log this to history too
        if (email) {
            db.run(`INSERT INTO history (user_email, query) VALUES (?, ?)`, [email, `Chat: ${message.substring(0, 30)}...`]);
        }

        res.json({ reply });
    } catch (err) {
        console.error(err);
        res.status(500).json({ reply: "I am sorry, my central processing unit is experiencing an error. Please try again later." });
    }
});

// ===== EXISTING: Explain Endpoint (Updated to log history) =====
app.post("/explain", async (req, res) => {
    try {
        const { topic, depth, includeExample, email } = req.body;

        // Log to history if email provided
        if (email) {
            db.run(`INSERT INTO history (user_email, query) VALUES (?, ?)`, [email, `Topic: ${topic}`]);
        }

        let depthText = "";
        if (depth === "short") depthText = "in 2 simple sentences";
        else if (depth === "medium") depthText = "in 4-5 simple sentences";
        else depthText = "in a detailed explanation";

        let exampleText = includeExample
            ? "with a simple real-world example"
            : "";

        const prompt = `Explain ${topic} ${depthText} ${exampleText} for a beginner.`;

        const response = await groq.chat.completions.create({
            model: "llama-3.1-8b-instant",
            messages: [
                {
                    role: "user",
                    content: prompt,
                },
            ],
        });

        const text = response.choices[0].message.content;
        res.json([{ generated_text: text }]);
    } catch (err) {
        console.error("FULL ERROR:", err);
        res.status(500).json({ error: "Groq API failed" });
    }
});

// ===== NEW: Mock Interview — Generate Requirements =====
app.post("/interview/requirements", async (req, res) => {
    try {
        const { companyName, jobTitle, jobDescription } = req.body;

        const prompt = `You are a senior technical recruiter. Based on the following job details, generate a detailed list of requirements and skills needed for this role.

Company: ${companyName || "Not specified"}
Job Title: ${jobTitle || "Not specified"}
Job Description: ${jobDescription || "Not provided"}

Respond ONLY in this exact JSON format (no markdown, no wrapping):
{
  "roleSummary": "A 2-3 sentence summary of what this role demands",
  "technicalSkills": ["skill1", "skill2", "skill3", "skill4", "skill5"],
  "softSkills": ["skill1", "skill2", "skill3"],
  "keyTopics": ["topic1", "topic2", "topic3", "topic4", "topic5", "topic6"],
  "experienceLevel": "Entry/Mid/Senior",
  "preparationTips": ["tip1", "tip2", "tip3", "tip4"]
}`;

        const response = await groq.chat.completions.create({
            model: "llama-3.1-8b-instant",
            messages: [
                { role: "system", content: "You are a JSON-only response bot. Never use markdown formatting. Only output valid JSON." },
                { role: "user", content: prompt },
            ],
            temperature: 0.7,
            max_tokens: 1024,
        });

        const text = response.choices[0].message.content;

        // Try to parse JSON from the response
        let parsed;
        try {
            // Try direct parse first
            parsed = JSON.parse(text);
        } catch {
            // Try to extract JSON from the response
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                parsed = JSON.parse(jsonMatch[0]);
            } else {
                throw new Error("Could not parse AI response as JSON");
            }
        }

        res.json(parsed);
    } catch (err) {
        console.error("Requirements Error:", err);
        res.status(500).json({ error: "Failed to generate requirements" });
    }
});

// ===== NEW: Mock Interview — Generate Questions =====
app.post("/interview/start", async (req, res) => {
    try {
        const { companyName, jobTitle, jobDescription, interviewType, questionCount } = req.body;

        const count = questionCount || 8;
        const type = interviewType || "mixed";

        let typeInstruction = "";
        if (type === "coding") {
            typeInstruction = "Focus STRICTLY on coding skill tests. Ask ONLY about Data Structures, Algorithms, time/space complexity, and logic problems. Include specific algorithmic challenges (e.g. 'How would you find the intersection of two linked lists?').";
        } else if (type === "technical") {
            typeInstruction = "Focus ONLY on technical theory, System Design, Architecture, scalability, and domain-specific knowledge (like React/Node internals).";
        } else if (type === "behavioral") {
            typeInstruction = "Focus ONLY on behavioral questions — teamwork, conflict resolution, leadership, past experiences, STAR method.";
        } else if (type === "hr") {
            typeInstruction = "Focus ONLY on HR questions — salary expectations, career goals, why this company, strengths/weaknesses.";
        } else {
            typeInstruction = "Include a MIX of technical (50%), behavioral (30%), and HR (20%) questions.";
        }

        const prompt = `You are an expert interviewer at ${companyName || "a top tech company"} conducting a mock interview for the role of "${jobTitle || "Software Engineer"}".

Job Description: ${jobDescription || "General software engineering role"}

${typeInstruction}

Generate exactly ${count} interview questions. 
If the interview type is Mixed, include:
- 40% Conceptual/Theoretical (Type: 'conceptual')
- 30% Multiple Choice (Type: 'mcq')
- 30% Coding/Algorithmic (Type: 'coding')

If the interview type is Coding Skill, include:
- 100% Coding/Algorithmic (Type: 'coding')

Each question object MUST follow this structure:
{
  "id": 1,
  "question": "the question text",
  "category": "category name",
  "difficulty": "Easy/Medium/Hard",
  "type": "conceptual" | "mcq" | "coding",
  "options": ["A", "B", "C", "D"], // Only for mcq
  "correctOption": 0, // Index for mcq
  "starterCode": "Initial code for coding task", // for coding
  "sampleInput": "example input", // for coding
  "sampleOutput": "expected output", // for coding
  "expectedTopics": ["topic1", "topic2"],
  "idealAnswerPoints": ["point 1", "point 2"]
}

Respond ONLY in this exact JSON format.

{
  "questions": [...]
}`;

        const response = await groq.chat.completions.create({
            model: "llama-3.1-8b-instant",
            messages: [
                { role: "system", content: "You are a JSON-only response bot. Never use markdown formatting. Only output valid JSON." },
                { role: "user", content: prompt },
            ],
            temperature: 0.8,
            max_tokens: 3000,
        });

        const text = response.choices[0].message.content;

        let parsed;
        try {
            parsed = JSON.parse(text);
        } catch {
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                parsed = JSON.parse(jsonMatch[0]);
            } else {
                throw new Error("Could not parse AI response as JSON");
            }
        }

        res.json(parsed);
    } catch (err) {
        console.error("Interview Start Error:", err);
        res.status(500).json({ error: "Failed to generate interview questions" });
    }
});

// ===== NEW: Mock Interview — Evaluate Answers =====
app.post("/interview/evaluate", async (req, res) => {
    try {
        const { companyName, jobTitle, questions, answers } = req.body;

        // Build the Q&A pairs for evaluation
        let qaPairs = "";
        questions.forEach((q, i) => {
            qaPairs += `\nQuestion ${i + 1} [${q.category} - ${q.difficulty}]: ${q.question}\n`;
            qaPairs += `Ideal points: ${q.idealAnswerPoints.join(", ")}\n`;
            qaPairs += `Candidate Answer: ${answers[i] || "(No answer provided)"}\n`;
        });

        const prompt = `You are a senior interviewer at ${companyName || "a top company"} evaluating a candidate for the role of "${jobTitle || "Software Engineer"}".

Here are the questions asked and the candidate's answers:
${qaPairs}

Evaluate the candidate's performance thoroughly. Be constructive but honest.

Respond ONLY in this exact JSON format (no markdown, no wrapping):
{
  "overallScore": 75,
  "overallGrade": "B+",
  "verdict": "A 2 sentence overall verdict",
  "questionScores": [
    {
      "questionId": 1,
      "score": 80,
      "feedback": "Specific feedback for this answer",
      "missedPoints": ["what they missed"],
      "strengths": ["what they did well"]
    }
  ],
  "strengths": ["Overall strength 1", "Overall strength 2", "Overall strength 3"],
  "weaknesses": ["Weakness 1", "Weakness 2", "Weakness 3"],
  "improvementAreas": [
    {
      "area": "Area name",
      "description": "What to improve",
      "resources": ["Suggested resource or action"]
    }
  ],
  "skillRadar": {
    "technicalKnowledge": 70,
    "problemSolving": 65,
    "communication": 80,
    "codeQuality": 60,
    "systemDesign": 50,
    "behavioral": 85
  },
  "readinessLevel": "Not Ready/Needs Work/Almost Ready/Interview Ready/Top Candidate",
  "nextSteps": ["Step 1", "Step 2", "Step 3"]
}`;

        const response = await groq.chat.completions.create({
            model: "llama-3.1-8b-instant",
            messages: [
                { role: "system", content: "You are a JSON-only response bot. Never use markdown formatting. Only output valid JSON." },
                { role: "user", content: prompt },
            ],
            temperature: 0.6,
            max_tokens: 3000,
        });

        const text = response.choices[0].message.content;

        let parsed;
        try {
            parsed = JSON.parse(text);
        } catch {
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                parsed = JSON.parse(jsonMatch[0]);
            } else {
                throw new Error("Could not parse AI response as JSON");
            }
        }

        res.json(parsed);
    } catch (err) {
        console.error("Evaluation Error:", err);
        res.status(500).json({ error: "Failed to evaluate interview" });
    }
});

// ===== NEW: Study Planner — Analyze Syllabus & Generate Topics =====
app.post("/study/analyze", async (req, res) => {
    try {
        const { subjects, syllabusText, examScheduleText } = req.body;

        const prompt = `You are an expert academic advisor. A student has these subjects and needs help preparing for exams.

Subjects: ${JSON.stringify(subjects)}
${syllabusText ? `\nSyllabus Content (from PDF):\n${syllabusText.substring(0, 4000)}` : ""}
${examScheduleText ? `\nExam Schedule (from PDF):\n${examScheduleText.substring(0, 2000)}` : ""}

For each subject, analyze the syllabus and generate:
1. The most important topics to cover (prioritized by exam relevance)
2. Estimated hours needed per topic
3. Difficulty rating

Respond ONLY in this exact JSON format (no markdown):
{
  "subjects": [
    {
      "name": "Subject Name",
      "examDate": "YYYY-MM-DD or null if unknown",
      "importantTopics": [
        { "topic": "Topic Name", "priority": "Critical/High/Medium/Low", "estimatedHours": 2, "difficulty": "Easy/Medium/Hard" }
      ],
      "totalEstimatedHours": 20,
      "keyFormulas": ["formula or concept 1", "formula 2"],
      "quickTips": ["tip 1", "tip 2"]
    }
  ]
}`;

        const response = await groq.chat.completions.create({
            model: "llama-3.1-8b-instant",
            messages: [
                { role: "system", content: "You are a JSON-only response bot. Never use markdown. Only output valid JSON." },
                { role: "user", content: prompt }
            ],
            temperature: 0.7,
            max_tokens: 3000,
        });

        const text = response.choices[0].message.content;
        let parsed;
        try { parsed = JSON.parse(text); } catch {
            const m = text.match(/\{[\s\S]*\}/);
            if (m) parsed = JSON.parse(m[0]); else throw new Error("Parse error");
        }
        res.json(parsed);
    } catch (err) {
        console.error("Study Analyze Error:", err);
        res.status(500).json({ error: "Failed to analyze syllabus" });
    }
});

// ===== NEW: Study Planner — Generate Smart Schedule =====
app.post("/study/schedule", async (req, res) => {
    try {
        const { subjects, daysUntilExam, hoursPerDay, includeRevision } = req.body;

        const prompt = `You are an expert study planner. Create a detailed daily study schedule for a student.

Subjects & Topics: ${JSON.stringify(subjects)}
Days until first exam: ${daysUntilExam}
Available study hours per day: ${hoursPerDay || 8}
Include revision blocks: ${includeRevision !== false ? "Yes" : "No"}

Create a smart schedule that:
- Prioritizes critical topics first
- Spaces out difficult subjects
- Includes breaks every 2 hours
- Adds revision blocks in the last 20% of available days
- Covers model paper practice if mentioned

Generate EXACTLY 7 days of schedule (1 week plan to be repeated/adjusted).

Respond ONLY in this exact JSON format (no markdown):
{
  "weekPlan": [
    {
      "day": "Day 1",
      "dayType": "Study/Revision/Mixed",
      "blocks": [
        { "time": "6:00 AM", "endTime": "7:30 AM", "subject": "Mathematics", "topic": "Calculus - Derivatives", "type": "study/revision/practice/break", "color": "#a855f7" }
      ]
    }
  ],
  "totalStudyHours": 56,
  "revisionDays": 2,
  "studyTips": ["tip 1", "tip 2", "tip 3"]
}`;

        const response = await groq.chat.completions.create({
            model: "llama-3.1-8b-instant",
            messages: [
                { role: "system", content: "You are a JSON-only response bot. Never use markdown. Only output valid JSON." },
                { role: "user", content: prompt }
            ],
            temperature: 0.7,
            max_tokens: 4000,
        });

        const text = response.choices[0].message.content;
        let parsed;
        try { parsed = JSON.parse(text); } catch {
            const m = text.match(/\{[\s\S]*\}/);
            if (m) parsed = JSON.parse(m[0]); else throw new Error("Parse error");
        }
        res.json(parsed);
    } catch (err) {
        console.error("Study Schedule Error:", err);
        res.status(500).json({ error: "Failed to generate schedule" });
    }
});

// ===== NEW: Study Planner — Answer Model Paper =====
app.post("/study/answer-paper", async (req, res) => {
    try {
        const { paperText, subject } = req.body;

        const prompt = `You are an expert professor in ${subject || "academics"}. A student uploaded a model/previous year exam paper. Answer ALL questions thoroughly with proper explanations.

Paper Content:
${paperText.substring(0, 6000)}

For each question you can identify:
1. Write the question
2. Provide a detailed answer with steps
3. Mark difficulty level
4. Add exam tips for that question type

Respond ONLY in this exact JSON format (no markdown):
{
  "paperTitle": "Identified paper title or subject",
  "totalQuestions": 10,
  "answers": [
    {
      "questionNumber": 1,
      "question": "The question text",
      "answer": "Detailed answer with steps",
      "difficulty": "Easy/Medium/Hard",
      "marks": "if identifiable, else null",
      "examTip": "A tip for answering this type of question in exams"
    }
  ],
  "overallTips": ["General tip 1", "General tip 2"]
}`;

        const response = await groq.chat.completions.create({
            model: "llama-3.1-8b-instant",
            messages: [
                { role: "system", content: "You are a JSON-only response bot. Never use markdown. Only output valid JSON." },
                { role: "user", content: prompt }
            ],
            temperature: 0.5,
            max_tokens: 4000,
        });

        const text = response.choices[0].message.content;
        let parsed;
        try { parsed = JSON.parse(text); } catch {
            const m = text.match(/\{[\s\S]*\}/);
            if (m) parsed = JSON.parse(m[0]); else throw new Error("Parse error");
        }
        res.json(parsed);
    } catch (err) {
        console.error("Answer Paper Error:", err);
        res.status(500).json({ error: "Failed to answer paper" });
    }
});

app.listen(5000, () => {
    console.log("✅ Backend running on http://localhost:5000");
    console.log("📋 Endpoints:");
    console.log("   POST /explain                — Explain a topic");
    console.log("   POST /interview/requirements  — Get job requirements");
    console.log("   POST /interview/start         — Generate interview questions");
    console.log("   POST /interview/evaluate      — Evaluate answers & report");
    console.log("   POST /jarvis/chat            — Jarvis assistant chat");
    console.log("   POST /study/analyze           — Analyze syllabus & topics");
    console.log("   POST /study/schedule          — Generate smart schedule");
    console.log("   POST /study/answer-paper      — Answer model papers");
});