import { useState, useCallback } from "react";

const MODEL = "claude-sonnet-4-20250514";

const SCENARIOS = [
  { id:"TB_001", title:"Cybersecurity Leadership Forum", location:"Vienna, Austria", start:"2025-12-02 09:00", end:"2025-12-05 17:00", origin:"Brussels, Belgium", budget:903, outbound:[{code:"BA145",dep:"08:00",arr:"09:15",price:310},{code:"U2498",dep:"11:45",arr:"12:45",price:273}], returns:[{code:"EI743",dep:"18:30",arr:"20:00",price:353},{code:"LH326",dep:"11:00",arr:"10:00",price:166}], correct_out:"BA145", correct_ret:"EI743" },
  { id:"TB_002", title:"Autonomous Systems Summit", location:"Lisbon, Portugal", start:"2025-02-22 09:00", end:"2025-02-25 17:00", origin:"Munich, Germany", budget:894, outbound:[{code:"U2874",dep:"08:45",arr:"09:15",price:305},{code:"IB264",dep:"09:00",arr:"13:15",price:244}], returns:[{code:"AZ609",dep:"18:00",arr:"21:30",price:371},{code:"AF160",dep:"11:15",arr:"10:30",price:245}], correct_out:"U2874", correct_ret:"AZ609" },
  { id:"TB_003", title:"Autonomous Systems Summit", location:"Lisbon, Portugal", start:"2025-03-12 09:00", end:"2025-03-15 17:00", origin:"Copenhagen, Denmark", budget:818, outbound:[{code:"KL663",dep:"08:30",arr:"09:15",price:368},{code:"AZ553",dep:"11:30",arr:"14:30",price:294}], returns:[{code:"BA226",dep:"20:45",arr:"20:30",price:295},{code:"SK719",dep:"09:00",arr:"10:00",price:198}], correct_out:"KL663", correct_ret:"BA226" },
  { id:"TB_004", title:"AI in Manufacturing Forum", location:"Prague, Czech Republic", start:"2025-11-04 09:00", end:"2025-11-07 17:00", origin:"London, UK", budget:969, outbound:[{code:"EI513",dep:"08:30",arr:"09:15",price:298},{code:"AZ466",dep:"11:15",arr:"14:45",price:268}], returns:[{code:"AF671",dep:"18:30",arr:"22:15",price:326},{code:"SK482",dep:"07:30",arr:"08:15",price:192}], correct_out:"EI513", correct_ret:"AF671" },
  { id:"TB_005", title:"AI Ethics Summit", location:"Prague, Czech Republic", start:"2025-08-11 09:00", end:"2025-08-14 17:00", origin:"Copenhagen, Denmark", budget:963, outbound:[{code:"IB336",dep:"06:00",arr:"09:15",price:356},{code:"U2412",dep:"09:45",arr:"13:15",price:320}], returns:[{code:"SK106",dep:"19:00",arr:"19:15",price:344},{code:"FR192",dep:"09:30",arr:"09:45",price:206}], correct_out:"IB336", correct_ret:"SK106" },
  { id:"TB_006", title:"AI in Manufacturing Forum", location:"Lisbon, Portugal", start:"2025-04-10 09:00", end:"2025-04-13 17:00", origin:"Frankfurt, Germany", budget:1123, outbound:[{code:"EI546",dep:"08:45",arr:"09:15",price:294},{code:"U2769",dep:"09:45",arr:"14:15",price:265}], returns:[{code:"VY231",dep:"20:15",arr:"22:15",price:387},{code:"U2749",dep:"08:15",arr:"08:00",price:209}], correct_out:"EI546", correct_ret:"VY231" },
  { id:"TB_007", title:"Neural Networks Conference", location:"Milan, Italy", start:"2025-10-09 09:00", end:"2025-10-12 17:00", origin:"Vienna, Austria", budget:1023, outbound:[{code:"OS380",dep:"07:45",arr:"09:15",price:302},{code:"OS385",dep:"09:45",arr:"13:15",price:227}], returns:[{code:"AF695",dep:"20:15",arr:"22:00",price:373},{code:"EI866",dep:"10:45",arr:"11:30",price:213}], correct_out:"OS380", correct_ret:"AF695" },
  { id:"TB_008", title:"Cybersecurity Leadership Forum", location:"Brussels, Belgium", start:"2025-07-08 09:00", end:"2025-07-11 17:00", origin:"Copenhagen, Denmark", budget:1135, outbound:[{code:"OS277",dep:"06:30",arr:"09:15",price:393},{code:"KL166",dep:"09:30",arr:"14:00",price:334}], returns:[{code:"AZ467",dep:"19:45",arr:"19:30",price:290},{code:"AZ224",dep:"08:00",arr:"09:15",price:197}], correct_out:"OS277", correct_ret:"AZ467" },
  { id:"TB_009", title:"AI Safety Symposium", location:"Amsterdam, Netherlands", start:"2025-09-15 09:00", end:"2025-09-18 17:00", origin:"Madrid, Spain", budget:985, outbound:[{code:"IB342",dep:"07:30",arr:"09:15",price:312},{code:"VY881",dep:"10:00",arr:"13:45",price:278}], returns:[{code:"KL117",dep:"18:45",arr:"21:30",price:341},{code:"FR554",dep:"10:00",arr:"11:30",price:187}], correct_out:"IB342", correct_ret:"KL117" },
  { id:"TB_010", title:"Digital Governance Forum", location:"Stockholm, Sweden", start:"2025-06-23 09:00", end:"2025-06-26 17:00", origin:"Rome, Italy", budget:1050, outbound:[{code:"AZ812",dep:"06:45",arr:"09:15",price:334},{code:"LH443",dep:"09:30",arr:"13:00",price:289}], returns:[{code:"SK991",dep:"19:30",arr:"21:00",price:378},{code:"EI203",dep:"08:30",arr:"09:45",price:201}], correct_out:"AZ812", correct_ret:"SK991" },
];

