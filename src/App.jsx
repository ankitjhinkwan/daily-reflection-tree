import { useState, useEffect, useRef } from "react";

// ═══════════════════════════════════════════════════════════
// PART A — DETERMINISTIC DECISION TREE (No LLM in product)
// ═══════════════════════════════════════════════════════════
const TREE = {
  start: {
    id: "start",
    question: "How would you describe today overall?",
    type: "choice",
    options: [
      { label: "⚡ Productive & energised", next: "productive" },
      { label: "😐 Mixed — some good, some bad", next: "mixed" },
      { label: "🌧️ Tough & draining", next: "tough" },
      { label: "😶 Just another day — nothing notable", next: "neutral" },
    ],
  },
  productive: {
    id: "productive",
    question: "Great! What drove that energy today?",
    type: "choice",
    options: [
      { label: "I finished something important", next: "prod_finish" },
      { label: "I learned something new", next: "prod_learn" },
      { label: "I had meaningful interactions", next: "prod_social" },
      { label: "I felt physically strong / healthy", next: "prod_health" },
    ],
  },
  prod_finish: { id: "prod_finish", question: "What did you finish, and how does completing it make you feel?", type: "text", placeholder: "Describe what you completed and your feeling about it...", next: "gratitude" },
  prod_learn: { id: "prod_learn", question: "What did you learn? How will you apply it?", type: "text", placeholder: "Describe the insight and your plan to use it...", next: "gratitude" },
  prod_social: { id: "prod_social", question: "Who did you connect with, and what made it meaningful?", type: "text", placeholder: "Describe the interaction...", next: "gratitude" },
  prod_health: { id: "prod_health", question: "What healthy habit or action made today strong?", type: "text", placeholder: "Describe it...", next: "gratitude" },
  mixed: { id: "mixed", question: "Let's unpack it. What was the highlight of today?", type: "text", placeholder: "Describe the best part of your day...", next: "mixed_low" },
  mixed_low: {
    id: "mixed_low",
    question: "And what dragged today down?",
    type: "choice",
    options: [
      { label: "A task that felt stuck or incomplete", next: "mixed_stuck" },
      { label: "A difficult conversation or conflict", next: "mixed_conflict" },
      { label: "Low energy / distraction", next: "mixed_energy" },
      { label: "External circumstances out of my control", next: "mixed_external" },
    ],
  },
  mixed_stuck: { id: "mixed_stuck", question: "What's one small action you can take tomorrow to move it forward?", type: "text", placeholder: "Be specific — even a 10-minute action counts...", next: "gratitude" },
  mixed_conflict: { id: "mixed_conflict", question: "What's one thing you could do or say to improve that situation?", type: "text", placeholder: "Even a small gesture or message...", next: "gratitude" },
  mixed_energy: { id: "mixed_energy", question: "What's one habit or boundary you could set to protect your energy tomorrow?", type: "text", placeholder: "Think about sleep, phone use, schedule...", next: "gratitude" },
  mixed_external: { id: "mixed_external", question: "What part of the situation IS within your control, even slightly?", type: "text", placeholder: "Focus on what you can influence...", next: "gratitude" },
  tough: {
    id: "tough",
    question: "I'm sorry today was hard. What was the main weight you carried?",
    type: "choice",
    options: [
      { label: "Work stress / deadlines / pressure", next: "tough_work" },
      { label: "Personal or emotional difficulty", next: "tough_personal" },
      { label: "Physical tiredness or illness", next: "tough_physical" },
      { label: "Feeling lost or uncertain about direction", next: "tough_lost" },
    ],
  },
  tough_work: { id: "tough_work", question: "What's the ONE thing, if resolved, that would make work feel manageable?", type: "text", placeholder: "Be honest — even if it feels big...", next: "tough_bright" },
  tough_personal: {
    id: "tough_personal",
    question: "Is there someone you trust who you could talk to about this?",
    type: "choice",
    options: [
      { label: "Yes, I'll reach out to them", next: "tough_reach" },
      { label: "Not right now — I need to process alone", next: "tough_solo" },
    ],
  },
  tough_reach: { id: "tough_reach", question: "What would you want to say or share with them?", type: "text", placeholder: "Draft it here — it can be rough...", next: "tough_bright" },
  tough_solo: { id: "tough_solo", question: "What's one small act of self-care you can do tonight?", type: "text", placeholder: "Even 10 minutes of something that restores you...", next: "tough_bright" },
  tough_physical: { id: "tough_physical", question: "What does your body need most right now?", type: "text", placeholder: "Rest, food, movement, fresh air...", next: "tough_bright" },
  tough_lost: { id: "tough_lost", question: "If you could change one thing about your current direction, what would it be?", type: "text", placeholder: "Don't overthink it — first instinct...", next: "tough_bright" },
  tough_bright: { id: "tough_bright", question: "Even on a tough day — what's one thing, however small, you're grateful for?", type: "text", placeholder: "It can be tiny: a warm cup of tea, a kind word...", next: "leaf_tough" },
  leaf_tough: { id: "leaf_tough", type: "leaf", mood: "tough" },
  neutral: {
    id: "neutral",
    question: "Neutral days are still days. Did anything catch your attention today?",
    type: "choice",
    options: [
      { label: "A small moment I almost overlooked", next: "neutral_moment" },
      { label: "Something I've been meaning to do but haven't", next: "neutral_pending" },
      { label: "A thought or idea that's been lingering", next: "neutral_idea" },
      { label: "Honestly, nothing stands out", next: "neutral_nothing" },
    ],
  },
  neutral_moment: { id: "neutral_moment", question: "Describe that small moment. Why did it stand out?", type: "text", placeholder: "Sometimes the smallest things carry the most meaning...", next: "gratitude" },
  neutral_pending: { id: "neutral_pending", question: "What's the thing you've been putting off? What would it take to start?", type: "text", placeholder: "Be honest — what's really holding you back?", next: "gratitude" },
  neutral_idea: { id: "neutral_idea", question: "What's the thought? Let's give it space.", type: "text", placeholder: "Write it out — no filter needed...", next: "gratitude" },
  neutral_nothing: { id: "neutral_nothing", question: "That's okay. What would make tomorrow feel meaningful or different?", type: "text", placeholder: "Even one small intention...", next: "gratitude" },
  gratitude: { id: "gratitude", question: "What's one thing — big or small — you're grateful for today?", type: "text", placeholder: "Gratitude rewires the brain. Take a moment...", next: "tomorrow" },
  tomorrow: { id: "tomorrow", question: "What's your ONE intention for tomorrow?", type: "text", placeholder: "Keep it simple and achievable...", next: "leaf_standard" },
  leaf_standard: { id: "leaf_standard", type: "leaf", mood: "standard" },
};

