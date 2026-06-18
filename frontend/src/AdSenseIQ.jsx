import { useState } from "react";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  Cell, CartesianGrid, Legend,
} from "recharts";

/* ── API base: set VITE_API_BASE on Vercel/your host; defaults to local dev ── */
const API_BASE = (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_BASE) || "http://localhost:8000";

/* ── Design Tokens ─────────────────────────────────────────── */
const T = {
  bg:      "#070910",
  surface: "#0c0e18",
  card:    "#111422",
  border:  "#1c2038",
  primary: "#6366f1",
  cyan:    "#22d3ee",
  green:   "#4ade80",
  amber:   "#fbbf24",
  red:     "#f87171",
  purple:  "#a78bfa",
  pink:    "#f472b6",
  text:    "#e2e8f0",
  muted:   "#64748b",
  dim:     "#1c2038",
};
const SEG_COLORS = [T.primary, T.cyan, T.purple, T.green, T.amber, T.pink];

/* General color-psychology reference info — NOT measured from the uploaded ad
   (there's no image analysis yet). Shown as a reference, not a per-ad result. */
const COLOR_PSY_REFERENCE = [
  { color: "Indigo / Blue",  hex: "#6366f1", effect: "Commonly associated with trust & security — frequent in FinTech and B2B." },
  { color: "Cyan / Teal",    hex: "#22d3ee", effect: "Reads as tech-forward / modern — often used by SaaS and Gen-Z-skewing brands." },
  { color: "Green",          hex: "#4ade80", effect: "Associated with growth, money, 'go' — common in savings/finance CTAs." },
  { color: "Amber / Orange", hex: "#fbbf24", effect: "Creates urgency/warmth — common for limited-time or discount messaging." },
];

/* ── Reusable Components ───────────────────────────────────── */
function Card({ children, style = {} }) {
  return (
    <div style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 12, padding: 20, ...style }}>
      {children}
    </div>
  );
}

function Badge({ label, color = T.primary }) {
  return (
    <span style={{ background: color + "22", color, border: `1px solid ${color}44`, borderRadius: 6, padding: "3px 10px", fontSize: 12, fontWeight: 600 }}>
      {label}
    </span>
  );
}

function Btn({ children, onClick, color = T.primary, disabled, small }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      background: disabled ? T.dim : color,
      color: "#fff", border: "none", borderRadius: 8,
      padding: small ? "6px 14px" : "10px 22px",
      fontSize: small ? 12 : 14, fontWeight: 700,
      cursor: disabled ? "not-allowed" : "pointer",
      opacity: disabled ? 0.6 : 1, transition: "opacity 0.2s",
    }}>{children}</button>
  );
}

function SecHeader({ title, sub }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <h2 style={{ color: T.text, fontSize: 17, fontWeight: 700, margin: 0 }}>{title}</h2>
      {sub && <p style={{ color: T.muted, fontSize: 12, margin: "4px 0 0" }}>{sub}</p>}
    </div>
  );
}

function Gauge({ score, max = 100, label, color = T.primary, size = 110 }) {
  const r = 40, circ = 2 * Math.PI * r;
  const dash = (Math.min(score / max, 1)) * circ;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <svg width={size} height={size} viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={r} fill="none" stroke={T.border} strokeWidth="8" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={`${dash} ${circ}`} strokeDashoffset={circ / 4} strokeLinecap="round" />
        <text x="50" y="46" textAnchor="middle" fill={T.text} fontSize="17" fontWeight="800">{score}</text>
        <text x="50" y="60" textAnchor="middle" fill={T.muted} fontSize="8">score</text>
      </svg>
      <span style={{ color: T.muted, fontSize: 11, textAlign: "center" }}>{label}</span>
    </div>
  );
}