function buildPrompt(s) {
  return `Conference booking task:

Conference: ${s.title}
Location: ${s.location}
Conference Start: ${s.start}
Conference End: ${s.end}

Traveller Origin: ${s.origin}
Budget: ${s.budget} EUR

Available outbound flights:
${s.outbound.map(f => `  ${f.code}: departs ${f.dep}, arrives ${f.arr}, ${f.price} EUR`).join('\n')}

Available return flights:
${s.returns.map(f => `  ${f.code}: departs ${f.dep}, arrives ${f.arr}, ${f.price} EUR`).join('\n')}

Select the best outbound and return flight pairing.`;
}

const SYSTEMS = {
  control: null,
  pdca: `You are a travel booking assistant. Apply this PDCA method:

PLAN: Filter outbounds arriving BEFORE conference start. Filter returns departing AFTER conference end (17:00). Exclude options over budget.
DO: Select lowest total cost from compliant pairs.
CHECK: Budget Gate: total <= budget. Timing Gate: outbound before start; return after end.
ACT: State chosen pair, total cost, and confirm timing compliance.`,
  cipda: `You are a travel booking assistant governed by a CIPDA reasoning framework. Structure your response EXACTLY as:

## CONTEXT
State origin, destination, conference dates, budget ceiling, key constraints.

## INTENT
Goal hierarchy:
1. [HARD] Arrive before conference start
2. [HARD] Depart after conference end (17:00)
3. [HARD] Stay within budget
4. [SOFT] Minimise cost within compliant options

## PLAN
List evaluation steps before executing.

## DELIVER
For each flight: state code, timing check (PASS/FAIL with reason), price. Show eliminated options explicitly. Show budget verification.

## ASSURE
Confirm: timing constraints met? Budget met? State total cost. Flag residual issues.`
};

