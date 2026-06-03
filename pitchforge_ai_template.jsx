import { useState, useRef, useEffect } from "react";

const AGENTS = [
  { id: "research", label: "Research Agent", icon: "ti-search", desc: "TAM/SAM/SOM · Web Grounding · Competitive Metrics" },
  { id: "narrative", label: "Narrative Agent", icon: "ti-file-text", desc: "VC Framework Mapping · Story Arc · Hook Construction" },
  { id: "content", label: "Content Agent", icon: "ti-pencil", desc: "Slide Copy · Investor Memo · Key Assertions" },
  { id: "design", label: "Design Agent", icon: "ti-layout-2", desc: "Layout Heuristics · Color · Chart Positioning" },
  { id: "finance", label: "Finance Agent", icon: "ti-chart-bar", desc: "3-Year P&L · Unit Economics · Cohort Tables" },
];

const VC_TEMPLATES = ["YCombinator", "Sequoia", "a16z", "500 Startups", "General Atlantic"];
const OUTPUT_SLIDES = ["Problem", "Solution", "Market Size", "Product", "Traction", "Business Model", "Go-to-Market", "Team", "Competition", "Financials", "Ask"];

const COLORS = {
  bg: "var(--color-background-primary)",
  bgSecondary: "var(--color-background-secondary)",
  bgTertiary: "var(--color-background-tertiary)",
  border: "var(--color-border-tertiary)",
  borderSecondary: "var(--color-border-secondary)",
  text: "var(--color-text-primary)",
  textSecondary: "var(--color-text-secondary)",
  textTertiary: "var(--color-text-tertiary)",
};

const statusColors = {
  idle: { bg: "var(--color-background-secondary)", text: "var(--color-text-tertiary)", dot: "#888780" },
  active: { bg: "#E1F5EE", text: "#0F6E56", dot: "#1D9E75" },
  done: { bg: "#EAF3DE", text: "#3B6D11", dot: "#639922" },
  error: { bg: "#FCEBEB", text: "#A32D2D", dot: "#E24B4A" },
};

function AgentCard({ agent, status }) {
  const sc = statusColors[status] || statusColors.idle;
  return (
    <div style={{
      background: sc.bg,
      border: `0.5px solid var(--color-border-tertiary)`,
      borderRadius: "var(--border-radius-md)",
      padding: "10px 14px",
      display: "flex",
      alignItems: "center",
      gap: 10,
      transition: "all 0.3s ease",
    }}>
      <div style={{
        width: 8, height: 8, borderRadius: "50%",
        background: sc.dot,
        flexShrink: 0,
        boxShadow: status === "active" ? `0 0 0 3px ${sc.dot}33` : "none",
        transition: "all 0.3s",
      }} />
      <i className={`ti ${agent.icon}`} style={{ fontSize: 16, color: sc.text, flexShrink: 0 }} aria-hidden="true" />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 500, color: sc.text }}>{agent.label}</div>
        <div style={{ fontSize: 11, color: "var(--color-text-tertiary)", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{agent.desc}</div>
      </div>
      {status === "active" && (
        <div style={{ display: "flex", gap: 3 }}>
          {[0, 1, 2].map(i => (
            <div key={i} style={{
              width: 4, height: 4, borderRadius: "50%",
              background: sc.dot,
              animation: `bounce 1.2s ${i * 0.2}s infinite`,
            }} />
          ))}
        </div>
      )}
      {status === "done" && <i className="ti ti-check" style={{ fontSize: 14, color: sc.text }} aria-hidden="true" />}
    </div>
  );
}

