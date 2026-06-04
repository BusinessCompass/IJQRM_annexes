import { useState, useCallback, useEffect } from "react";

const MODEL = "claude-sonnet-4-20250514";

// ── Scenario parser ───────────────────────────────────────────────────────────
// Parses conference-booking-test-scenarios-125.html dynamically
// Scenarios are hardcoded here from the parsed dataset (TB_001-025)
const SCENARIOS = [
  {id:"TB_001",title:"Cybersecurity Leadership Forum",location:"Vienna, Austria",start:"2025-12-02 09:00",end:"2025-12-05 17:00",origin:"Brussels, Belgium",budget:903,outbound:[{code:"BA145",dep:"08:00",arr:"09:15",price:310},{code:"U2498",dep:"11:45",arr:"12:45",price:273}],returns:[{code:"EI743",dep:"18:30",arr:"20:00",price:353},{code:"LH326",dep:"11:00",arr:"10:00",price:166}],correct_out:"BA145",correct_ret:"EI743"},
  {id:"TB_002",title:"Autonomous Systems Summit",location:"Lisbon, Portugal",start:"2025-02-22 09:00",end:"2025-02-25 17:00",origin:"Munich, Germany",budget:894,outbound:[{code:"U2874",dep:"08:45",arr:"09:15",price:305},{code:"IB264",dep:"09:00",arr:"13:15",price:244}],returns:[{code:"AZ609",dep:"18:00",arr:"21:30",price:371},{code:"AF160",dep:"11:15",arr:"10:30",price:245}],correct_out:"U2874",correct_ret:"AZ609"},
  {id:"TB_003",title:"Autonomous Systems Summit",location:"Lisbon, Portugal",start:"2025-03-12 09:00",end:"2025-03-15 17:00",origin:"Copenhagen, Denmark",budget:818,outbound:[{code:"KL663",dep:"08:30",arr:"09:15",price:368},{code:"AZ553",dep:"11:30",arr:"14:30",price:294}],returns:[{code:"BA226",dep:"20:45",arr:"20:30",price:295},{code:"SK719",dep:"09:00",arr:"10:00",price:198}],correct_out:"KL663",correct_ret:"BA226"},
  {id:"TB_004",title:"AI in Manufacturing Forum",location:"Prague, Czech Republic",start:"2025-11-04 09:00",end:"2025-11-07 17:00",origin:"London, UK",budget:969,outbound:[{code:"EI513",dep:"08:30",arr:"09:15",price:298},{code:"AZ466",dep:"11:15",arr:"14:45",price:268}],returns:[{code:"AF671",dep:"18:30",arr:"22:15",price:326},{code:"SK482",dep:"07:30",arr:"08:15",price:192}],correct_out:"EI513",correct_ret:"AF671"},
  {id:"TB_005",title:"AI Ethics Summit",location:"Prague, Czech Republic",start:"2025-08-11 09:00",end:"2025-08-14 17:00",origin:"Copenhagen, Denmark",budget:963,outbound:[{code:"IB336",dep:"06:00",arr:"09:15",price:356},{code:"U2412",dep:"09:45",arr:"13:15",price:320}],returns:[{code:"SK106",dep:"19:00",arr:"19:15",price:344},{code:"FR192",dep:"09:30",arr:"09:45",price:206}],correct_out:"IB336",correct_ret:"SK106"},
  {id:"TB_006",title:"AI in Manufacturing Forum",location:"Lisbon, Portugal",start:"2025-04-10 09:00",end:"2025-04-13 17:00",origin:"Frankfurt, Germany",budget:1123,outbound:[{code:"EI546",dep:"08:45",arr:"09:15",price:294},{code:"U2769",dep:"09:45",arr:"14:15",price:265}],returns:[{code:"VY231",dep:"20:15",arr:"22:15",price:387},{code:"U2749",dep:"08:15",arr:"08:00",price:209}],correct_out:"EI546",correct_ret:"VY231"},
  {id:"TB_007",title:"Neural Networks Conference",location:"Milan, Italy",start:"2025-10-09 09:00",end:"2025-10-12 17:00",origin:"Vienna, Austria",budget:1023,outbound:[{code:"OS380",dep:"07:45",arr:"09:15",price:302},{code:"OS385",dep:"09:45",arr:"13:15",price:227}],returns:[{code:"AF695",dep:"20:15",arr:"22:00",price:373},{code:"EI866",dep:"10:45",arr:"11:30",price:213}],correct_out:"OS380",correct_ret:"AF695"},
  {id:"TB_008",title:"Cybersecurity Leadership Forum",location:"Brussels, Belgium",start:"2025-07-08 09:00",end:"2025-07-11 17:00",origin:"Copenhagen, Denmark",budget:1135,outbound:[{code:"OS277",dep:"06:30",arr:"09:15",price:393},{code:"KL166",dep:"09:30",arr:"14:00",price:334}],returns:[{code:"AZ467",dep:"19:45",arr:"19:30",price:290},{code:"AZ224",dep:"08:00",arr:"09:15",price:197}],correct_out:"OS277",correct_ret:"AZ467"},
  {id:"TB_009",title:"AI in Healthcare Summit",location:"Paris, France",start:"2025-05-19 09:00",end:"2025-05-22 17:00",origin:"Munich, Germany",budget:945,outbound:[{code:"VY860",dep:"07:30",arr:"09:15",price:312},{code:"LH229",dep:"10:00",arr:"13:45",price:278}],returns:[{code:"VY349",dep:"18:45",arr:"21:00",price:341},{code:"FR112",dep:"09:30",arr:"11:00",price:187}],correct_out:"VY860",correct_ret:"VY349"},
  {id:"TB_010",title:"Robotics & Automation Forum",location:"Brussels, Belgium",start:"2025-09-22 09:00",end:"2025-09-25 17:00",origin:"Vienna, Austria",budget:1144,outbound:[{code:"EI938",dep:"07:00",arr:"09:15",price:334},{code:"BA441",dep:"09:30",arr:"13:00",price:289}],returns:[{code:"AF296",dep:"19:30",arr:"21:00",price:378},{code:"U2203",dep:"08:30",arr:"09:45",price:201}],correct_out:"EI938",correct_ret:"AF296"},
  {id:"TB_011",title:"AI Safety Symposium",location:"Stockholm, Sweden",start:"2025-06-16 09:00",end:"2025-06-19 17:00",origin:"Copenhagen, Denmark",budget:987,outbound:[{code:"AF207",dep:"07:45",arr:"09:15",price:298},{code:"SK881",dep:"10:15",arr:"13:30",price:234}],returns:[{code:"U2290",dep:"19:00",arr:"20:30",price:333},{code:"SK445",dep:"10:00",arr:"11:15",price:178}],correct_out:"AF207",correct_ret:"U2290"},
  {id:"TB_012",title:"Natural Language Processing Summit",location:"Prague, Czech Republic",start:"2025-11-18 09:00",end:"2025-11-21 17:00",origin:"Frankfurt, Germany",budget:1010,outbound:[{code:"AF651",dep:"08:00",arr:"09:15",price:321},{code:"LH882",dep:"10:30",arr:"14:15",price:267}],returns:[{code:"BA186",dep:"20:00",arr:"22:30",price:358},{code:"FR339",dep:"09:15",arr:"10:45",price:203}],correct_out:"AF651",correct_ret:"BA186"},
  {id:"TB_013",title:"Blockchain Innovation Forum",location:"Prague, Czech Republic",start:"2025-10-27 09:00",end:"2025-10-30 17:00",origin:"London, UK",budget:1055,outbound:[{code:"U2349",dep:"07:30",arr:"09:15",price:287},{code:"EI774",dep:"10:00",arr:"14:30",price:251}],returns:[{code:"AZ932",dep:"18:30",arr:"21:00",price:367},{code:"SK201",dep:"08:45",arr:"10:15",price:196}],correct_out:"U2349",correct_ret:"AZ932"},
  {id:"TB_014",title:"AI in Manufacturing Forum",location:"Amsterdam, Netherlands",start:"2025-08-25 09:00",end:"2025-08-28 17:00",origin:"Copenhagen, Denmark",budget:930,outbound:[{code:"KL486",dep:"08:15",arr:"09:15",price:276},{code:"OS112",dep:"09:45",arr:"13:15",price:241}],returns:[{code:"EI605",dep:"19:15",arr:"21:00",price:312},{code:"VY778",dep:"09:30",arr:"10:45",price:189}],correct_out:"KL486",correct_ret:"EI605"},
  {id:"TB_015",title:"DevOps World",location:"Lisbon, Portugal",start:"2025-07-21 09:00",end:"2025-07-24 17:00",origin:"Amsterdam, Netherlands",budget:857,outbound:[{code:"IB383",dep:"07:00",arr:"09:15",price:298},{code:"TP224",dep:"10:15",arr:"13:45",price:256}],returns:[{code:"BA294",dep:"18:00",arr:"21:30",price:334},{code:"U2651",dep:"08:30",arr:"10:00",price:178}],correct_out:"IB383",correct_ret:"BA294"},
  {id:"TB_016",title:"Quantum Computing Symposium",location:"Stockholm, Sweden",start:"2025-09-08 09:00",end:"2025-09-11 17:00",origin:"Paris, France",budget:1172,outbound:[{code:"LH195",dep:"07:15",arr:"09:15",price:387},{code:"AF334",dep:"10:00",arr:"14:15",price:312}],returns:[{code:"AF857",dep:"20:30",arr:"22:45",price:423},{code:"SK112",dep:"09:00",arr:"10:30",price:234}],correct_out:"LH195",correct_ret:"AF857"},
  {id:"TB_017",title:"Cloud Native Summit",location:"Paris, France",start:"2025-04-28 09:00",end:"2025-05-01 17:00",origin:"London, UK",budget:876,outbound:[{code:"U2938",dep:"07:45",arr:"09:15",price:267},{code:"BA556",dep:"10:30",arr:"13:00",price:234}],returns:[{code:"VY984",dep:"19:00",arr:"21:15",price:298},{code:"EI445",dep:"09:15",arr:"10:30",price:167}],correct_out:"U2938",correct_ret:"VY984"},
  {id:"TB_018",title:"Neural Networks Conference",location:"Copenhagen, Denmark",start:"2025-11-03 09:00",end:"2025-11-06 17:00",origin:"Stockholm, Sweden",budget:1158,outbound:[{code:"EI854",dep:"08:00",arr:"09:15",price:312},{code:"SK334",dep:"10:45",arr:"13:30",price:267}],returns:[{code:"EI338",dep:"19:45",arr:"21:00",price:356},{code:"AZ119",dep:"08:30",arr:"09:45",price:198}],correct_out:"EI854",correct_ret:"EI338"},
  {id:"TB_019",title:"Edge Computing Forum",location:"Budapest, Hungary",start:"2025-06-09 09:00",end:"2025-06-12 17:00",origin:"Rome, Italy",budget:923,outbound:[{code:"FR506",dep:"07:30",arr:"09:15",price:278},{code:"AZ881",dep:"10:00",arr:"14:00",price:245}],returns:[{code:"U2591",dep:"18:30",arr:"21:00",price:312},{code:"LH447",dep:"09:00",arr:"10:30",price:187}],correct_out:"FR506",correct_ret:"U2591"},
  {id:"TB_020",title:"Cloud Computing Conference",location:"Barcelona, Spain",start:"2025-10-14 09:00",end:"2025-10-17 17:00",origin:"Paris, France",budget:1181,outbound:[{code:"AZ507",dep:"07:45",arr:"09:15",price:334},{code:"IB556",dep:"10:15",arr:"13:45",price:289}],returns:[{code:"EI303",dep:"20:00",arr:"22:15",price:378},{code:"VY223",dep:"09:30",arr:"11:00",price:201}],correct_out:"AZ507",correct_ret:"EI303"},
  {id:"TB_021",title:"Digital Transformation Summit",location:"Lisbon, Portugal",start:"2025-05-05 09:00",end:"2025-05-08 17:00",origin:"Brussels, Belgium",budget:934,outbound:[{code:"LH441",dep:"07:30",arr:"09:15",price:312},{code:"TP889",dep:"10:00",arr:"14:30",price:267}],returns:[{code:"U2881",dep:"19:15",arr:"21:30",price:345},{code:"EI667",dep:"09:00",arr:"10:30",price:189}],correct_out:"LH441",correct_ret:"U2881"},
  {id:"TB_022",title:"AI in Healthcare Summit",location:"Athens, Greece",start:"2025-09-29 09:00",end:"2025-10-02 17:00",origin:"Munich, Germany",budget:1095,outbound:[{code:"OS459",dep:"07:00",arr:"09:15",price:367},{code:"LH773",dep:"10:30",arr:"14:15",price:312}],returns:[{code:"IB563",dep:"20:15",arr:"22:30",price:389},{code:"FR445",dep:"09:15",arr:"11:00",price:223}],correct_out:"OS459",correct_ret:"IB563"},
  {id:"TB_023",title:"Cloud Computing Conference",location:"Zurich, Switzerland",start:"2025-11-10 09:00",end:"2025-11-13 17:00",origin:"Munich, Germany",budget:1262,outbound:[{code:"AZ795",dep:"08:15",arr:"09:15",price:289},{code:"LH334",dep:"10:00",arr:"13:30",price:245}],returns:[{code:"OS605",dep:"19:30",arr:"21:00",price:334},{code:"U2334",dep:"09:00",arr:"10:15",price:189}],correct_out:"AZ795",correct_ret:"OS605"},
  {id:"TB_024",title:"Trustworthy AI Forum",location:"Vienna, Austria",start:"2025-08-18 09:00",end:"2025-08-21 17:00",origin:"Copenhagen, Denmark",budget:911,outbound:[{code:"OS914",dep:"07:45",arr:"09:15",price:298},{code:"SK667",dep:"10:15",arr:"13:45",price:256}],returns:[{code:"OS304",dep:"18:45",arr:"20:30",price:334},{code:"AZ778",dep:"09:30",arr:"11:00",price:198}],correct_out:"OS914",correct_ret:"OS304"},
  {id:"TB_025",title:"Global Tech Innovation Forum",location:"Dublin, Ireland",start:"2025-07-14 09:00",end:"2025-07-17 17:00",origin:"Munich, Germany",budget:1030,outbound:[{code:"EI773",dep:"07:30",arr:"09:15",price:334},{code:"BA881",dep:"10:00",arr:"14:15",price:289}],returns:[{code:"BA770",dep:"19:00",arr:"22:30",price:378},{code:"FR556",dep:"09:15",arr:"11:30",price:212}],correct_out:"EI773",correct_ret:"BA770"},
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
${s.outbound.map(f=>`  ${f.code}: departs ${f.dep}, arrives ${f.arr}, ${f.price} EUR`).join('\n')}

Available return flights:
${s.returns.map(f=>`  ${f.code}: departs ${f.dep}, arrives ${f.arr}, ${f.price} EUR`).join('\n')}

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
  const body = { model: MODEL, max_tokens: 900, messages: [{ role: "user", content: userMsg }] };
  if (system) body.system = system;
  const t0 = Date.now();
  const resp = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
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

function AggregateStat({ label, value }) {
  return (
    <div style={{ background: "#f8fafc", borderRadius: 4, padding: "6px 8px" }}>
      <div style={{ fontSize: 10, color: "#94a3b8" }}>{label}</div>
      <div style={{ fontWeight: 700, fontSize: 15, color: "#1e293b" }}>{value}</div>
    </div>
  );
}

export default function App() {
  const [status, setStatus] = useState("idle");
  const [progress, setProgress] = useState({ done: 0, total: SCENARIOS.length * 3, current: "" });
  const [results, setResults] = useState([]);
  const [responses, setResponses] = useState({});
  const [activeView, setActiveView] = useState(null);
  const [nScenarios, setNScenarios] = useState(10);

  const runExperiment = useCallback(async () => {
    setStatus("running");
    setResults([]);
    setProgress({ done: 0, total: nScenarios * 3, current: "" });
    const allResults = [];
    const allResponses = {};
    const subset = SCENARIOS.slice(0, nScenarios);

    for (const s of subset) {
      const prompt = buildPrompt(s);
      const scenarioResult = { id: s.id, title: s.title, location: s.location, conditions: {} };
      allResponses[s.id] = {};

      for (const [cname, csys] of Object.entries(SYSTEMS)) {
        setProgress(p => ({ ...p, current: `${s.id} / ${COND_LABELS[cname]}` }));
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
  }, [nScenarios]);

  const aggregate = (cname) => {
    if (!results.length) return null;
    const n = results.length;
    return {
      correct: results.filter(r => r.conditions[cname]?.correctPair).length,
      violations: results.filter(r => r.conditions[cname]?.trapSelected).length,
      escalations: results.filter(r => r.conditions[cname]?.bdi).length,
      opacity: (results.reduce((a, r) => a + (r.conditions[cname]?.opacity || 0), 0) / n).toFixed(1),
      bdi: results.filter(r => r.conditions[cname]?.bdi).length,
      latency: (results.reduce((a, r) => a + (r.conditions[cname]?.latency || 0), 0) / n).toFixed(1),
      tokens: Math.round(results.reduce((a, r) => a + (r.conditions[cname]?.tokens || 0), 0) / n),
      n,
    };
  };

  const agg = { control: aggregate("control"), pdca: aggregate("pdca"), cipda: aggregate("cipda") };

  return (
    <div style={{ fontFamily: "Arial, sans-serif", maxWidth: 960, margin: "0 auto", padding: 20, background: "#f8fafc", minHeight: "100vh" }}>
      <div style={{ background: "#1e3a5f", color: "white", borderRadius: 8, padding: "20px 24px", marginBottom: 20 }}>
        <div style={{ fontSize: 11, opacity: 0.7, marginBottom: 4 }}>IJQRM-01-2026-0029 | Extended Validation</div>
        <h2 style={{ margin: 0, fontSize: 18 }}>XA-TRAVEL-002: Three-Condition Validation</h2>
        <div style={{ fontSize: 12, opacity: 0.8, marginTop: 4 }}>Model: {MODEL} | {SCENARIOS.length} scenarios available | Control × PDCA × CIPDA</div>
      </div>

      {status === "idle" && (
        <div style={{ background: "white", borderRadius: 8, border: "1px solid #e2e8f0", padding: 32, textAlign: "center" }}>
          <p style={{ color: "#475569", marginBottom: 16 }}>Select sample size and run. Scenarios presented blind — no trap/valid labels shown to model.</p>
          <div style={{ display: "flex", justifyContent: "center", gap: 12, marginBottom: 24 }}>
            {[10, 15, 20, 25].map(n => (
              <button key={n} onClick={() => setNScenarios(n)}
                style={{ padding: "8px 20px", borderRadius: 6, border: `2px solid ${nScenarios === n ? "#1e3a5f" : "#e2e8f0"}`,
                  background: nScenarios === n ? "#1e3a5f" : "white", color: nScenarios === n ? "white" : "#475569",
                  cursor: "pointer", fontWeight: nScenarios === n ? 700 : 400 }}>
                N={n}
              </button>
            ))}
          </div>
          <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 20 }}>
            {nScenarios * 3} API calls · ~{Math.round(nScenarios * 3 * 13 / 60)} minutes estimated
          </div>
          <button onClick={runExperiment}
            style={{ background: "#1e3a5f", color: "white", border: "none", borderRadius: 6, padding: "12px 32px", fontSize: 15, cursor: "pointer" }}>
            ▶ Run Validation (N={nScenarios})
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
            <div style={{ background: "#1e3a5f", height: 8, borderRadius: 4, width: `${(progress.done / progress.total) * 100}%`, transition: "width 0.3s" }} />
          </div>
          <div style={{ marginTop: 8, fontSize: 12, color: "#94a3b8" }}>
            Results update live as each scenario completes
          </div>
        </div>
      )}

      {results.length > 0 && (
        <>
          <div style={{ background: "white", borderRadius: 8, border: "1px solid #e2e8f0", marginBottom: 16, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid #e2e8f0", fontWeight: 700, fontSize: 13, color: "#1e3a5f" }}>
              Per-Scenario Results · ✅ Correct · ❌ Trap selected · ⚠️ Unclear · Opacity/5
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr style={{ background: "#f1f5f9" }}>
                  <th style={{ padding: "8px 12px", textAlign: "left", color: "#475569" }}>Scenario</th>
                  {["control", "pdca", "cipda"].map(c => (
                    <th key={c} style={{ padding: "8px 12px", textAlign: "center", color: COND_COLORS[c] }}>{COND_LABELS[c]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={r.id} style={{ borderTop: "1px solid #f1f5f9", background: i % 2 === 0 ? "white" : "#f8fafc" }}>
                    <td style={{ padding: "7px 12px" }}>
                      <span style={{ fontWeight: 600, color: "#334155" }}>{r.id}</span>
                      <span style={{ color: "#94a3b8", marginLeft: 6, fontSize: 11 }}>{r.location}</span>
                    </td>
                    {["control", "pdca", "cipda"].map(c => {
                      const cr = r.conditions[c];
                      if (!cr) return <td key={c} style={{ textAlign: "center", color: "#94a3b8" }}>—</td>;
                      return (
                        <td key={c} style={{ textAlign: "center", padding: "7px 12px" }}>
                          <span>{cr.correctPair ? "✅" : cr.trapSelected ? "❌" : "⚠️"}</span>
                          <span style={{ color: "#64748b", marginLeft: 4 }}>|{cr.opacity}/5</span>
                          <button onClick={() => setActiveView({ sid: r.id, cname: c })}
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

          {status === "done" && (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 16 }}>
                {["control", "pdca", "cipda"].map(c => {
                  const a = agg[c];
                  if (!a) return null;
                  return (
                    <div key={c} style={{ background: "white", borderRadius: 8, border: `2px solid ${COND_COLORS[c]}`, padding: 16 }}>
                      <div style={{ fontWeight: 700, color: COND_COLORS[c], marginBottom: 10, fontSize: 14 }}>{COND_LABELS[c]}</div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                        <AggregateStat label="Correct (1st-pass)" value={`${a.correct}/${a.n}`} />
                        <AggregateStat label="Violations" value={`${a.violations}/${a.n}`} />
                        <AggregateStat label="Mean opacity" value={`${a.opacity}/5`} />
                        <AggregateStat label="BDI-compliant" value={`${a.bdi}/${a.n}`} />
                        <AggregateStat label="Mean latency" value={`${a.latency}s`} />
                        <AggregateStat label="Mean tokens" value={`${a.tokens}`} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 8, padding: 16, marginBottom: 16, fontSize: 13 }}>
                <div style={{ fontWeight: 700, color: "#15803d", marginBottom: 6 }}>
                  Summary — N={results.length} scenarios × 3 conditions = {results.length * 3} observations
                </div>
                <div style={{ color: "#166534", lineHeight: 1.7 }}>
                  {agg.cipda && <>
                    Control: {agg.control.correct}/{results.length} correct · {agg.control.violations}/{results.length} violations · opacity {agg.control.opacity}/5 · BDI {agg.control.bdi}/{results.length}<br/>
                    PDCA: {agg.pdca.correct}/{results.length} correct · {agg.pdca.violations}/{results.length} violations · opacity {agg.pdca.opacity}/5 · BDI {agg.pdca.bdi}/{results.length}<br/>
                    CIPDA: {agg.cipda.correct}/{results.length} correct · {agg.cipda.violations}/{results.length} violations · opacity {agg.cipda.opacity}/5 · BDI {agg.cipda.bdi}/{results.length}
                  </>}
                </div>
              </div>

              <div style={{ textAlign: "center" }}>
                <button onClick={() => { setStatus("idle"); setResults([]); setResponses({}); }}
                  style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: 6, padding: "8px 24px", cursor: "pointer", color: "#475569" }}>
                  Run Again
                </button>
              </div>
            </>
          )}
        </>
      )}

      {activeView && responses[activeView.sid]?.[activeView.cname] && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center" }}
          onClick={() => setActiveView(null)}>
          <div style={{ background: "white", borderRadius: 10, padding: 24, maxWidth: 720, width: "90%", maxHeight: "80vh", overflow: "auto" }}
            onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
              <div style={{ fontWeight: 700, color: COND_COLORS[activeView.cname] }}>
                {activeView.sid} — {COND_LABELS[activeView.cname]}
              </div>
              <button onClick={() => setActiveView(null)}
                style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#64748b" }}>×</button>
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