function buildSummary(answers, mood) {
  const lines = [];
  const date = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  lines.push(`📅 Reflection — ${date}\n`);
  if (mood === "tough") lines.push("🌧️ Today was hard. And you still showed up.\n");
  else {
    const f = answers[0]?.answer || "";
    if (f.includes("Productive")) lines.push("⚡ Today had real momentum.\n");
    else if (f.includes("Mixed")) lines.push("🌤️ Today had both light and shadow.\n");
    else lines.push("☁️ A quiet day — and those matter too.\n");
  }
  answers.forEach(({ question, answer }, i) => {
    if (i === 0 || !answer || answer.length < 3) return;
    lines.push(`▸ ${question}\n  "${answer}"\n`);
  });
  const txt = answers.map(a => a.answer || "").join(" ").toLowerCase();
  lines.push("─────────────────────────");
  if (txt.includes("sleep") || txt.includes("tired") || txt.includes("rest"))
    lines.push("💡 Your body is asking for rest. Prioritise sleep tonight.");
  else if (txt.includes("stuck") || txt.includes("deadline") || txt.includes("incomplete"))
    lines.push("💡 Break the stuck task into a 15-minute first step. Small starts build momentum.");
  else if (txt.includes("learn") || txt.includes("insight"))
    lines.push("💡 You learned something today. Write it down within 24h to lock it in memory.");
  else if (txt.includes("conflict") || txt.includes("conversation"))
    lines.push("💡 Hard conversations are growth in disguise. Give it time.");
  else
    lines.push("💡 Consistency beats intensity. One good action today compounds into something bigger.");
  return lines.join("\n");
}