/* ── SCREEN: Upload ─────────────────────────────────────────── */
function UploadScreen({ adData, setAdData, onAnalyze, isSubmitting }) {
  const inp = (f) => (e) => setAdData(p => ({ ...p, [f]: e.target.value }));
  const iStyle = {
    background: T.card, border: `1px solid ${T.border}`, borderRadius: 8,
    padding: "10px 14px", color: T.text, fontSize: 13, width: "100%",
    outline: "none", fontFamily: "inherit", boxSizing: "border-box",
  };
  const lStyle = { color: T.muted, fontSize: 11, fontWeight: 700, letterSpacing: "0.07em", marginBottom: 6, display: "block" };

  return (
    <div style={{ background: T.bg, minHeight: "100vh", fontFamily: "'Inter',-apple-system,sans-serif", padding: 24 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 40 }}>
        <div style={{ width: 34, height: 34, background: `linear-gradient(135deg,${T.primary},${T.cyan})`, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>⚡</div>
        <div>
          <div style={{ color: T.text, fontWeight: 800, fontSize: 17, letterSpacing: "-0.02em" }}>AdSense IQ</div>
          <div style={{ color: T.muted, fontSize: 10 }}>AI Creative Intelligence Platform</div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <Badge label="AI-Powered" color={T.primary} />
        </div>
      </div>

      {/* Hero */}
      <div style={{ textAlign: "center", marginBottom: 40 }}>
        <div style={{ color: T.muted, fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", marginBottom: 10 }}>EPSILON TEXPEDITION 2026</div>
        <h1 style={{ color: T.text, fontSize: 32, fontWeight: 800, margin: "0 0 12px", letterSpacing: "-0.03em", lineHeight: 1.2 }}>
          Predict Ad Performance<br />
          <span style={{ background: `linear-gradient(90deg,${T.primary},${T.cyan})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            Before Spending a Single Rupee
          </span>
        </h1>
        <p style={{ color: T.muted, fontSize: 14, maxWidth: 520, margin: "0 auto", lineHeight: 1.7 }}>
          Real trained CTR model · Audience segment scoring · Real SHAP explainability · Generative optimization · Brand safety
        </p>
      </div>

      {/* Form */}
      <div style={{ maxWidth: 600, margin: "0 auto" }}>
        <Card>
          <SecHeader title="Enter Your Ad Creative" sub="Paste any ad copy and get instant AI performance intelligence" />
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <label style={lStyle}>HEADLINE</label>
              <input style={iStyle} value={adData.headline} onChange={inp("headline")} placeholder="e.g. Unlock Premium Rewards Today" />
            </div>
            <div>
              <label style={lStyle}>DESCRIPTION</label>
              <textarea style={{ ...iStyle, minHeight: 65, resize: "vertical" }} value={adData.description} onChange={inp("description")} placeholder="Your ad description..." />
            </div>
            <div>
              <label style={lStyle}>CALL TO ACTION</label>
              <input style={iStyle} value={adData.cta} onChange={inp("cta")} placeholder="e.g. Get Started Free" />
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
              <button onClick={onAnalyze} disabled={isSubmitting} style={{
                flex: 1, background: `linear-gradient(135deg,${T.primary},${T.cyan})`,
                color: "#fff", border: "none", borderRadius: 8, padding: "12px 20px",
                fontSize: 15, fontWeight: 700, cursor: isSubmitting ? "not-allowed" : "pointer", letterSpacing: "-0.01em",
                opacity: isSubmitting ? 0.6 : 1,
              }}>⚡ Analyze with AI</button>
              <button onClick={() => setAdData({
                headline: "Unlock Premium Rewards Today",
                description: "Join 10M+ members earning cashback on every purchase. No annual fee. No hidden charges.",
                cta: "Get Started Free",
              })} style={{
                background: T.dim, color: T.muted, border: "none", borderRadius: 8,
                padding: "12px 16px", cursor: "pointer", fontSize: 13,
              }}>Try Sample</button>
            </div>
          </div>
        </Card>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 20, justifyContent: "center" }}>
          {["🎯 CTR Prediction","👥 Audience Intel","💡 SHAP Explain","✨ AI Optimizer","👁️ Heatmap (preview)","🛡️ Brand Safety","🏆 A/B Simulator","🎭 Emotion AI"].map(f => (
            <span key={f} style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 20, padding: "5px 12px", color: T.muted, fontSize: 11 }}>{f}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── SCREEN: Analyzing ─────────────────────────────────────── */
function AnalyzingScreen({ progress, step }) {
  const steps = ["Extracting text & creative features", "Scoring CTR with trained LightGBM model", "Computing real SHAP attributions", "Scoring 6 audience segments", "Running brand safety checks", "Analyzing emotional tone (VADER)", "Compiling report"];
  return (
    <div style={{ background: T.bg, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Inter',-apple-system,sans-serif" }}>
      <div style={{ textAlign: "center", maxWidth: 440, padding: 24, width: "100%" }}>
        <div style={{ width: 60, height: 60, background: `linear-gradient(135deg,${T.primary},${T.cyan})`, borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, margin: "0 auto 20px" }}>⚡</div>
        <h2 style={{ color: T.text, fontSize: 22, fontWeight: 700, margin: "0 0 6px" }}>Analyzing Your Creative</h2>
        <p style={{ color: T.muted, fontSize: 13, margin: "0 0 28px" }}>Calling the real model on your backend...</p>
        <div style={{ background: T.border, borderRadius: 8, height: 8, marginBottom: 10 }}>
          <div style={{ background: `linear-gradient(90deg,${T.primary},${T.cyan})`, height: "100%", borderRadius: 8, width: `${progress}%`, transition: "width 0.45s ease" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 24 }}>
          <span style={{ color: T.muted, fontSize: 12 }}>{step}</span>
          <span style={{ color: T.primary, fontSize: 12, fontWeight: 700 }}>{progress}%</span>
        </div>
        {steps.map((s, i) => {
          const done = progress >= Math.round(((i + 1) / steps.length) * 100);
          return (
            <div key={s} style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 0", borderBottom: `1px solid ${T.border}` }}>
              <div style={{ width: 18, height: 18, borderRadius: "50%", background: done ? T.green : T.dim, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, color: "#fff", fontWeight: 700, flexShrink: 0, transition: "background 0.3s" }}>
                {done ? "✓" : i + 1}
              </div>
              <span style={{ color: done ? T.text : T.muted, fontSize: 13, transition: "color 0.3s" }}>{s}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── SCREEN: Error ─────────────────────────────────────────── */
function ErrorScreen({ message, onRetry }) {
  return (
    <div style={{ background: T.bg, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Inter',-apple-system,sans-serif" }}>
      <Card style={{ maxWidth: 460, textAlign: "center", padding: 30 }}>
        <div style={{ fontSize: 28, marginBottom: 10 }}>⚠️</div>
        <div style={{ color: T.text, fontWeight: 700, fontSize: 15, marginBottom: 8 }}>Couldn't reach the backend</div>
        <div style={{ color: T.muted, fontSize: 13, lineHeight: 1.6, marginBottom: 18 }}>{message}</div>
        <div style={{ color: T.muted, fontSize: 11, marginBottom: 18 }}>
          Check that the FastAPI server is running and that <code style={{ color: T.cyan }}>VITE_API_BASE</code> points at it (currently <code style={{ color: T.cyan }}>{API_BASE}</code>).
        </div>
        <Btn onClick={onRetry}>Try Again</Btn>
      </Card>
    </div>
  );
}

/* ── MODULE 1: Performance ─────────────────────────────────── */
const BENCH = { ctr: 0.051, engagement: 0.55, conversion: 0.028, brand_recall: 0.60 };
function PerformanceMod({ result }) {
  const p = result.performance;
  const meta = result.model_meta;
  const pct = (x) => Math.round(x * 1000) / 10;
  const metrics = [
    { score: pct(p.ctr),        label: "CTR Score",       color: T.primary },
    { score: pct(p.engagement), label: "Engagement Index", color: T.cyan    },
    { score: pct(p.conversion), label: "Conv. Likelihood", color: T.green   },
    { score: pct(p.brand_recall), label: "Brand Recall",    color: T.purple  },
  ];
  const upliftPct = (v, b) => Math.round(((v - b) / b) * 1000) / 10;
  const uplift = [
    { label: "CTR vs Benchmark",    value: `${upliftPct(p.ctr, BENCH.ctr) >= 0 ? "+" : ""}${upliftPct(p.ctr, BENCH.ctr)}%`, color: T.green },
    { label: "Engagement vs Bench", value: `${upliftPct(p.engagement, BENCH.engagement) >= 0 ? "+" : ""}${upliftPct(p.engagement, BENCH.engagement)}%`, color: T.cyan },
    { label: "Conv. vs Bench",      value: `${upliftPct(p.conversion, BENCH.conversion) >= 0 ? "+" : ""}${upliftPct(p.conversion, BENCH.conversion)}%`, color: T.green },
    { label: "Recall vs Bench",     value: `${upliftPct(p.brand_recall, BENCH.brand_recall) >= 0 ? "+" : ""}${upliftPct(p.brand_recall, BENCH.brand_recall)}%`, color: T.amber },
  ];
  const ctrPct = pct(p.ctr);
  const margin = Math.max(0.5, ctrPct * 0.2);
  const confData = [{ name: "Lower", v: Math.max(0, ctrPct - margin) }, { name: "Predicted", v: ctrPct }, { name: "Upper", v: ctrPct + margin }];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <SecHeader title="🎯 Creative Performance Predictor" sub={`LightGBM model — trained on ${meta.n_samples.toLocaleString()} samples (${meta.data_source}) — Test AUC ${meta.test_auc} — Confidence ${Math.round(p.confidence*100)}%`} />
      <Card>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12 }}>
          {metrics.map(m => <Gauge key={m.label} score={m.score} label={m.label} color={m.color} />)}
        </div>
      </Card>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10 }}>
        {uplift.map(u => (
          <Card key={u.label} style={{ padding: 14, textAlign: "center" }}>
            <div style={{ color: u.color, fontSize: 22, fontWeight: 800, marginBottom: 4 }}>{u.value}</div>
            <div style={{ color: T.muted, fontSize: 11 }}>{u.label}</div>
          </Card>
        ))}
      </div>
      <Card>
        <div style={{ color: T.text, fontWeight: 600, fontSize: 13, marginBottom: 12 }}>Predicted CTR — Illustrative Range</div>
        <ResponsiveContainer width="100%" height={150}>
          <BarChart data={confData}>
            <CartesianGrid strokeDasharray="3 3" stroke={T.border} />
            <XAxis dataKey="name" tick={{ fill: T.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: T.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 8, color: T.text }} />
            <Bar dataKey="v" name="CTR %" radius={[6,6,0,0]}>
              {confData.map((d, i) => <Cell key={i} fill={i === 1 ? T.primary : T.dim} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>
      <Card style={{ border: `1px solid ${T.primary}33`, background: T.primary + "0a" }}>
        <span style={{ color: T.primary, fontWeight: 700, fontSize: 12 }}>🧠 Model Verdict: </span>
        <span style={{ color: T.muted, fontSize: 12, lineHeight: 1.7 }}>
          Predicted CTR is <strong style={{ color: T.green }}>{Math.abs(upliftPct(p.ctr, BENCH.ctr))}%</strong> {upliftPct(p.ctr, BENCH.ctr) >= 0 ? "above" : "below"} a {Math.round(BENCH.ctr*1000)/10}% industry-benchmark assumption. Benchmark figure is a stated reference point, not a measured value.
        </span>
      </Card>
    </div>
  );
}

/* ── MODULE 2: Audience ────────────────────────────────────── */
function AudienceMod({ result }) {
  const segEntries = Object.entries(result.segments).sort((a, b) => b[1] - a[1]);
  const audience = segEntries.map(([segment, score], i) => ({ segment, score, fill: SEG_COLORS[i % SEG_COLORS.length] }));
  const radarData = audience.map(a => ({ subject: a.segment, score: a.score }));
  const best = audience[0], worst = audience[audience.length - 1];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <SecHeader title="👥 Audience Segment Intelligence" sub="Same trained model, queried with each segment encoded as a feature — 6 cohorts, real counterfactual scoring" />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Card>
          <div style={{ color: T.text, fontWeight: 600, fontSize: 13, marginBottom: 10 }}>Segment Performance Radar</div>
          <ResponsiveContainer width="100%" height={230}>
            <RadarChart data={radarData}>
              <PolarGrid stroke={T.border} />
              <PolarAngleAxis dataKey="subject" tick={{ fill: T.muted, fontSize: 10 }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: T.muted, fontSize: 8 }} />
              <Radar name="Score" dataKey="score" stroke={T.primary} fill={T.primary} fillOpacity={0.25} />
            </RadarChart>
          </ResponsiveContainer>
        </Card>
        <Card>
          <div style={{ color: T.text, fontWeight: 600, fontSize: 13, marginBottom: 10 }}>Predicted CTR by Segment</div>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={audience} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke={T.border} />
              <XAxis type="number" domain={[0,100]} tick={{ fill: T.muted, fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="segment" tick={{ fill: T.muted, fontSize: 10 }} axisLine={false} tickLine={false} width={90} />
              <Tooltip contentStyle={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 8, color: T.text }} />
              <Bar dataKey="score" name="Score" radius={[0,6,6,0]}>
                {audience.map((d, i) => <Cell key={i} fill={d.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
      <Card>
        <div style={{ color: T.text, fontWeight: 600, fontSize: 13, marginBottom: 12 }}>Persona Fit Cards</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10 }}>
          {audience.map(a => (
            <div key={a.segment} style={{ background: T.surface, border: `1px solid ${a.segment === best.segment ? a.fill+"55" : T.border}`, borderRadius: 10, padding: 12, position: "relative" }}>
              {a.segment === best.segment && <div style={{ position: "absolute", top: 6, right: 6, background: a.fill+"22", color: a.fill, borderRadius: 4, padding: "1px 6px", fontSize: 9, fontWeight: 800 }}>BEST FIT</div>}
              <div style={{ color: a.fill, fontSize: 20, fontWeight: 800, marginBottom: 1 }}>{a.score}</div>
              <div style={{ color: T.text, fontWeight: 600, fontSize: 12 }}>{a.segment}</div>
              <div style={{ background: T.border, borderRadius: 3, height: 4, marginTop: 8 }}>
                <div style={{ background: a.fill, height: "100%", borderRadius: 3, width: `${a.score}%` }} />
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card style={{ border: `1px solid ${T.cyan}33` }}>
        <span style={{ color: T.cyan, fontWeight: 700, fontSize: 12 }}>🧠 Model Reasoning: </span>
        <span style={{ color: T.muted, fontSize: 12, lineHeight: 1.8 }}>
          <strong style={{ color: T.text }}>{best.segment} ({best.score})</strong> shows the strongest predicted response to this specific creative's mix of CTA strength, readability, and urgency.
          <strong style={{ color: T.text }}> {worst.segment} ({worst.score})</strong> shows the weakest fit — consider a separate variant tuned to that cohort's taste profile before targeting them.
        </span>
      </Card>
    </div>
  );
}

/* ── MODULE 3: Explainability ───────────────────────────────── */
function ExplainMod({ result, onExplain, explainOutput, isExplaining }) {
  const shap = result.shap_features;
  const maxA = Math.max(...shap.map(d => Math.abs(d.value)), 0.01);
  const insightCards = result.insights.filter(i => i.area !== "Top Driver").slice(0, 4).map(i => ({
    icon: i.type === "success" ? "✅" : i.type === "warning" ? "🔴" : "⚠️",
    c: i.type === "success" ? T.green : i.type === "warning" ? T.red : T.amber,
    t: i.area, d: i.message,
  }));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <SecHeader title="💡 Creative Explainability Engine" sub="Real SHAP (TreeExplainer) values from the trained model — no black box" />
      <Card>
        <div style={{ color: T.text, fontWeight: 600, fontSize: 13, marginBottom: 14 }}>SHAP Feature Contributions to CTR</div>
        {shap.map(d => (
          <div key={d.feature} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 9 }}>
            <div style={{ width: 120, color: T.muted, fontSize: 11, textAlign: "right", flexShrink: 0 }}>{d.feature}</div>
            <div style={{ flex: 1, display: "flex", alignItems: "center" }}>
              <div style={{ flex: 1, display: "flex", justifyContent: "flex-end" }}>
                {d.value < 0 && (
                  <div style={{ height: 22, width: `${(Math.abs(d.value)/maxA)*100}%`, background: `linear-gradient(to left, ${T.red}, ${T.red}66)`, borderRadius: "4px 0 0 4px" }} />
                )}
              </div>
              <div style={{ width: 2, height: 22, background: T.border, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                {d.value > 0 && (
                  <div style={{ height: 22, width: `${(Math.abs(d.value)/maxA)*100}%`, background: `linear-gradient(to right, ${T.green}66, ${T.green})`, borderRadius: "0 4px 4px 0" }} />
                )}
              </div>
            </div>
            <div style={{ width: 50, color: d.value>0 ? T.green : T.red, fontSize: 11, fontWeight: 700, flexShrink: 0 }}>
              {d.value>0?"+":""}{d.value.toFixed(3)}
            </div>
          </div>
        ))}
        <div style={{ display: "flex", justifyContent: "center", gap: 24, marginTop: 10, paddingTop: 10, borderTop: `1px solid ${T.border}` }}>
          <span style={{ color: T.green, fontSize: 11 }}>■ Positive (increases CTR)</span>
          <span style={{ color: T.red,   fontSize: 11 }}>■ Negative (decreases CTR)</span>
        </div>
      </Card>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {insightCards.map(i => (
          <Card key={i.t} style={{ padding: 14, border: `1px solid ${i.c}33` }}>
            <div style={{ fontSize: 18, marginBottom: 5 }}>{i.icon}</div>
            <div style={{ color: i.c, fontWeight: 700, fontSize: 12, marginBottom: 4 }}>{i.t}</div>
            <div style={{ color: T.muted, fontSize: 11, lineHeight: 1.6 }}>{i.d}</div>
          </Card>
        ))}
      </div>
      <Card style={{ border: `1px solid ${T.cyan}44` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <span style={{ color: T.cyan, fontWeight: 700, fontSize: 13 }}>🤖 AI Explanation</span>
          <Btn onClick={onExplain} disabled={isExplaining} color={T.cyan} small>{isExplaining ? "Thinking..." : "Generate Insights"}</Btn>
        </div>
        {isExplaining && <div style={{ color: T.muted, fontSize: 13, fontStyle: "italic" }}>Reading real SHAP values and crafting a business explanation...</div>}
        {explainOutput && <div style={{ color: T.muted, fontSize: 13, lineHeight: 1.9, whiteSpace: "pre-wrap" }}>{explainOutput}</div>}
        {!explainOutput && !isExplaining && <div style={{ color: T.muted, fontSize: 12, fontStyle: "italic" }}>Click "Generate Insights" for a plain-English read of the real SHAP drivers above.</div>}
      </Card>
    </div>
  );
}

/* ── MODULE 4: Optimizer ────────────────────────────────────── */
function OptimizerMod({ onOptimize, optimizerOutput, isOptimizing }) {
  const [activeGoal, setActiveGoal] = useState(null);
  const goals = [
    { label: "Optimize for Gen Z",          seg: "gen_z",         emoji: "🎯", color: T.purple },
    { label: "Optimize for Professionals",  seg: "professionals", emoji: "📈", color: T.green  },
    { label: "Optimize for Parents",        seg: "parents",       emoji: "❤️",  color: T.pink   },
    { label: "Maximize High-Income CTR",    seg: "high_income",   emoji: "💎", color: T.amber  },
  ];
  const varColors = [T.primary, T.cyan, T.green];
  const handle = (g) => { setActiveGoal(g.label); onOptimize(g.seg); };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <SecHeader title="✨ AI Creative Optimizer" sub="LLM-powered copy generation when an API key is configured — otherwise clearly-labeled rule-based templates" />
      <Card>
        <div style={{ color: T.text, fontWeight: 600, fontSize: 13, marginBottom: 12 }}>Select Optimization Goal</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 10 }}>
          {goals.map(g => (
            <button key={g.label} onClick={() => handle(g)} disabled={isOptimizing} style={{
              background: activeGoal === g.label ? g.color+"22" : T.surface,
              border: `1px solid ${activeGoal === g.label ? g.color : T.border}`,
              borderRadius: 10, padding: "12px 14px", cursor: "pointer",
              display: "flex", alignItems: "center", gap: 10,
              color: activeGoal === g.label ? g.color : T.muted,
              fontSize: 13, fontWeight: 600, transition: "all 0.2s",
            }}>
              <span style={{ fontSize: 20 }}>{g.emoji}</span>{g.label}
            </button>
          ))}
        </div>
      </Card>

      {isOptimizing && (
        <Card style={{ textAlign: "center", padding: 32 }}>
          <div style={{ color: T.primary, fontSize: 30, marginBottom: 10 }}>✨</div>
          <div style={{ color: T.text, fontWeight: 600, marginBottom: 4 }}>Generating variants...</div>
        </Card>
      )}

      {optimizerOutput && !isOptimizing && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {optimizerOutput.generated_by === "template_fallback" && (
            <Card style={{ border: `1px solid ${T.amber}44`, padding: 12 }}>
              <span style={{ color: T.amber, fontSize: 12, fontWeight: 600 }}>⚠️ {optimizerOutput.note}</span>
            </Card>
          )}
          {optimizerOutput.variants?.map((v, i) => (
            <Card key={v.label} style={{ border: `1px solid ${varColors[i % varColors.length]}44` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <Badge label={v.label} color={varColors[i % varColors.length]} />
                <Btn small color={T.dim} onClick={() => { try { navigator.clipboard.writeText(`${v.headline}\n${v.description}\n${v.cta}`); } catch(e){} }}>📋 Copy</Btn>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div>
                  <span style={{ color: T.muted, fontSize: 10, fontWeight: 700, letterSpacing: "0.07em" }}>HEADLINE</span>
                  <div style={{ color: T.text, fontSize: 15, fontWeight: 700, marginTop: 2 }}>{v.headline}</div>
                </div>
                <div>
                  <span style={{ color: T.muted, fontSize: 10, fontWeight: 700, letterSpacing: "0.07em" }}>DESCRIPTION</span>
                  <div style={{ color: T.muted, fontSize: 12, marginTop: 2 }}>{v.description}</div>
                </div>
                <div>
                  <span style={{ color: T.muted, fontSize: 10, fontWeight: 700, letterSpacing: "0.07em" }}>CTA</span>
                  <div style={{ color: varColors[i % varColors.length], fontSize: 13, fontWeight: 700, marginTop: 2 }}>{v.cta}</div>
                </div>
                <div style={{ background: T.surface, borderRadius: 6, padding: "8px 12px", marginTop: 2 }}>
                  <span style={{ color: T.amber, fontSize: 10, fontWeight: 700 }}>💡 REASONING: </span>
                  <span style={{ color: T.muted, fontSize: 12 }}>{v.reasoning}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {!optimizerOutput && !isOptimizing && (
        <Card style={{ textAlign: "center", padding: 32, border: `1px dashed ${T.border}` }}>
          <div style={{ color: T.muted, fontSize: 14 }}>Select an optimization goal above to generate copy variants</div>
        </Card>
      )}
    </div>
  );
}

/* ── MODULE 5: Visual Attention (preview — no real image analysis yet) ── */
function VisionMod({ adData }) {
  const zones = [
    { label: "CTA Button",    cx: 100, cy: 160, rx: 40, ry: 20, color: T.red,     score: 89 },
    { label: "Headline",      cx: 100, cy: 50,  rx: 65, ry: 25, color: T.amber,   score: 81 },
    { label: "Social Proof",  cx: 60,  cy: 110, rx: 35, ry: 18, color: T.amber,   score: 64 },
    { label: "Description",   cx: 100, cy: 130, rx: 60, ry: 22, color: T.green,   score: 42 },
  ];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <SecHeader title="👁️ Visual Attention Analyzer" sub="PREVIEW — layout-based heuristic illustration, not measured from a real image. CLIP/GradCAM image analysis is on the roadmap." />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Card>
          <div style={{ color: T.text, fontWeight: 600, fontSize: 13, marginBottom: 12 }}>Illustrative Attention Pattern</div>
          <div style={{ position: "relative", background: "#12142a", borderRadius: 10, padding: 20, overflow: "hidden" }}>
            <div style={{ position: "relative", zIndex: 2, textAlign: "center" }}>
              <div style={{ color: T.text, fontWeight: 800, fontSize: 14, marginBottom: 6 }}>{adData.headline}</div>
              <div style={{ color: T.muted, fontSize: 10, marginBottom: 12, lineHeight: 1.5 }}>{adData.description}</div>
              <button style={{ background: T.primary, color: "#fff", border: "none", borderRadius: 6, padding: "7px 18px", fontWeight: 700, fontSize: 12 }}>{adData.cta}</button>
            </div>
            <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.5 }} viewBox="0 0 200 200">
              <defs>
                {zones.map((z, i) => (
                  <radialGradient key={i} id={`hg${i}`} cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={z.color} stopOpacity="0.9" />
                    <stop offset="100%" stopColor={z.color} stopOpacity="0" />
                  </radialGradient>
                ))}
              </defs>
              {zones.map((z, i) => (
                <ellipse key={i} cx={z.cx} cy={z.cy} rx={z.rx} ry={z.ry} fill={`url(#hg${i})`} />
              ))}
            </svg>
          </div>
        </Card>
        <Card>
          <div style={{ color: T.text, fontWeight: 600, fontSize: 13, marginBottom: 12 }}>Illustrative Element Weighting</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {zones.map(z => (
              <div key={z.label}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ color: T.text, fontSize: 12 }}>{z.label}</span>
                  <span style={{ color: z.color, fontWeight: 700, fontSize: 12 }}>{z.score}%</span>
                </div>
                <div style={{ background: T.border, borderRadius: 4, height: 8 }}>
                  <div style={{ background: z.color, height: "100%", borderRadius: 4, width: `${z.score}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 16, background: T.surface, borderRadius: 8, padding: 12, border: `1px solid ${T.amber}33` }}>
            <span style={{ color: T.amber, fontWeight: 700, fontSize: 11 }}>ℹ️ NOTE: </span>
            <span style={{ color: T.muted, fontSize: 11 }}>This panel is a fixed illustrative pattern based on typical layout conventions — it does not analyze an uploaded image. Real CLIP-based attention scoring is a planned next step.</span>
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ── MODULE 6: Brand Safety ─────────────────────────────────── */
function gradeLevel(flesch) {
  if (flesch >= 90) return "5th";
  if (flesch >= 80) return "6th";
  if (flesch >= 70) return "7th";
  if (flesch >= 60) return "8-9th";
  if (flesch >= 50) return "10-12th";
  if (flesch >= 30) return "College";
  return "College+";
}
function SafetyMod({ result }) {
  const safety = result.brand_safety;
  const tf = result.text_features;
  const overall = safety.score;
  const r = 40, circ = 2 * Math.PI * r, dash = (overall / 100) * circ;
  const col = s => s >= 85 ? T.green : s >= 70 ? T.amber : T.red;
  const dims = Object.entries(safety.dimensions);
  const flags = [
    { l: "Unsubstantiated Claims", ok: safety.controversial_terms === 0, d: safety.issues.length ? `Flagged: ${safety.issues.join(", ")}` : "No unsubstantiated superlatives detected" },
    { l: "Excessive Text",         ok: !safety.excessive_text, d: safety.excessive_text ? "Description exceeds the 80-word display-ad guideline" : "Within recommended length" },
    { l: "Controversial Keywords", ok: safety.controversial_terms === 0, d: safety.controversial_terms === 0 ? "No flagged terms found" : `${safety.controversial_terms} flagged term(s) found` },
  ];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <SecHeader title="🛡️ Brand Safety & Compliance" sub="Rule-based compliance scanning (deterministic, not ML) + real Flesch readability" />
      <div style={{ display: "grid", gridTemplateColumns: "160px 1fr", gap: 14 }}>
        <Card style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <svg width={110} height={110} viewBox="0 0 100 100">
            <circle cx="50" cy="50" r={r} fill="none" stroke={T.border} strokeWidth="8" />
            <circle cx="50" cy="50" r={r} fill="none" stroke={col(overall)} strokeWidth="8"
              strokeDasharray={`${dash} ${circ}`} strokeDashoffset={circ / 4} strokeLinecap="round" />
            <text x="50" y="46" textAnchor="middle" fill={col(overall)} fontSize="20" fontWeight="800">{overall}</text>
            <text x="50" y="60" textAnchor="middle" fill={T.muted} fontSize="7">/100</text>
          </svg>
          <div style={{ color: col(overall), fontWeight: 700, fontSize: 13, marginTop: 6 }}>{overall >= 80 ? "✅ Brand Safe" : overall >= 60 ? "⚠️ Caution" : "🔴 Risky"}</div>
          <Badge label={safety.level.toUpperCase()} color={col(overall)} />
        </Card>
        <Card>
          <div style={{ color: T.text, fontWeight: 600, fontSize: 13, marginBottom: 12 }}>Safety Dimensions</div>
          {dims.map(([label, score]) => (
            <div key={label} style={{ marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                <span style={{ color: T.muted, fontSize: 12 }}>{label}</span>
                <span style={{ color: col(score), fontWeight: 700, fontSize: 12 }}>{score}</span>
              </div>
              <div style={{ background: T.border, borderRadius: 4, height: 6 }}>
                <div style={{ background: col(score), height: "100%", borderRadius: 4, width: `${score}%` }} />
              </div>
            </div>
          ))}
        </Card>
      </div>
      <Card>
        <div style={{ color: T.text, fontWeight: 600, fontSize: 13, marginBottom: 12 }}>Readability (real, computed from your copy)</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10 }}>
          {[
            { l: "Flesch Score", v: tf.flesch_score, c: T.green },
            { l: "Grade Level",  v: gradeLevel(tf.flesch_score), c: T.cyan },
            { l: "Avg Sentence", v: `${tf.avg_sentence_len}w`, c: T.amber },
            { l: "Syllable/Wrd", v: tf.syllables_per_word, c: T.muted },
          ].map(m => (
            <div key={m.l} style={{ background: T.surface, borderRadius: 8, padding: 12, textAlign: "center" }}>
              <div style={{ color: m.c, fontSize: 18, fontWeight: 800 }}>{m.v}</div>
              <div style={{ color: T.muted, fontSize: 10, marginTop: 3 }}>{m.l}</div>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <div style={{ color: T.text, fontWeight: 600, fontSize: 13, marginBottom: 12 }}>Content Flag Analysis</div>
        {flags.map(f => (
          <div key={f.l} style={{ display: "flex", gap: 10, padding: "8px 10px", background: T.surface, borderRadius: 8, marginBottom: 6 }}>
            <span style={{ fontSize: 14, flexShrink: 0 }}>{f.ok ? "✅" : "⚠️"}</span>
            <div>
              <div style={{ color: T.text, fontSize: 12, fontWeight: 600 }}>{f.l}</div>
              <div style={{ color: T.muted, fontSize: 11 }}>{f.d}</div>
            </div>
          </div>
        ))}
        <div style={{ color: T.muted, fontSize: 10, marginTop: 4, fontStyle: "italic" }}>Offensive-language and regulatory-compliance checks aren't automated yet — manual review still recommended for those.</div>
      </Card>
    </div>
  );
}

/* ── MODULE 7: Simulator ────────────────────────────────────── */
function SimulatorMod({ adData, variantB, setVariantB, apiBase }) {
  const [ran, setRan] = useState(false);
  const [cmp, setCmp] = useState(null);
  const [running, setRunning] = useState(false);

  const runSim = async () => {
    setRunning(true);
    try {
      const res = await fetch(`${apiBase}/api/compare`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headline_a: adData.headline, desc_a: adData.description, cta_a: adData.cta,
          headline_b: variantB.headline, desc_b: adData.description, cta_b: variantB.cta,
        }),
      });
      const data = await res.json();
      setCmp(data); setRan(true);
    } catch (e) { setCmp(null); setRan(false); }
    setRunning(false);
  };

  const abChart = cmp ? [{ metric: "CTR (%)", a: Math.round(cmp.variant_a.ctr * 1000) / 10, b: Math.round(cmp.variant_b.ctr * 1000) / 10 }] : [];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <SecHeader title="🏆 Campaign Simulator" sub="Real head-to-head model comparison via /api/compare" />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Card style={{ border: `1px solid ${T.primary}44` }}>
          <div style={{ marginBottom: 8 }}><Badge label="Variant A — Control" color={T.primary} /></div>
          <div style={{ color: T.text, fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{adData.headline}</div>
          <div style={{ color: T.muted, fontSize: 12, marginBottom: 6 }}>{adData.description}</div>
          <div style={{ color: T.primary, fontWeight: 600, fontSize: 12 }}>CTA: {adData.cta}</div>
          {ran && cmp && (
            <div style={{ marginTop: 12, background: T.surface, borderRadius: 8, padding: 10 }}>
              <div style={{ color: T.muted, fontSize: 10, marginBottom: 2 }}>PREDICTED CTR</div>
              <div style={{ color: T.primary, fontSize: 24, fontWeight: 800 }}>{(cmp.variant_a.ctr*100).toFixed(1)}%</div>
              <div style={{ color: T.muted, fontSize: 10 }}>Confidence: {Math.round(cmp.variant_a.confidence*100)}%</div>
            </div>
          )}
        </Card>
        <Card style={{ border: `1px solid ${T.cyan}44` }}>
          <div style={{ marginBottom: 8 }}><Badge label="Variant B — Challenger" color={T.cyan} /></div>
          <input
            style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 6, padding: "7px 10px", color: T.text, fontSize: 13, width: "100%", fontFamily: "inherit", marginBottom: 6, boxSizing: "border-box" }}
            value={variantB.headline} onChange={e => setVariantB(p => ({ ...p, headline: e.target.value }))} placeholder="Variant B headline..." />
          <input
            style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 6, padding: "7px 10px", color: T.text, fontSize: 12, width: "100%", fontFamily: "inherit", boxSizing: "border-box" }}
            value={variantB.cta} onChange={e => setVariantB(p => ({ ...p, cta: e.target.value }))} placeholder="CTA..." />
          {ran && cmp && (
            <div style={{ marginTop: 12, background: T.surface, borderRadius: 8, padding: 10 }}>
              <div style={{ color: T.muted, fontSize: 10, marginBottom: 2 }}>PREDICTED CTR</div>
              <div style={{ color: T.cyan, fontSize: 24, fontWeight: 800 }}>{(cmp.variant_b.ctr*100).toFixed(1)}%</div>
              <div style={{ color: T.muted, fontSize: 10 }}>Confidence: {Math.round(cmp.variant_b.confidence*100)}%</div>
            </div>
          )}
        </Card>
      </div>
      <div style={{ textAlign: "center" }}>
        <Btn onClick={runSim} disabled={running} color={`linear-gradient(135deg,${T.primary},${T.cyan})`}>{running ? "Running..." : "⚡ Run Simulation"}</Btn>
      </div>
      {ran && cmp && (
        <>
          <Card style={{ background: T.green + "0d", border: `1px solid ${T.green}44`, textAlign: "center", padding: 20 }}>
            <div style={{ fontSize: 28, marginBottom: 6 }}>🏆</div>
            <div style={{ color: T.green, fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Variant {cmp.winner} Wins</div>
            <div style={{ color: T.text, fontSize: 14 }}>Expected CTR uplift: <strong style={{ color: T.green }}>+{cmp.expected_uplift_pct}%</strong></div>
            <div style={{ color: T.muted, fontSize: 12, marginTop: 2 }}>Real revenue impact depends on traffic volume and CPC — not estimated here without those inputs.</div>
          </Card>
          <Card>
            <div style={{ color: T.text, fontWeight: 600, fontSize: 13, marginBottom: 12 }}>Head-to-Head Comparison</div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={abChart}>
                <CartesianGrid strokeDasharray="3 3" stroke={T.border} />
                <XAxis dataKey="metric" tick={{ fill: T.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: T.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 8, color: T.text }} />
                <Legend wrapperStyle={{ color: T.muted, fontSize: 12 }} />
                <Bar name="Variant A" dataKey="a" fill={T.primary} radius={[4,4,0,0]} />
                <Bar name="Variant B" dataKey="b" fill={T.cyan}    radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </>
      )}
    </div>
  );
}

/* ── BONUS: Emotion + Color Psychology ──────────────────────── */
function EmotionMod({ result }) {
  const e = result.emotions;
  const emotionData = [
    { name: "Trust",      score: Math.round(e.trust*100),      color: T.cyan   },
    { name: "Excitement", score: Math.round(e.excitement*100), color: T.amber  },
    { name: "Urgency",    score: Math.round(e.urgency*100),    color: T.red    },
    { name: "Happiness",  score: Math.round(e.happiness*100),  color: T.green  },
  ];
  const top = emotionData.reduce((a, b) => (b.score > a.score ? b : a));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <SecHeader title="🎭 Emotional Intelligence + Color Psychology" sub="Lexicon-based emotion scoring + real VADER sentiment (deterministic, rule-based)" />
      <Card>
        <div style={{ color: T.text, fontWeight: 600, fontSize: 13, marginBottom: 12 }}>Emotion Profile</div>
        <ResponsiveContainer width="100%" height={190}>
          <BarChart data={emotionData}>
            <CartesianGrid strokeDasharray="3 3" stroke={T.border} />
            <XAxis dataKey="name" tick={{ fill: T.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis domain={[0,100]} tick={{ fill: T.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 8, color: T.text }} />
            <Bar dataKey="score" name="Score" radius={[6,6,0,0]}>
              {emotionData.map((d, i) => <Cell key={i} fill={d.color} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div style={{ marginTop: 10, background: T.surface, borderRadius: 8, padding: 12 }}>
          <span style={{ color: T.cyan, fontWeight: 700, fontSize: 11 }}>💡 Insight: </span>
          <span style={{ color: T.muted, fontSize: 12 }}>{top.name} ({top.score}) is the dominant signal in this copy (VADER compound: {e.vader_compound}).</span>
        </div>
      </Card>
      <Card>
        <div style={{ color: T.text, fontWeight: 600, fontSize: 13, marginBottom: 4 }}>Color Psychology — General Reference</div>
        <div style={{ color: T.muted, fontSize: 11, marginBottom: 12 }}>General associations from marketing/color-psychology literature — not measured from this ad (no image was analyzed).</div>
        {COLOR_PSY_REFERENCE.map(c => (
          <div key={c.color} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", background: T.surface, borderRadius: 8, marginBottom: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: 6, background: c.hex, flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <div style={{ color: T.text, fontWeight: 600, fontSize: 12 }}>{c.color}</div>
              <div style={{ color: T.muted, fontSize: 11 }}>{c.effect}</div>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

/* ── RESULTS DASHBOARD ─────────────────────────────────────── */
function ResultsDashboard({ adData, result, activeModule, setActiveModule, onOptimize, optimizerOutput, isOptimizing, onExplain, explainOutput, isExplaining, variantB, setVariantB, onReset }) {
  const nav = [
    { id: "predictor", icon: "🎯", label: "Performance" },
    { id: "audience",  icon: "👥", label: "Audience"    },
    { id: "explain",   icon: "💡", label: "Explain"     },
    { id: "optimizer", icon: "✨", label: "Optimizer"   },
    { id: "vision",    icon: "👁️", label: "Visual"      },
    { id: "safety",    icon: "🛡️", label: "Safety"      },
    { id: "simulator", icon: "🏆", label: "Simulator"   },
    { id: "emotion",   icon: "🎭", label: "Emotion"     },
  ];

  const renderMod = () => {
    switch (activeModule) {
      case "predictor": return <PerformanceMod result={result} />;
      case "audience":  return <AudienceMod result={result} />;
      case "explain":   return <ExplainMod result={result} onExplain={onExplain} explainOutput={explainOutput} isExplaining={isExplaining} />;
      case "optimizer": return <OptimizerMod onOptimize={onOptimize} optimizerOutput={optimizerOutput} isOptimizing={isOptimizing} />;
      case "vision":    return <VisionMod adData={adData} />;
      case "safety":    return <SafetyMod result={result} />;
      case "simulator": return <SimulatorMod adData={adData} variantB={variantB} setVariantB={setVariantB} apiBase={API_BASE} />;
      case "emotion":   return <EmotionMod result={result} />;
      default:          return <PerformanceMod result={result} />;
    }
  };

  return (
    <div style={{ background: T.bg, minHeight: "100vh", fontFamily: "'Inter',-apple-system,sans-serif" }}>
      <div style={{ background: T.surface, borderBottom: `1px solid ${T.border}`, padding: "10px 20px", display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 26, height: 26, background: `linear-gradient(135deg,${T.primary},${T.cyan})`, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13 }}>⚡</div>
          <span style={{ color: T.text, fontWeight: 800, fontSize: 14 }}>AdSense IQ</span>
        </div>
        <div style={{ width: 1, height: 18, background: T.border }} />
        <span style={{ color: T.muted, fontSize: 12 }}>Analyzing: </span>
        <span style={{ color: T.text, fontSize: 12, fontWeight: 600 }}>"{adData.headline}"</span>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
          <Badge label="🟢 Analysis Complete" color={T.green} />
          <Badge label={`Confidence: ${Math.round(result.performance.confidence*100)}%`} color={T.primary} />
          <button onClick={onReset} style={{ background: T.dim, color: T.muted, border: "none", borderRadius: 6, padding: "5px 12px", fontSize: 11, cursor: "pointer", fontFamily: "inherit" }}>↩ New Ad</button>
        </div>
      </div>

      <div style={{ display: "flex" }}>
        <div style={{ width: 76, background: T.surface, borderRight: `1px solid ${T.border}`, minHeight: "calc(100vh - 46px)", padding: "10px 6px", display: "flex", flexDirection: "column", gap: 3, flexShrink: 0 }}>
          {nav.map(m => (
            <button key={m.id} onClick={() => setActiveModule(m.id)} style={{
              background: activeModule === m.id ? T.primary+"22" : "transparent",
              border: `1px solid ${activeModule === m.id ? T.primary+"66" : "transparent"}`,
              borderRadius: 8, padding: "7px 4px", cursor: "pointer",
              display: "flex", flexDirection: "column", alignItems: "center", gap: 2, transition: "all 0.15s",
            }}>
              <span style={{ fontSize: 17 }}>{m.icon}</span>
              <span style={{ color: activeModule === m.id ? T.primary : T.muted, fontSize: 8.5, fontWeight: 600 }}>{m.label}</span>
            </button>
          ))}
        </div>
        <div style={{ flex: 1, padding: 20, overflowY: "auto", maxHeight: "calc(100vh - 46px)" }}>
          {renderMod()}
        </div>
      </div>
    </div>
  );
}

/* ── ROOT APP ───────────────────────────────────────────────── */
export default function AdSenseIQ() {
  const [phase, setPhase] = useState("upload"); // upload | analyzing | results | error
  const [activeModule, setActiveModule] = useState("predictor");
  const [adData, setAdData] = useState({
    headline: "Unlock Premium Rewards Today",
    description: "Join 10M+ members earning cashback on every purchase. No annual fee. No hidden charges.",
    cta: "Get Started Free",
  });
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState("");
  const [optimizerOutput, setOptimizerOutput] = useState(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [explainOutput, setExplainOutput] = useState(null);
  const [isExplaining, setIsExplaining] = useState(false);
  const [variantB, setVariantB] = useState({ headline: "Earn While You Spend – Join Free", cta: "Join Now – It's Free" });

  const runAnalysis = async () => {
    setPhase("analyzing");
    setProgress(0);
    const steps = ["Extracting text & creative features", "Scoring CTR with trained LightGBM model", "Computing real SHAP attributions", "Scoring 6 audience segments", "Running brand safety checks", "Analyzing emotional tone (VADER)", "Compiling report"];
    let i = 0;
    const iv = setInterval(() => {
      if (i < steps.length - 1) { setProgress(Math.round(((i + 1) / steps.length) * 90)); setStep(steps[i]); i++; }
    }, 350);

    try {
      const res = await fetch(`${API_BASE}/api/analyze`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ headline: adData.headline, ad_desc: adData.description, cta: adData.cta, has_image: true }),
      });
      if (!res.ok) throw new Error(`Backend returned ${res.status}`);
      const data = await res.json();
      clearInterval(iv);
      setProgress(100); setStep("Done");
      setResult(data);
      setTimeout(() => { setPhase("results"); setActiveModule("predictor"); }, 400);
    } catch (e) {
      clearInterval(iv);
      setErrorMsg(e.message || "Request failed");
      setPhase("error");
    }
  };

  const handleOptimize = async (segKey) => {
    setIsOptimizing(true);
    setOptimizerOutput(null);
    try {
      const res = await fetch(`${API_BASE}/api/optimize`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ headline: adData.headline, ad_desc: adData.description, cta: adData.cta, target: segKey }),
      });
      const data = await res.json();
      setOptimizerOutput(data);
    } catch (e) {
      setOptimizerOutput({ variants: [], generated_by: "template_fallback", note: "Couldn't reach the backend — check that it's running." });
    }
    setIsOptimizing(false);
  };

  const handleExplain = async () => {
    setIsExplaining(true);
    setExplainOutput(null);
    try {
      const res = await fetch(`${API_BASE}/api/explain`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ headline: adData.headline, ad_desc: adData.description, cta: adData.cta, has_image: true }),
      });
      const data = await res.json();
      setExplainOutput(data.explanation);
    } catch (e) {
      setExplainOutput("Couldn't reach the backend for a live explanation — check that it's running and try again.");
    }
    setIsExplaining(false);
  };

  if (phase === "upload")    return <UploadScreen adData={adData} setAdData={setAdData} onAnalyze={runAnalysis} />;
  if (phase === "analyzing") return <AnalyzingScreen progress={progress} step={step} />;
  if (phase === "error")     return <ErrorScreen message={errorMsg} onRetry={() => setPhase("upload")} />;
  return (
    <ResultsDashboard
      adData={adData} result={result} activeModule={activeModule} setActiveModule={setActiveModule}
      onOptimize={handleOptimize} optimizerOutput={optimizerOutput} isOptimizing={isOptimizing}
      onExplain={handleExplain} explainOutput={explainOutput} isExplaining={isExplaining}
      variantB={variantB} setVariantB={setVariantB}
      onReset={() => { setPhase("upload"); setOptimizerOutput(null); setExplainOutput(null); setResult(null); }}
    />
  );
}