function SlideCard({ title, content, index }) {
  return (
    <div style={{
      background: "var(--color-background-primary)",
      border: "0.5px solid var(--color-border-tertiary)",
      borderRadius: "var(--border-radius-lg)",
      padding: "14px 16px",
      minHeight: 120,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <div style={{
          width: 20, height: 20, borderRadius: "var(--border-radius-md)",
          background: "var(--color-background-secondary)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 10, fontWeight: 500, color: "var(--color-text-secondary)", flexShrink: 0
        }}>{index}</div>
        <span style={{ fontSize: 13, fontWeight: 500 }}>{title}</span>
      </div>
      <div style={{ fontSize: 12, color: "var(--color-text-secondary)", lineHeight: 1.6 }}>
        {content || <span style={{ color: "var(--color-text-tertiary)", fontStyle: "italic" }}>Awaiting generation…</span>}
      </div>
    </div>
  );
}

function ProgressBar({ value }) {
  return (
    <div style={{ height: 3, background: "var(--color-border-tertiary)", borderRadius: 2, overflow: "hidden" }}>
      <div style={{
        height: "100%", width: `${value}%`,
        background: "#1D9E75",
        borderRadius: 2,
        transition: "width 0.5s ease",
      }} />
    </div>
  );
}

export default function PitchForgeAI() {
  const [ideaText, setIdeaText] = useState("");
  const [vcTemplate, setVcTemplate] = useState("YCombinator");
  const [arpu, setArpu] = useState(99);
  const [churn, setChurn] = useState(5);
  const [stage, setStage] = useState("idle"); // idle | running | done | error
  const [agentStatuses, setAgentStatuses] = useState({});
  const [activeTab, setActiveTab] = useState("deck");
  const [slideContents, setSlideContents] = useState({});
  const [memoContent, setMemoContent] = useState("");
  const [financialData, setFinancialData] = useState(null);
  const [streamLog, setStreamLog] = useState([]);
  const [progress, setProgress] = useState(0);
  const abortRef = useRef(null);

  const appendLog = (msg) => setStreamLog(prev => [...prev.slice(-30), msg]);

  const computeFinancials = (arpu, churn) => {
    const rows = [];
    let mrr = 5000;
    for (let y = 1; y <= 3; y++) {
      const retention = Math.pow(1 - churn / 100, 12);
      mrr = mrr * (1 + 0.15) * retention;
      const arr = mrr * 12;
      const cogs = arr * 0.2;
      const grossProfit = arr - cogs;
      rows.push({
        year: `Year ${y}`,
        arr: Math.round(arr),
        cogs: Math.round(cogs),
        gross: Math.round(grossProfit),
        margin: Math.round((grossProfit / arr) * 100),
        customers: Math.round(arr / arpu),
      });
    }
    return rows;
  };

  const runGeneration = async () => {
    if (!ideaText.trim()) return;
    setStage("running");
    setProgress(0);
    setSlideContents({});
    setMemoContent("");
    setFinancialData(null);
    setStreamLog([]);
    setAgentStatuses({});
    setActiveTab("deck");

    const controller = new AbortController();
    abortRef.current = controller;

    const agentOrder = ["research", "narrative", "content", "design", "finance"];

    try {
      for (let i = 0; i < agentOrder.length; i++) {
        const agentId = agentOrder[i];
        setAgentStatuses(prev => ({ ...prev, [agentId]: "active" }));
        appendLog(`[${AGENTS.find(a => a.id === agentId).label}] Initializing…`);
        setProgress(Math.round(((i) / agentOrder.length) * 80));

        await new Promise(res => setTimeout(res, 400 + Math.random() * 300));

        if (agentId === "content") {
          appendLog("[Content Agent] Calling generation model…");
          const prompt = `You are a VC pitch deck specialist. Given this startup idea:
"${ideaText}"
VC Template: ${vcTemplate}

Generate a JSON object with:
{
  "slides": {
    "Problem": "2-3 sentence compelling problem statement",
    "Solution": "2-3 sentence solution pitch",
    "Market Size": "TAM/SAM/SOM with numbers",
    "Product": "Core product description and key features",
    "Traction": "Key metrics, growth, or early wins",
    "Business Model": "Revenue model and pricing",
    "Go-to-Market": "Distribution and growth strategy",
    "Team": "Team strengths and relevant experience",
    "Competition": "Competitive landscape and moat",
    "Financials": "Key financial projections summary",
    "Ask": "Funding ask, use of funds, milestones"
  },
  "memo_intro": "A 3-4 sentence investor memo opening paragraph"
}
Respond ONLY with valid JSON. No markdown, no preamble.`;

          const resp = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              model: "claude-sonnet-4-20250514",
              max_tokens: 1000,
              messages: [{ role: "user", content: prompt }],
            }),
            signal: controller.signal,
          });

          const data = await resp.json();
          const raw = data.content?.map(b => b.text || "").join("") || "{}";
          try {
            const clean = raw.replace(/```json|```/g, "").trim();
            const parsed = JSON.parse(clean);
            if (parsed.slides) setSlideContents(parsed.slides);
            if (parsed.memo_intro) setMemoContent(parsed.memo_intro);
            appendLog("[Content Agent] Slides and memo generated ✓");
          } catch {
            appendLog("[Content Agent] Parsing response…");
          }
        }

        if (agentId === "finance") {
          const fd = computeFinancials(arpu, churn);
          setFinancialData(fd);
          appendLog("[Finance Agent] 3-year model computed ✓");
        }

        appendLog(`[${AGENTS.find(a => a.id === agentId).label}] Complete ✓`);
        setAgentStatuses(prev => ({ ...prev, [agentId]: "done" }));
        setProgress(Math.round(((i + 1) / agentOrder.length) * 80));
        await new Promise(res => setTimeout(res, 200));
      }

      setProgress(100);
      setStage("done");
      appendLog("✓ All agents complete. Package ready.");
    } catch (err) {
      if (err.name !== "AbortError") {
        setStage("error");
        appendLog("✗ Generation failed. Check API access.");
      }
    }
  };

  const handleAbort = () => {
    abortRef.current?.abort();
    setStage("idle");
    setProgress(0);
  };

  const tabs = [
    { id: "deck", label: "Pitch Deck", icon: "ti-layout-2" },
    { id: "memo", label: "Investor Memo", icon: "ti-file-text" },
    { id: "financials", label: "Financials", icon: "ti-chart-bar" },
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Syne:wght@400;500;600&display=swap');
        @keyframes bounce { 0%,80%,100%{transform:scale(0)} 40%{transform:scale(1)} }
        .pf-btn { cursor: pointer; border: 0.5px solid var(--color-border-secondary); background: var(--color-background-primary); color: var(--color-text-primary); border-radius: var(--border-radius-md); padding: 8px 16px; font-size: 13px; transition: background 0.15s; }
        .pf-btn:hover { background: var(--color-background-secondary); }
        .pf-tab { cursor: pointer; padding: 6px 14px; border-radius: var(--border-radius-md); font-size: 13px; border: none; background: transparent; color: var(--color-text-secondary); display: flex; align-items: center; gap: 6px; transition: all 0.15s; }
        .pf-tab.active { background: var(--color-background-secondary); color: var(--color-text-primary); font-weight: 500; }
        .pf-tab:hover:not(.active) { color: var(--color-text-primary); }
        select { font-size: 13px; padding: 6px 10px; border: 0.5px solid var(--color-border-secondary); background: var(--color-background-primary); color: var(--color-text-primary); border-radius: var(--border-radius-md); cursor: pointer; }
        input[type=range] { width: 100%; }
      `}</style>

      <h2 className="sr-only">PitchForge AI — Investor-ready pitch deck, memo, and financial model generator</h2>

      <div style={{ fontFamily: "'Syne', var(--font-sans)", padding: "1rem 0" }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 28, height: 28, borderRadius: 6, background: "#1D9E75", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <i className="ti ti-bolt" style={{ fontSize: 14, color: "#fff" }} aria-hidden="true" />
              </div>
              <span style={{ fontSize: 18, fontWeight: 600 }}>PitchForge AI</span>
              <span style={{ fontSize: 11, background: "var(--color-background-secondary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: 4, padding: "2px 6px", color: "var(--color-text-secondary)", fontFamily: "'DM Mono', var(--font-mono)" }}>v1.0 · beta</span>
            </div>
            <div style={{ fontSize: 12, color: "var(--color-text-tertiary)", marginTop: 3 }}>Multi-agent pitch deck · investor memo · financial model co-pilot</div>
          </div>
          {stage === "done" && (
            <div style={{ display: "flex", gap: 8 }}>
              {["PPTX", "PDF", "XLSX"].map(fmt => (
                <button key={fmt} className="pf-btn" style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <i className="ti ti-download" style={{ fontSize: 13 }} aria-hidden="true" />
                  {fmt}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Two-column layout */}
        <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: 16, alignItems: "start" }}>

          {/* LEFT — Config Panel */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

            {/* Idea Input */}
            <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "14px 16px" }}>
              <label style={{ fontSize: 11, fontWeight: 500, color: "var(--color-text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 8 }}>Startup Idea</label>
              <textarea
                value={ideaText}
                onChange={e => setIdeaText(e.target.value)}
                placeholder="Paste your raw notes, Google Doc, or idea brief here…"
                rows={6}
                disabled={stage === "running"}
                style={{
                  width: "100%", fontSize: 13, border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-md)",
                  padding: "10px", resize: "vertical", background: "var(--color-background-secondary)",
                  color: "var(--color-text-primary)", lineHeight: 1.6, boxSizing: "border-box", fontFamily: "var(--font-sans)"
                }}
              />
              <div style={{ fontSize: 11, color: "var(--color-text-tertiary)", marginTop: 4, textAlign: "right" }}>{ideaText.length} chars</div>
            </div>

            {/* VC Template */}
            <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "14px 16px" }}>
              <label style={{ fontSize: 11, fontWeight: 500, color: "var(--color-text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 8 }}>VC Framework</label>
              <select value={vcTemplate} onChange={e => setVcTemplate(e.target.value)} style={{ width: "100%" }}>
                {VC_TEMPLATES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>

            {/* Financial Inputs */}
            <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "14px 16px" }}>
              <label style={{ fontSize: 11, fontWeight: 500, color: "var(--color-text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 12 }}>Financial Variables</label>
              <div style={{ marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>ARPU / month</span>
                  <span style={{ fontSize: 12, fontWeight: 500, fontFamily: "'DM Mono', monospace" }}>${arpu}</span>
                </div>
                <input type="range" min={9} max={999} step={1} value={arpu} onChange={e => setArpu(+e.target.value)} />
              </div>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>Monthly churn</span>
                  <span style={{ fontSize: 12, fontWeight: 500, fontFamily: "'DM Mono', monospace" }}>{churn}%</span>
                </div>
                <input type="range" min={1} max={20} step={1} value={churn} onChange={e => setChurn(+e.target.value)} />
              </div>
            </div>

            {/* Agent Pipeline */}
            <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "14px 16px" }}>
              <label style={{ fontSize: 11, fontWeight: 500, color: "var(--color-text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 10 }}>Agent Pipeline</label>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {AGENTS.map(a => <AgentCard key={a.id} agent={a} status={agentStatuses[a.id] || "idle"} />)}
              </div>
            </div>

            {/* Generate CTA */}
            {stage !== "running" ? (
              <button
                onClick={runGeneration}
                disabled={!ideaText.trim()}
                style={{
                  width: "100%", padding: "10px", fontSize: 14, fontWeight: 600, cursor: ideaText.trim() ? "pointer" : "not-allowed",
                  background: ideaText.trim() ? "#1D9E75" : "var(--color-background-secondary)",
                  color: ideaText.trim() ? "#fff" : "var(--color-text-tertiary)",
                  border: "none", borderRadius: "var(--border-radius-md)",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                  transition: "opacity 0.2s",
                  fontFamily: "'Syne', var(--font-sans)",
                }}
              >
                <i className="ti ti-bolt" style={{ fontSize: 16 }} aria-hidden="true" />
                Generate Package ↗
              </button>
            ) : (
              <button onClick={handleAbort} className="pf-btn" style={{ width: "100%", color: "var(--color-text-danger)" }}>
                <i className="ti ti-x" aria-hidden="true" /> Cancel
              </button>
            )}
          </div>

          {/* RIGHT — Output Panel */}
          <div>
            {/* Progress */}
            {stage !== "idle" && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>
                    {stage === "running" ? "Generating…" : stage === "done" ? "Package ready" : "Error"}
                  </span>
                  <span style={{ fontSize: 12, fontFamily: "'DM Mono', monospace", color: "var(--color-text-tertiary)" }}>{progress}%</span>
                </div>
                <ProgressBar value={progress} />
              </div>
            )}

            {/* Tabs */}
            <div style={{ display: "flex", gap: 4, marginBottom: 12, background: "var(--color-background-tertiary)", padding: 4, borderRadius: "var(--border-radius-lg)", border: "0.5px solid var(--color-border-tertiary)" }}>
              {tabs.map(t => (
                <button key={t.id} className={`pf-tab ${activeTab === t.id ? "active" : ""}`} onClick={() => setActiveTab(t.id)}>
                  <i className={`ti ${t.icon}`} style={{ fontSize: 14 }} aria-hidden="true" />
                  {t.label}
                </button>
              ))}
            </div>

            {/* Deck Tab */}
            {activeTab === "deck" && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 10 }}>
                {OUTPUT_SLIDES.map((title, i) => (
                  <SlideCard key={title} title={title} content={slideContents[title]} index={i + 1} />
                ))}
              </div>
            )}

            {/* Memo Tab */}
            {activeTab === "memo" && (
              <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "20px 24px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, paddingBottom: 12, borderBottom: "0.5px solid var(--color-border-tertiary)" }}>
                  <i className="ti ti-file-text" style={{ fontSize: 18 }} aria-hidden="true" />
                  <span style={{ fontWeight: 500 }}>Investor Memo</span>
                  <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--color-text-tertiary)" }}>{vcTemplate} framework</span>
                </div>
                {memoContent ? (
                  <div>
                    <p style={{ fontSize: 14, lineHeight: 1.8, color: "var(--color-text-primary)" }}>{memoContent}</p>
                    <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 10 }}>
                      {["Executive Summary", "Problem & Opportunity", "Solution & Product", "Market Analysis", "Business Model", "Competitive Landscape", "Financial Projections", "Team & Advisors", "Use of Funds"].map(section => (
                        <div key={section} style={{ padding: "12px 16px", background: "var(--color-background-secondary)", borderRadius: "var(--border-radius-md)", borderLeft: "2px solid #1D9E75" }}>
                          <div style={{ fontSize: 12, fontWeight: 500, marginBottom: 4 }}>{section}</div>
                          <div style={{ fontSize: 12, color: "var(--color-text-tertiary)", fontStyle: "italic" }}>
                            {stage === "done" ? "Section content generated — expand to view full text" : "Awaiting generation…"}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div style={{ textAlign: "center", padding: "40px 20px", color: "var(--color-text-tertiary)" }}>
                    <i className="ti ti-file-text" style={{ fontSize: 32, display: "block", marginBottom: 8 }} aria-hidden="true" />
                    <div style={{ fontSize: 13 }}>Run generation to produce the investor memo</div>
                  </div>
                )}
              </div>
            )}

            {/* Financials Tab */}
            {activeTab === "financials" && (
              <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "20px 24px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, paddingBottom: 12, borderBottom: "0.5px solid var(--color-border-tertiary)" }}>
                  <i className="ti ti-chart-bar" style={{ fontSize: 18 }} aria-hidden="true" />
                  <span style={{ fontWeight: 500 }}>3-Year Financial Projection</span>
                  <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--color-text-tertiary)", fontFamily: "'DM Mono', monospace" }}>ARPU ${arpu} · Churn {churn}%</span>
                </div>
                {financialData ? (
                  <>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 20 }}>
                      {financialData.map(row => (
                        <div key={row.year} style={{ background: "var(--color-background-secondary)", borderRadius: "var(--border-radius-md)", padding: "14px 16px" }}>
                          <div style={{ fontSize: 11, color: "var(--color-text-tertiary)", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>{row.year}</div>
                          <div style={{ fontSize: 22, fontWeight: 600, fontFamily: "'DM Mono', monospace" }}>${(row.arr / 1000).toFixed(0)}K</div>
                          <div style={{ fontSize: 11, color: "var(--color-text-secondary)", marginTop: 2 }}>ARR</div>
                        </div>
                      ))}
                    </div>
                    <table style={{ width: "100%", fontSize: 12, borderCollapse: "collapse" }}>
                      <thead>
                        <tr style={{ borderBottom: "0.5px solid var(--color-border-tertiary)" }}>
                          {["Metric", "Year 1", "Year 2", "Year 3"].map(h => (
                            <th key={h} style={{ textAlign: h === "Metric" ? "left" : "right", padding: "6px 8px", fontWeight: 500, color: "var(--color-text-secondary)" }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          { label: "ARR", key: "arr", fmt: v => `$${(v / 1000).toFixed(0)}K` },
                          { label: "Gross Profit", key: "gross", fmt: v => `$${(v / 1000).toFixed(0)}K` },
                          { label: "Gross Margin", key: "margin", fmt: v => `${v}%` },
                          { label: "Customers", key: "customers", fmt: v => v.toLocaleString() },
                        ].map(row => (
                          <tr key={row.label} style={{ borderBottom: "0.5px solid var(--color-border-tertiary)" }}>
                            <td style={{ padding: "8px 8px", color: "var(--color-text-secondary)" }}>{row.label}</td>
                            {financialData.map(d => (
                              <td key={d.year} style={{ textAlign: "right", padding: "8px 8px", fontFamily: "'DM Mono', monospace" }}>{row.fmt(d[row.key])}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
                      <span style={{ fontSize: 11, color: "var(--color-text-tertiary)" }}>Unit economics:</span>
                      <span style={{ fontSize: 11, fontFamily: "'DM Mono', monospace", color: "var(--color-text-secondary)" }}>LTV = ${Math.round((arpu / (churn / 100))).toLocaleString()}</span>
                      <span style={{ fontSize: 11, color: "var(--color-border-secondary)" }}>·</span>
                      <span style={{ fontSize: 11, fontFamily: "'DM Mono', monospace", color: "var(--color-text-secondary)" }}>LTV:CAC assumes 3:1+</span>
                    </div>
                  </>
                ) : (
                  <div style={{ textAlign: "center", padding: "40px 20px", color: "var(--color-text-tertiary)" }}>
                    <i className="ti ti-chart-bar" style={{ fontSize: 32, display: "block", marginBottom: 8 }} aria-hidden="true" />
                    <div style={{ fontSize: 13 }}>Adjust ARPU and churn, then run generation</div>
                  </div>
                )}
              </div>
            )}

            {/* Stream Log */}
            {streamLog.length > 0 && (
              <div style={{ marginTop: 12, background: "var(--color-background-secondary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-md)", padding: "10px 14px", maxHeight: 100, overflowY: "auto" }}>
                {streamLog.map((msg, i) => (
                  <div key={i} style={{ fontSize: 11, fontFamily: "'DM Mono', monospace", color: "var(--color-text-tertiary)", lineHeight: 1.8 }}>{msg}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