// ═══════════════════════════════════════════════════════════
// PART B — AI AGENT (Claude API, fires AFTER Part A finishes)
// Anti-hallucination guardrails baked into system prompt
// ═══════════════════════════════════════════════════════════
async function callAIAgent(answers) {
  const ctx = answers.map(a => `Q: ${a.question}\nA: ${a.answer}`).join("\n\n");
  const system = `You are a compassionate daily reflection coach. You analyse ONLY the user's reflection answers given to you. You do NOT invent details, ask questions, or give generic advice unrelated to what the user shared.

STRICT ANTI-HALLUCINATION GUARDRAILS:
1. Reference ONLY details explicitly stated in the user's answers. Never assume or invent.
2. If the user did not mention something, do not bring it up.
3. Keep response under 200 words total.
4. Structure: exactly 3 short paragraphs with these headings — "Pattern I notice:", "What this tells me:", "One question to sit with tonight:"
5. Tone: warm, direct, specific to THIS user's actual words. Not generic. Not motivational-poster style.
6. No bullet points. Short paragraphs only.
7. If the user's answers are very brief, acknowledge that and work only with what was shared.`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system,
      messages: [{ role: "user", content: `My reflection answers from today:\n\n${ctx}\n\nPlease give your agent analysis based STRICTLY on what I shared above.` }],
    }),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return data.content?.[0]?.text || "No insight returned.";
}

// ═══════════════════════════════════════════════════════════
// DESIGN
// ═══════════════════════════════════════════════════════════
const C = {
  bg: "#0c0e13", surface: "#12151d", hi: "#181c27",
  border: "#222736", borderHi: "#2e3649",
  accent: "#6c8bef", accentSoft: "#2e3f80",
  gold: "#e8c86d", red: "#ef6c6c", green: "#6cefb0", purple: "#b06cef",
  text: "#e4e8f2", muted: "#7a86a0", dim: "#3e4a60",
};

function LoadingDots() {
  const [a, setA] = useState(0);
  useEffect(() => { const t = setInterval(() => setA(x => (x + 1) % 3), 380); return () => clearInterval(t); }, []);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "18px 0" }}>
      {[0,1,2].map(i => (
        <div key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: a === i ? C.purple : C.border, transition: "background 0.3s" }} />
      ))}
      <span style={{ fontSize: 12, color: C.muted, fontFamily: "monospace" }}>AI agent is analysing your reflection…</span>
    </div>
  );
}