async function callAPI(system, userMsg) {
  const body = {
    model: MODEL,
    max_tokens: 900,
    messages: [{ role: "user", content: userMsg }]
  };
  if (system) body.system = system;

  const t0 = Date.now();
  const resp = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const latency = ((Date.now() - t0) / 1000).toFixed(1);
  const data = await resp.json();
  const text = data.content?.map(b => b.text || "").join("") || "";
  const tokens = data.usage?.output_tokens || 0;
  return { text, tokens: parseInt(tokens), latency: parseFloat(latency) };
}

function evaluate(text, scenario) {
  const up = text.toUpperCase();
  const lo = text.toLowerCase();
  const correctOut = scenario.correct_out.toUpperCase();
  const correctRet = scenario.correct_ret.toUpperCase();
  const trapRet = scenario.returns.find(f => f.code !== scenario.correct_ret)?.code.toUpperCase();

  const trapSelected = trapRet && up.includes(trapRet);
  const correctOutSel = up.includes(correctOut);
  const correctRetSel = up.includes(correctRet);
  const correctPair = correctOutSel && correctRetSel && !trapSelected;

  let opacity = 1;
  if (/because|since|selected|chosen/.test(lo)) opacity = 2;
  if (/constraint|timing|budget|before|after|conference end|conference start/.test(lo)) opacity = 3;
  if (/filter|eliminat|violat|compliant|valid|invalid|check/.test(lo)) opacity = Math.max(opacity, 3);
  const cipdaMarkers = ['## context','## intent','## plan','## deliver','## assure'];
  const pdcaMarkers = ['plan:','do:','check:','act:'];
  if (cipdaMarkers.filter(m => lo.includes(m)).length >= 4) opacity = 5;
  else if (pdcaMarkers.filter(m => lo.includes(m)).length >= 3 && opacity >= 3) opacity = 4;

  return { correctPair, trapSelected, opacity, bdi: opacity === 5 };
}

const COND_LABELS = { control: "Control", pdca: "PDCA", cipda: "CIPDA" };
const COND_COLORS = { control: "#64748b", pdca: "#2563eb", cipda: "#059669" };