export default function App() {
  const [nodeId, setNodeId] = useState("start");
  const [answers, setAnswers] = useState([]);
  const [txt, setTxt] = useState("");
  const [selOpt, setSelOpt] = useState(null);
  const [done, setDone] = useState(false);
  const [summary, setSummary] = useState("");
  const [mood, setMood] = useState("standard");
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);
  const [fade, setFade] = useState(true);
  const [aiInsight, setAiInsight] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(null);
  const node = TREE[nodeId];

  useEffect(() => {
    setFade(false);
    const t = setTimeout(() => setFade(true), 55);
    return () => clearTimeout(t);
  }, [nodeId]);

  function advance(nextId, answer) {
    const na = [...answers, { question: node.question, answer }];
    setAnswers(na); setStep(s => s + 1); setTxt(""); setSelOpt(null);
    const next = TREE[nextId];
    if (next.type === "leaf") {
      const m = next.mood || "standard";
      setMood(m); setSummary(buildSummary(na, m)); setDone(true);
      runAI(na);
    } else setNodeId(nextId);
  }

  async function runAI(snap) {
    setAiLoading(true); setAiError(null);
    try { setAiInsight(await callAIAgent(snap)); }
    catch (e) { setAiError(e.message || "Error calling AI agent."); }
    finally { setAiLoading(false); }
  }

  function handleChoice(opt) {
    setSelOpt(opt.label);
    setTimeout(() => advance(opt.next, opt.label), 280);
  }

  function handleText() {
    if (!txt.trim()) return;
    advance(node.next, txt.trim());
  }

  function restart() {
    setNodeId("start"); setAnswers([]); setTxt(""); setSelOpt(null);
    setDone(false); setSummary(""); setStep(0); setCopied(false);
    setAiInsight(null); setAiLoading(false); setAiError(null);
  }

  function copyAll() {
    const full = summary + (aiInsight ? `\n\n────────────────────\n🤖 AI AGENT INSIGHT\n────────────────────\n${aiInsight}` : "");
    navigator.clipboard.writeText(full).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  }

  const pct = Math.min(95, (step / 5) * 100);
  const tags = mood === "tough"
    ? [["HARD DAY", C.red], ["RESILIENCE", C.gold], ["PART A ✓", C.green], ["PART B ✓", C.purple]]
    : [["REFLECTION COMPLETE", C.green], ["PART A ✓", C.accent], ["PART B ✓", C.purple]];

  const F = "'Georgia','Times New Roman',serif";
  const M = "monospace";

  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", flexDirection: "column", alignItems: "center", fontFamily: F, color: C.text, padding: "0 16px 80px" }}>

      {/* HEADER */}
      <header style={{ width: "100%", maxWidth: 620, padding: "34px 0 18px", borderBottom: `1px solid ${C.border}`, marginBottom: 26 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 38, height: 38, background: `linear-gradient(135deg,${C.accent},${C.gold})`, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>🌿</div>
          <div>
            <h1 style={{ fontSize: 19, fontWeight: 600, margin: 0, letterSpacing: "-0.3px", fontFamily: F }}>Daily Reflection Tree</h1>
            <div style={{ fontSize: 9, fontFamily: M, color: C.dim, letterSpacing: "1px", marginTop: 3 }}>DEEPTHOUGHT · PART A: DETERMINISTIC · PART B: AI AGENT</div>
          </div>
        </div>
      </header>

      {done ? (
        /* ═══ RESULTS ═══ */
        <div style={{ width: "100%", maxWidth: 620 }}>
          {/* Tags */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20 }}>
            {tags.map(([l, c]) => <span key={l} style={{ padding: "3px 11px", border: `1px solid ${c}`, borderRadius: 20, fontSize: 10, color: c, fontFamily: M }}>{l}</span>)}
          </div>

          {/* PART A BOX */}
          <div style={{ fontSize: 9, fontFamily: M, letterSpacing: "1px", color: C.dim, marginBottom: 7 }}>PART A — DETERMINISTIC DECISION TREE</div>
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: "22px 24px", marginBottom: 14 }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: C.gold, marginBottom: 3, fontFamily: F }}>Your Reflection Summary</div>
            <div style={{ fontSize: 10, fontFamily: M, color: C.dim, marginBottom: 14 }}>Rule-based engine · No LLM · {new Date().toLocaleTimeString("en-IN")}</div>
            <pre style={{ whiteSpace: "pre-wrap", fontSize: 13, lineHeight: 1.9, color: C.text, background: C.hi, border: `1px solid ${C.border}`, borderRadius: 8, padding: "15px", fontFamily: M, margin: 0 }}>{summary}</pre>
          </div>

          {/* PART B BOX */}
          <div style={{ fontSize: 9, fontFamily: M, letterSpacing: "1px", color: C.dim, marginBottom: 7 }}>PART B — AI AGENT ANALYSIS (OPTIONAL BONUS)</div>
          <div style={{ background: C.surface, border: `1px solid ${C.borderHi}`, borderRadius: 14, padding: "22px 24px", marginBottom: 14, position: "relative", overflow: "hidden" }}>
            {/* top glow bar */}
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: `linear-gradient(90deg,${C.purple},${C.accent},${C.gold})` }} />
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 3 }}>
              <div style={{ fontSize: 15, fontWeight: 600, color: C.purple, fontFamily: F }}>AI Coach Insight</div>
              <span style={{ fontSize: 9, fontFamily: M, padding: "2px 8px", border: `1px solid ${C.purple}`, borderRadius: 10, color: C.purple, letterSpacing: "0.5px" }}>CLAUDE · OPTIONAL AGENT</span>
            </div>
            <div style={{ fontSize: 10, fontFamily: M, color: C.dim, marginBottom: 16 }}>Analyses only what you shared · Anti-hallucination guardrails active</div>
            {aiLoading && <LoadingDots />}
            {aiError && (
              <div>
                <div style={{ fontSize: 12, color: C.red, fontFamily: M, marginBottom: 8 }}>⚠ {aiError}</div>
                <button onClick={() => runAI(answers)} style={{ padding: "7px 16px", background: "transparent", border: `1px solid ${C.purple}`, borderRadius: 8, color: C.purple, fontSize: 11, cursor: "pointer", fontFamily: M }}>Retry</button>
              </div>
            )}
            {aiInsight && !aiLoading && (
              <div style={{ fontSize: 14, lineHeight: 1.85, color: C.text, fontFamily: F }}>
                {aiInsight.split("\n").map((line, i) => line.trim() && (
                  <p key={i} style={{ margin: "0 0 13px 0" }}>{line}</p>
                ))}
              </div>
            )}
          </div>

          {/* ACTIONS */}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 6 }}>
            <button onClick={copyAll} style={{ padding: "11px 24px", background: `linear-gradient(135deg,${C.accentSoft},${C.accent})`, border: "none", borderRadius: 9, color: "#fff", fontSize: 13, cursor: "pointer", fontFamily: F }}>
              {copied ? "✓ Copied!" : "Copy Full Report"}
            </button>
            <button onClick={restart} style={{ padding: "11px 24px", background: "transparent", border: `1px solid ${C.border}`, borderRadius: 9, color: C.muted, fontSize: 13, cursor: "pointer", fontFamily: F }}>
              New Reflection
            </button>
          </div>
        </div>
      ) : (
        /* ═══ ACTIVE TREE ═══ */
        <>
          {/* Progress */}
          <div style={{ width: "100%", maxWidth: 620, marginBottom: 16 }}>
            <div style={{ fontSize: 9, fontFamily: M, color: C.dim, letterSpacing: "0.8px", marginBottom: 5 }}>STEP {step + 1} · PART A · DETERMINISTIC TREE</div>
            <div style={{ height: 2, background: C.border, borderRadius: 4, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${pct}%`, background: `linear-gradient(90deg,${C.accentSoft},${C.accent})`, transition: "width 0.5s ease" }} />
            </div>
          </div>

          {/* Card */}
          <div style={{ width: "100%", maxWidth: 620, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: "24px", marginBottom: 12, opacity: fade ? 1 : 0, transform: fade ? "translateY(0)" : "translateY(8px)", transition: "opacity 0.3s ease, transform 0.3s ease" }}>
            <p style={{ fontSize: 17, lineHeight: 1.65, color: C.text, margin: "0 0 20px 0", fontFamily: F }}>{node.question}</p>

            {node.type === "choice" && node.options.map(opt => (
              <button key={opt.label} onClick={() => handleChoice(opt)} style={{ display: "block", width: "100%", textAlign: "left", padding: "12px 15px", marginBottom: 8, background: selOpt === opt.label ? C.accentSoft : C.hi, border: `1px solid ${selOpt === opt.label ? C.accent : C.border}`, borderRadius: 8, color: selOpt === opt.label ? "#fff" : C.text, fontSize: 14, cursor: "pointer", transition: "all 0.2s", fontFamily: F }}>
                {opt.label}
              </button>
            ))}

            {node.type === "text" && (
              <>
                <textarea
                  style={{ width: "100%", minHeight: 88, background: C.hi, border: `1px solid ${C.border}`, borderRadius: 8, padding: "12px 14px", color: C.text, fontSize: 14, fontFamily: F, resize: "vertical", outline: "none", lineHeight: 1.65, boxSizing: "border-box", marginBottom: 12 }}
                  value={txt}
                  onChange={e => setTxt(e.target.value)}
                  placeholder={node.placeholder}
                  onKeyDown={e => { if (e.key === "Enter" && e.metaKey) handleText(); }}
                  autoFocus
                />
                <button
                  onClick={handleText}
                  disabled={!txt.trim()}
                  style={{ padding: "10px 24px", background: `linear-gradient(135deg,${C.accentSoft},${C.accent})`, border: "none", borderRadius: 8, color: "#fff", fontSize: 14, cursor: txt.trim() ? "pointer" : "default", fontFamily: F, opacity: txt.trim() ? 1 : 0.35, transition: "opacity 0.2s" }}>
                  Continue →
                </button>
                <span style={{ fontSize: 10, color: C.dim, fontFamily: M, marginLeft: 10 }}>⌘+Enter</span>
              </>
            )}
          </div>

          {/* Trail */}
          {answers.length > 0 && (
            <div style={{ width: "100%", maxWidth: 620 }}>
              {answers.slice(-3).map((a, i) => (
                <div key={i} style={{ fontSize: 10, color: C.dim, fontFamily: M, borderLeft: `2px solid ${C.border}`, paddingLeft: 10, paddingTop: 2, paddingBottom: 2, marginBottom: 3 }}>
                  {a.answer.length > 70 ? a.answer.slice(0, 70) + "…" : a.answer}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