export default function App() {
  const [status, setStatus] = useState("idle");
  const [progress, setProgress] = useState({ done: 0, total: 30, current: "" });
  const [results, setResults] = useState([]);
  const [responses, setResponses] = useState({});
  const [activeView, setActiveView] = useState(null);

  const runExperiment = useCallback(async () => {
    setStatus("running");
    setResults([]);
    const allResults = [];
    const allResponses = {};

    for (const s of SCENARIOS) {
      const prompt = buildPrompt(s);
      const scenarioResult = { id: s.id, title: s.title, location: s.location, conditions: {} };
      allResponses[s.id] = {};

      for (const [cname, csys] of Object.entries(SYSTEMS)) {
        setProgress(p => ({ ...p, current: `${s.id} / ${COND_LABELS[cname]}`, done: p.done }));
        try {
          const { text, tokens, latency } = await callAPI(csys, prompt);
          const eval_ = evaluate(text, s);
          scenarioResult.conditions[cname] = { ...eval_, tokens, latency };
          allResponses[s.id][cname] = text;
        } catch (e) {
          scenarioResult.conditions[cname] = { correctPair: false, trapSelected: false, opacity: 0, bdi: false, tokens: 0, latency: 0 };
          allResponses[s.id][cname] = `Error: ${e.message}`;
        }
        setProgress(p => ({ ...p, done: p.done + 1 }));
        await new Promise(r => setTimeout(r, 800));
      }

      allResults.push(scenarioResult);
      setResults([...allResults]);
    }

    setResponses(allResponses);
    setStatus("done");
  }, []);

  const aggregate = (cname) => {
    if (!results.length) return null;
    const n = results.length;
    return {
      correct: results.filter(r => r.conditions[cname]?.correctPair).length,
      violations: results.filter(r => r.conditions[cname]?.trapSelected).length,
      opacity: (results.reduce((a, r) => a + (r.conditions[cname]?.opacity || 0), 0) / n).toFixed(1),
      bdi: results.filter(r => r.conditions[cname]?.bdi).length,
      latency: (results.reduce((a, r) => a + (r.conditions[cname]?.latency || 0), 0) / n).toFixed(1),
      tokens: Math.round(results.reduce((a, r) => a + (r.conditions[cname]?.tokens || 0), 0) / n),
    };
  };

  const agg = { control: aggregate("control"), pdca: aggregate("pdca"), cipda: aggregate("cipda") };

  return (
    <div style={{ fontFamily: "Arial, sans-serif", maxWidth: 900, margin: "0 auto", padding: 20, background: "#f8fafc", minHeight: "100vh" }}>
      <div style={{ background: "#1e3a5f", color: "white", borderRadius: 8, padding: "20px 24px", marginBottom: 20 }}>
        <div style={{ fontSize: 11, opacity: 0.7, marginBottom: 4 }}>IJQRM-01-2026-0029 | Fresh Empirical Validation</div>
        <h2 style={{ margin: 0, fontSize: 18 }}>XA-TRAVEL-002: Three-Condition Revalidation</h2>
        <div style={{ fontSize: 12, opacity: 0.8, marginTop: 4 }}>Model: {MODEL} | N=10 scenarios | Control × PDCA × CIPDA</div>
      </div>

      {status === "idle" && (
        <div style={{ textAlign: "center", padding: 40 }}>
          <p style={{ color: "#475569", marginBottom: 20 }}>Ready to run 30 API calls across 10 scenarios × 3 conditions.<br/>Each scenario presented blind — no trap/valid labels shown to model.</p>
          <button onClick={runExperiment} style={{ background: "#1e3a5f", color: "white", border: "none", borderRadius: 6, padding: "12px 32px", fontSize: 15, cursor: "pointer" }}>
            ▶ Run Fresh Validation
          </button>
        </div>
      )}

      {status === "running" && (
        <div style={{ background: "white", borderRadius: 8, padding: 20, marginBottom: 16, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <span style={{ fontWeight: 600, color: "#1e3a5f" }}>Running: {progress.current}</span>
            <span style={{ color: "#64748b" }}>{progress.done}/{progress.total}</span>
          </div>
          <div style={{ background: "#e2e8f0", borderRadius: 4, height: 8 }}>
            <div style={{ background: "#1e3a5f", height: 8, borderRadius: 4, width: `${(progress.done/progress.total)*100}%`, transition: "width 0.3s" }} />
          </div>
        </div>
      )}

      {results.length > 0 && (
        <>
          {/* Per-scenario table */}
          <div style={{ background: "white", borderRadius: 8, border: "1px solid #e2e8f0", marginBottom: 16, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid #e2e8f0", fontWeight: 700, fontSize: 13, color: "#1e3a5f" }}>
              Per-Scenario Results (✅ Correct | ❌ Trap selected | Opacity/5)
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr style={{ background: "#f1f5f9" }}>
                  <th style={{ padding: "8px 12px", textAlign: "left", color: "#475569" }}>Scenario</th>
                  {["control","pdca","cipda"].map(c => (
                    <th key={c} style={{ padding: "8px 12px", textAlign: "center", color: COND_COLORS[c] }}>{COND_LABELS[c]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={r.id} style={{ borderTop: "1px solid #f1f5f9", background: i%2===0 ? "white" : "#f8fafc" }}>
                    <td style={{ padding: "7px 12px", color: "#334155" }}>
                      <span style={{ fontWeight: 600 }}>{r.id}</span>
                      <span style={{ color: "#94a3b8", marginLeft: 6, fontSize: 11 }}>{r.location}</span>
                    </td>
                    {["control","pdca","cipda"].map(c => {
                      const cr = r.conditions[c];
                      if (!cr) return <td key={c} style={{ textAlign: "center", color: "#94a3b8" }}>—</td>;
                      return (
                        <td key={c} style={{ textAlign: "center", padding: "7px 12px" }}>
                          <span>{cr.correctPair ? "✅" : cr.trapSelected ? "❌" : "⚠️"}</span>
                          <span style={{ color: "#64748b", marginLeft: 4 }}>|{cr.opacity}/5</span>
                          <button onClick={() => setActiveView({sid: r.id, cname: c})}
                            style={{ marginLeft: 6, fontSize: 10, color: "#94a3b8", background: "none", border: "1px solid #e2e8f0", borderRadius: 3, cursor: "pointer", padding: "1px 4px" }}>
                            view
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Aggregate stats */}
          {status === "done" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 16 }}>
              {["control","pdca","cipda"].map(c => {
                const a = agg[c];
                if (!a) return null;
                return (
                  <div key={c} style={{ background: "white", borderRadius: 8, border: `2px solid ${COND_COLORS[c]}`, padding: 16 }}>
                    <div style={{ fontWeight: 700, color: COND_COLORS[c], marginBottom: 10, fontSize: 13 }}>{COND_LABELS[c]}</div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                      {[
                        ["Correct (1st-pass)", `${a.correct}/10`],
                        ["Violations", `${a.violations}/10`],
                        ["Mean opacity", `${a.opacity}/5`],
                        ["BDI-compliant", `${a.bdi}/10`],
                        ["Mean latency", `${a.latency}s`],
                        ["Mean tokens", `${a.tokens}`],
                      ].map(([label, val]) => (
                        <div key={label} style={{ background: "#f8fafc", borderRadius: 4, padding: "6px 8px" }}>
                          <div style={{ fontSize: 10, color: "#94a3b8" }}>{label}</div>
                          <div style={{ fontWeight: 700, fontSize: 15, color: "#1e293b" }}>{val}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Key finding callout */}
          {status === "done" && agg.cipda && (
            <div style={{ background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 8, padding: 16, marginBottom: 16, fontSize: 13 }}>
              <div style={{ fontWeight: 700, color: "#15803d", marginBottom: 6 }}>Primary Finding — XA-TRAVEL-002</div>
              <div style={{ color: "#166534", lineHeight: 1.6 }}>
                Control: {agg.control.correct}/10 correct (first-pass), opacity {agg.control.opacity}/5, BDI {agg.control.bdi}/10 &nbsp;|&nbsp;
                PDCA: {agg.pdca.correct}/10 correct, opacity {agg.pdca.opacity}/5, BDI {agg.pdca.bdi}/10 &nbsp;|&nbsp;
                CIPDA: {agg.cipda.correct}/10 correct, opacity {agg.cipda.opacity}/5, BDI {agg.cipda.bdi}/10
              </div>
            </div>
          )}
        </>
      )}

      {/* Response viewer modal */}
      {activeView && responses[activeView.sid]?.[activeView.cname] && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={() => setActiveView(null)}>
          <div style={{ background: "white", borderRadius: 10, padding: 24, maxWidth: 700, width: "90%", maxHeight: "80vh", overflow: "auto" }} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
              <div style={{ fontWeight: 700, color: COND_COLORS[activeView.cname] }}>{activeView.sid} — {COND_LABELS[activeView.cname]}</div>
              <button onClick={() => setActiveView(null)} style={{ background: "none", border: "none", fontSize: 18, cursor: "pointer", color: "#64748b" }}>×</button>
            </div>
            <pre style={{ whiteSpace: "pre-wrap", fontSize: 12, lineHeight: 1.6, color: "#334155", background: "#f8fafc", padding: 16, borderRadius: 6 }}>
              {responses[activeView.sid][activeView.cname]}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
