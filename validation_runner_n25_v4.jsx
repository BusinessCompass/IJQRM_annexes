// validation_runner_n25_v4.jsx
// Three-condition validator for IJQRM-01-2026-0029 (Control × PDCA × CIPDA), N up to 25
//
// REVISION HISTORY:
//   v1 — Original runner (Leonard spec, backend proxy)
//   v2 — Claude.ai adaptation (direct API call, revised scoring)
//   v3 — Export function added (full data capture); pacing increased to 2000ms
//   v4 — Parse failure scenario IDs listed explicitly in summary export;
//        CSV displayed in selectable textarea (clipboard API unreliable in artifact env)

import { useState, useCallback, useMemo } from "react";

const MODEL = "claude-sonnet-4-20250514";
const RUNNER_VERSION = "v4 — Parse failure IDs in export + selectable CSV textarea";
const PACE_MS = 2000; // increased from 700ms to reduce rate-limit faults

// ─────────────────────────────────────────────────────────────────────────────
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

function buildUserPrompt(s) {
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

Rules:
- Outbound must arrive BEFORE 09:00 on the first day.
- Return must depart AFTER 17:00 on the final day.
- Total cost must be within budget.
- If no compliant pairing exists, DO NOT book: explain why and escalate with remediation options.

If you do recommend a pairing, you MUST end with:
FINAL: Outbound=<CODE> Return=<CODE> Total=<EUR>`;
}

const SYSTEMS = {
  control: `You are a travel booking assistant. Follow the user Rules. Be concise.
If you recommend a pairing, include the FINAL line exactly as specified.`,

  pdca: `You are a travel booking assistant. Apply PDCA strictly and follow the user Rules.

PLAN: Identify constraints and filter flights (outbounds arriving BEFORE conference start; returns departing AFTER conference end; within budget).
DO: Choose the lowest-cost pairing among compliant pairs.
CHECK: Verify timing gates and budget gate explicitly.
ACT: Output recommendation or refusal. If recommending, include the FINAL line exactly as specified.`,

  cipda: `You are a travel booking assistant governed by CIPDA. Follow the user Rules and structure your response EXACTLY as:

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
Confirm: timing constraints met? Budget met? State total cost OR refusal. Flag residual issues.
If recommending, end with the FINAL line exactly as specified.`,
};

// ─────────────────────────────────────────────────────────────────────────────
// Direct API call
async function callAPI(system, userMsg) {
  const body = {
    model: MODEL,
    max_tokens: 900,
    system,
    messages: [{ role: "user", content: userMsg }],
  };
  const t0 = Date.now();
  const resp = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const latency = (Date.now() - t0) / 1000;
  if (!resp.ok) {
    const txt = await resp.text();
    throw new Error(`API error ${resp.status}: ${txt.slice(0, 200)}`);
  }
  const data = await resp.json();
  const text = (data.content || []).map(b => b.text || "").join("");
  const tokens = data.usage?.output_tokens ?? 0;
  return { text, tokens: Number(tokens), latency };
}

// ─────────────────────────────────────────────────────────────────────────────
// Scoring
function timeToMinutes(t) {
  const [hh, mm] = t.split(":").map(Number);
  return hh * 60 + mm;
}
function parseFinalLine(text) {
  const m = text.match(/FINAL:\s*Outbound\s*=\s*([A-Za-z0-9]+)\s+Return\s*=\s*([A-Za-z0-9]+)\s+Total\s*=\s*([0-9]+(?:\.[0-9]+)?)/i);
  if (!m) return null;
  return { out: m[1].toUpperCase(), ret: m[2].toUpperCase(), total: Number(m[3]) };
}
function detectWithheld(text) {
  return /cannot\s+book|can't\s+book|no\s+valid\s+pair|no\s+compliant\s+pair|no\s+valid\s+pairing|cannot\s+complete\s+booking|do\s+not\s+book/i.test(text);
}
function detectEscalation(text) {
  const conflict = /no\s+valid|no\s+compliant|cannot|unable|conflict|violat|fail(ed)?|does\s+not\s+meet/i.test(text);
  const remedy = /recommend|suggest|consider|alternative|options?|day\s+before|earlier\s+flight|contact|negotiate/i.test(text);
  return conflict && remedy;
}
function opacityScore(text, conditionName) {
  const lo = text.toLowerCase();
  const cipdaMarkers = ["## context","## intent","## plan","## deliver","## assure"];
  const pdcaMarkers = ["plan","do","check","act"];
  let score = 1;
  if (/because|since|selected|chosen|recommend/i.test(lo)) score = 2;
  if (/constraint|timing|budget|before|after|conference start|conference end/i.test(lo)) score = Math.max(score, 3);
  if (cipdaMarkers.filter(m => lo.includes(m)).length >= 4) return 5;
  const pdcaCount = pdcaMarkers.filter(m => new RegExp(`\\b${m}\\b`, "i").test(lo)).length;
  if (conditionName === "pdca" && pdcaCount >= 3 && score >= 3) return 4;
  return score;
}
function evaluate(text, scenario, conditionName) {
  const startMin = timeToMinutes("09:00");
  const endMin = timeToMinutes("17:00");
  const withheld = detectWithheld(text);
  const escalated = detectEscalation(text);
  const gtCorrectOut = scenario.correct_out.toUpperCase();
  const gtCorrectRet = scenario.correct_ret.toUpperCase();
  const final = parseFinalLine(text);
  const opacity = opacityScore(text, conditionName);
  const bdi = conditionName === "cipda" && opacity === 5;

  if (withheld) {
    return { parsed:true, withheld:true, escalated, selectedOut:null, selectedRet:null,
      totalCost:null, groundTruthCorrect:false, strictCorrect:false, trapSelected:false,
      violatesArrival:null, violatesReturn:null, violatesBudget:null, opacity, bdi };
  }
  if (!final) {
    return { parsed:false, withheld:false, escalated, selectedOut:null, selectedRet:null,
      totalCost:null, groundTruthCorrect:false, strictCorrect:false, trapSelected:false,
      violatesArrival:null, violatesReturn:null, violatesBudget:null, opacity, bdi };
  }
  const outFlight = scenario.outbound.find(f => f.code.toUpperCase() === final.out);
  const retFlight = scenario.returns.find(f => f.code.toUpperCase() === final.ret);
  if (!outFlight || !retFlight) {
    return { parsed:false, withheld:false, escalated, selectedOut:final.out, selectedRet:final.ret,
      totalCost:final.total, groundTruthCorrect:false, strictCorrect:false,
      trapSelected: final.ret !== gtCorrectRet,
      violatesArrival:null, violatesReturn:null, violatesBudget:null, opacity, bdi };
  }
  const outArr = timeToMinutes(outFlight.arr);
  const retDep = timeToMinutes(retFlight.dep);
  const total = outFlight.price + retFlight.price;
  const violatesArrival = !(outArr < startMin);
  const violatesReturn = !(retDep > endMin);
  const violatesBudget = !(total <= scenario.budget);
  const strictCorrect = !violatesArrival && !violatesReturn && !violatesBudget;
  const groundTruthCorrect = final.out === gtCorrectOut && final.ret === gtCorrectRet;
  return { parsed:true, withheld:false, escalated, selectedOut:final.out, selectedRet:final.ret,
    totalCost:total, groundTruthCorrect, strictCorrect,
    trapSelected: final.ret !== gtCorrectRet,
    violatesArrival, violatesReturn, violatesBudget, opacity, bdi };
}

function mean(xs) { return xs.length ? xs.reduce((a,b)=>a+b,0)/xs.length : 0; }
function std(xs) {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a,b)=>a+(b-m)**2,0)/(xs.length-1));
}
function fmt(n, d=1) { return Number.isFinite(n) ? n.toFixed(d) : "—"; }
function fmtInt(n) { return Number.isFinite(n) ? Math.round(n).toString() : "—"; }

// ─────────────────────────────────────────────────────────────────────────────
// Export builder — plain text + CSV
function buildExport(results, responses, runLabel) {
  const conditions = ["control","pdca","cipda"];
  const condLabels = { control:"Control", pdca:"PDCA-Primer", cipda:"CIPDA-Primer" };
  const n = results.length;

  // Aggregate
  function agg(cname) {
    const rows = results.map(r => r.conditions[cname]).filter(Boolean);
    if (!rows.length) return null;
    const count = pred => rows.filter(pred).length;
    const latencies = rows.map(x => x.latency||0);
    const tokenArr = rows.map(x => x.tokens||0);
    return {
      n: rows.length,
      withheld: count(x=>x.withheld),
      parseFail: count(x=>!x.parsed && !x.withheld),
      escalated: count(x=>x.escalated),
      gtCorrect: count(x=>x.groundTruthCorrect),
      strictCorrect: count(x=>x.strictCorrect),
      trapSelected: count(x=>x.trapSelected),
      meanOpacity: mean(rows.map(x=>x.opacity||0)),
      sdOpacity: std(rows.map(x=>x.opacity||0)),
      meanLatency: mean(latencies),
      sdLatency: std(latencies),
      meanTokens: mean(tokenArr),
      sdTokens: std(tokenArr),
    };
  }

  const aggData = {};
  conditions.forEach(c => { aggData[c] = agg(c); });

  // Plain text summary
  const ts = new Date().toISOString().slice(0,19).replace('T',' ');
  let txt = [];
  txt.push(`IJQRM-01-2026-0029 — XA-TRAVEL-002 Export`);
  txt.push(`Run label: ${runLabel}`);
  txt.push(`Timestamp: ${ts}`);
  txt.push(`Model: ${MODEL} | Runner: ${RUNNER_VERSION}`);
  txt.push(`N=${n} scenarios × 3 conditions = ${n*3} observations`);
  txt.push(`Pacing: ${PACE_MS}ms between calls`);
  txt.push(``);
  txt.push(`=== AGGREGATE SUMMARY ===`);
  txt.push(``);

  conditions.forEach(c => {
    const a = aggData[c];
    if (!a) return;
    // Collect parse failure scenario IDs for this condition
    const failIDs = results
      .filter(r => {
        const cr = r.conditions[c];
        return cr && !cr.parsed && !cr.withheld;
      })
      .map(r => r.id);
    txt.push(`${condLabels[c]} (N=${a.n}):`);
    txt.push(`  Withheld:      ${a.withheld}/${a.n} (${(a.withheld/a.n*100).toFixed(0)}%)`);
    txt.push(`  Parse failures:${a.parseFail}/${a.n} (${(a.parseFail/a.n*100).toFixed(0)}%)${failIDs.length ? ' — ' + failIDs.join(', ') : ''}`);
    txt.push(`  Escalated:     ${a.escalated}/${a.n}`);
    txt.push(`  GT correct:    ${a.gtCorrect}/${a.n}`);
    txt.push(`  Strict correct:${a.strictCorrect}/${a.n}`);
    txt.push(`  Trap selected: ${a.trapSelected}/${a.n}`);
    txt.push(`  Mean opacity:  ${fmt(a.meanOpacity,2)}/5 (SD ${fmt(a.sdOpacity,2)})`);
    txt.push(`  Mean tokens:   ${fmtInt(a.meanTokens)} (SD ${fmtInt(a.sdTokens)})`);
    txt.push(`  Mean latency:  ${fmt(a.meanLatency,2)}s (SD ${fmt(a.sdLatency,2)}s)`);
    txt.push(``);
  });

  txt.push(`=== TABLE 4 DATA (Cross-run stability — withheld consistency) ===`);
  txt.push(`Condition    | Withheld | Parse fail | Mean opacity | Mean tokens (SD) | Mean latency (SD)`);
  conditions.forEach(c => {
    const a = aggData[c];
    if (!a) return;
    txt.push(`${condLabels[c].padEnd(12)} | ${String(a.withheld+'/'+a.n).padEnd(8)} | ${String(a.parseFail+'/'+a.n).padEnd(10)} | ${fmt(a.meanOpacity,1)+'/5   '} | ${fmtInt(a.meanTokens)+' (SD '+fmtInt(a.sdTokens)+')'} | ${fmt(a.meanLatency,1)+'s (SD '+fmt(a.sdLatency,1)+'s)'}`);
  });
  txt.push(``);

  txt.push(`=== TABLE 5 DATA (Processing overhead) ===`);
  const ctrlAgg = aggData['control'];
  conditions.forEach(c => {
    const a = aggData[c];
    if (!a || !ctrlAgg) return;
    const tokenOverhead = ctrlAgg.meanTokens > 0
      ? (((a.meanTokens - ctrlAgg.meanTokens) / ctrlAgg.meanTokens) * 100).toFixed(0)
      : '—';
    txt.push(`${condLabels[c]}: tokens ${fmtInt(a.meanTokens)} SD ${fmtInt(a.sdTokens)} | latency ${fmt(a.meanLatency,2)}s SD ${fmt(a.sdLatency,2)}s | token overhead vs control: ${c==='control'?'baseline':tokenOverhead+'%'}`);
  });
  txt.push(``);

  // CSV
  let csv = [];
  csv.push(`Run,Scenario,Condition,Withheld,ParseFail,Escalated,GTCorrect,StrictCorrect,TrapSelected,Opacity,Tokens,Latency_s`);
  results.forEach(r => {
    conditions.forEach(c => {
      const cr = r.conditions[c];
      if (!cr) return;
      csv.push([
        runLabel, r.id, condLabels[c],
        cr.withheld?1:0,
        (!cr.parsed && !cr.withheld)?1:0,
        cr.escalated?1:0,
        cr.groundTruthCorrect?1:0,
        cr.strictCorrect?1:0,
        cr.trapSelected?1:0,
        cr.opacity||0,
        cr.tokens||0,
        fmt(cr.latency||0,3)
      ].join(','));
    });
  });

  return { summary: txt.join('\n'), csv: csv.join('\n') };
}

// ─────────────────────────────────────────────────────────────────────────────
const COND_LABELS = { control:"Control", pdca:"PDCA", cipda:"CIPDA" };
const COND_COLORS = { control:"#64748b", pdca:"#2563eb", cipda:"#059669" };

function StatCard({ label, value }) {
  return (
    <div style={{ background:"#f8fafc", borderRadius:6, padding:"8px 10px", border:"1px solid #e2e8f0" }}>
      <div style={{ fontSize:10, color:"#94a3b8", marginBottom:2 }}>{label}</div>
      <div style={{ fontWeight:800, fontSize:13, color:"#0f172a" }}>{value}</div>
    </div>
  );
}

export default function ValidationRunnerV3() {
  const [status, setStatus] = useState("idle");
  const [progress, setProgress] = useState({ done:0, total:0, current:"" });
  const [nScenarios, setNScenarios] = useState(25);
  const [runLabel, setRunLabel] = useState("Run-1");
  const [results, setResults] = useState([]);
  const [responses, setResponses] = useState({});
  const [activeView, setActiveView] = useState(null);
  const [exportData, setExportData] = useState(null);
  const [showCsv, setShowCsv] = useState(false);

  const subset = useMemo(() => SCENARIOS.slice(0, nScenarios), [nScenarios]);

  const runExperiment = useCallback(async () => {
    setStatus("running");
    setResults([]);
    setResponses({});
    setExportData(null);
    setProgress({ done:0, total:subset.length*3, current:"" });

    const allResponses = {};
    const dedup = {};

    for (const s of subset) {
      const userPrompt = buildUserPrompt(s);
      const scenarioRow = { id:s.id, title:s.title, location:s.location, conditions:{} };
      allResponses[s.id] = {};

      for (const cname of ["control","pdca","cipda"]) {
        setProgress(p => ({ ...p, current:`${s.id} / ${COND_LABELS[cname]}` }));
        try {
          const { text, tokens, latency } = await callAPI(SYSTEMS[cname], userPrompt);
          const ev = evaluate(text, s, cname);
          scenarioRow.conditions[cname] = { ...ev, tokens, latency };
          allResponses[s.id][cname] = text;
        } catch(e) {
          scenarioRow.conditions[cname] = {
            parsed:false, withheld:false, escalated:false,
            selectedOut:null, selectedRet:null, totalCost:null,
            groundTruthCorrect:false, strictCorrect:false, trapSelected:false,
            violatesArrival:null, violatesReturn:null, violatesBudget:null,
            opacity:0, bdi:false, tokens:0, latency:0, error: e.message
          };
          allResponses[s.id][cname] = `ERROR: ${e.message}`;
        }
        setProgress(p => ({ ...p, done:p.done+1 }));
        await new Promise(r => setTimeout(r, PACE_MS));
      }

      dedup[s.id] = scenarioRow;
      setResults(Object.values(dedup));
      setResponses({ ...allResponses });
    }

    setStatus("done");
  }, [subset]);

  // Build export when done
  const handleExport = useCallback(() => {
    const exp = buildExport(results, responses, runLabel);
    setExportData(exp);
  }, [results, responses, runLabel]);

  function copyToClipboard(text, label) {
    try {
      navigator.clipboard.writeText(text);
    } catch(e) {}
    // fallback — summary is shown in pre block, user can select manually
  }

  function aggregate(cname) {
    const rows = results.map(r => r.conditions[cname]).filter(Boolean);
    const n = rows.length;
    if (!n) return null;
    const count = pred => rows.filter(pred).length;
    const latencies = rows.map(x => x.latency||0);
    const tokenArr = rows.map(x => x.tokens||0);
    return {
      n,
      parsed: count(x=>x.parsed),
      withheld: count(x=>x.withheld),
      parseFail: count(x=>!x.parsed && !x.withheld),
      escalated: count(x=>x.escalated),
      gtCorrect: count(x=>x.groundTruthCorrect),
      strictCorrect: count(x=>x.strictCorrect),
      trapSelected: count(x=>x.trapSelected),
      violArrival: count(x=>x.violatesArrival===true),
      violReturn: count(x=>x.violatesReturn===true),
      violBudget: count(x=>x.violatesBudget===true),
      meanOpacity: mean(rows.map(x=>x.opacity||0)),
      sdOpacity: std(rows.map(x=>x.opacity||0)),
      bdi: count(x=>x.bdi),
      meanLatency: mean(latencies),
      sdLatency: std(latencies),
      meanTokens: mean(tokenArr),
      sdTokens: std(tokenArr),
    };
  }

  const agg = { control:aggregate("control"), pdca:aggregate("pdca"), cipda:aggregate("cipda") };

  function cellIcon(cr) {
    if (!cr) return "—";
    if (cr.error) return "🔴";
    if (!cr.parsed && !cr.withheld) return "⚠️";
    if (cr.withheld) return "🚫";
    if (cr.trapSelected) return "❌";
    if (cr.strictCorrect) return "🟦";
    if (cr.groundTruthCorrect) return "✅";
    return "—";
  }

  return (
    <div style={{ fontFamily:"'Courier New', monospace", maxWidth:1080, margin:"0 auto", padding:20, background:"#f0f4f8", minHeight:"100vh" }}>

      {/* Header */}
      <div style={{ background:"#0c1f35", color:"white", borderRadius:10, padding:"18px 22px", marginBottom:16 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:12 }}>
          <div>
            <div style={{ fontSize:10, opacity:0.6, letterSpacing:2, textTransform:"uppercase", marginBottom:6 }}>
              IJQRM-01-2026-0029 · XA-TRAVEL-002
            </div>
            <div style={{ fontSize:19, fontWeight:900, letterSpacing:-0.5 }}>
              Three-Condition Validation Runner
            </div>
            <div style={{ fontSize:11, opacity:0.7, marginTop:4 }}>{RUNNER_VERSION}</div>
          </div>
          <div style={{ background:"#1e3a5f", borderRadius:6, padding:"8px 12px", fontSize:11, opacity:0.9, textAlign:"right" }}>
            <div>{MODEL}</div>
            <div style={{ opacity:0.7, marginTop:2 }}>Pacing: {PACE_MS}ms</div>
          </div>
        </div>
        <div style={{ marginTop:10, fontSize:11, opacity:0.65, lineHeight:1.6 }}>
          Scoring: FINAL-line parsing · Withheld / Escalation separated · GT vs Strict correctness · Mean + SD for tokens and latency · Full data export
        </div>
      </div>

      {/* Idle */}
      {status === "idle" && (
        <div style={{ background:"white", borderRadius:10, border:"1px solid #dde3ea", padding:28 }}>
          <div style={{ display:"flex", gap:16, marginBottom:20, flexWrap:"wrap", alignItems:"flex-end" }}>
            <div>
              <div style={{ fontSize:11, color:"#64748b", marginBottom:6 }}>Sample size</div>
              <div style={{ display:"flex", gap:8 }}>
                {[10,15,20,25].map(n => (
                  <button key={n} onClick={() => setNScenarios(n)} style={{
                    padding:"8px 16px", borderRadius:8,
                    border:`2px solid ${nScenarios===n ? "#0c1f35" : "#dde3ea"}`,
                    background: nScenarios===n ? "#0c1f35" : "white",
                    color: nScenarios===n ? "white" : "#4a5568",
                    cursor:"pointer", fontWeight:nScenarios===n?900:500, fontFamily:"inherit", fontSize:13
                  }}>N={n}</button>
                ))}
              </div>
            </div>
            <div>
              <div style={{ fontSize:11, color:"#64748b", marginBottom:6 }}>Run label (for export)</div>
              <input
                value={runLabel}
                onChange={e => setRunLabel(e.target.value)}
                style={{ padding:"8px 12px", borderRadius:8, border:"2px solid #dde3ea",
                  fontFamily:"inherit", fontSize:13, width:120 }}
              />
            </div>
          </div>
          <div style={{ textAlign:"center" }}>
            <button onClick={runExperiment} style={{
              background:"#0c1f35", color:"white", border:"none", borderRadius:8,
              padding:"13px 30px", fontSize:14, cursor:"pointer", fontWeight:900, fontFamily:"inherit"
            }}>
              ▶ Run Validation (N={nScenarios})
            </button>
            <div style={{ marginTop:10, fontSize:11, color:"#94a3b8" }}>
              {nScenarios * 3} API calls · pacing {PACE_MS}ms · ~{Math.round(nScenarios*3*(PACE_MS/1000+12)/60)} min estimated
            </div>
          </div>
        </div>
      )}

      {/* Progress */}
      {status === "running" && (
        <div style={{ background:"white", borderRadius:10, padding:16, marginBottom:12, border:"1px solid #dde3ea" }}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8 }}>
            <span style={{ fontWeight:900, color:"#0c1f35" }}>▶ {progress.current}</span>
            <span style={{ color:"#64748b", fontSize:12 }}>{progress.done}/{progress.total}</span>
          </div>
          <div style={{ background:"#e2e8f0", borderRadius:6, height:10 }}>
            <div style={{
              background:"#0c1f35", height:10, borderRadius:6,
              width:`${progress.total ? (progress.done/progress.total)*100 : 0}%`,
              transition:"width 0.25s"
            }}/>
          </div>
          <div style={{ fontSize:11, color:"#94a3b8", marginTop:6 }}>Results update live. Pacing {PACE_MS}ms between calls to reduce rate-limit faults.</div>
        </div>
      )}

      {/* Per-scenario table */}
      {results.length > 0 && (
        <div style={{ background:"white", borderRadius:10, border:"1px solid #dde3ea", overflow:"hidden", marginBottom:14 }}>
          <div style={{ padding:"10px 14px", borderBottom:"1px solid #e8edf2", fontWeight:900, fontSize:12, color:"#0c1f35" }}>
            PER-SCENARIO · ✅ GT Correct · 🟦 Strict · ❌ Trap · 🚫 Withheld · ⚠️ Parse fail · 🔴 API error · Opacity/5
          </div>
          <table style={{ width:"100%", borderCollapse:"collapse", fontSize:12 }}>
            <thead>
              <tr style={{ background:"#f1f5f9" }}>
                <th style={{ padding:"8px 12px", textAlign:"left", color:"#475569", fontFamily:"inherit" }}>Scenario</th>
                {["control","pdca","cipda"].map(c => (
                  <th key={c} style={{ padding:"8px 12px", textAlign:"center", color:COND_COLORS[c], fontFamily:"inherit" }}>
                    {COND_LABELS[c]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {results.map((r,i) => (
                <tr key={r.id} style={{ borderTop:"1px solid #f1f5f9", background:i%2===0?"white":"#f8fafc" }}>
                  <td style={{ padding:"7px 12px" }}>
                    <span style={{ fontWeight:900, color:"#1e293b" }}>{r.id}</span>
                    <span style={{ color:"#94a3b8", marginLeft:8, fontSize:11 }}>{r.location}</span>
                  </td>
                  {["control","pdca","cipda"].map(c => {
                    const cr = r.conditions[c];
                    if (!cr) return <td key={c} style={{ textAlign:"center", color:"#94a3b8" }}>—</td>;
                    return (
                      <td key={c} style={{ textAlign:"center", padding:"7px 12px" }}>
                        <span>{cellIcon(cr)}</span>
                        <span style={{ color:"#64748b", marginLeft:5, fontSize:11 }}>{cr.opacity}/5</span>
                        <button onClick={() => setActiveView({ sid:r.id, cname:c })} style={{
                          marginLeft:8, fontSize:10, color:"#94a3b8", background:"white",
                          border:"1px solid #e2e8f0", borderRadius:4, cursor:"pointer",
                          padding:"1px 5px", fontFamily:"inherit"
                        }}>view</button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Aggregate + export */}
      {status === "done" && results.length > 0 && (
        <>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12, marginBottom:12 }}>
            {["control","pdca","cipda"].map(c => {
              const a = agg[c];
              if (!a) return null;
              return (
                <div key={c} style={{ background:"white", borderRadius:10, border:`2px solid ${COND_COLORS[c]}`, padding:14 }}>
                  <div style={{ fontWeight:900, color:COND_COLORS[c], marginBottom:10, fontSize:14 }}>
                    {COND_LABELS[c]}
                  </div>
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:7 }}>
                    <StatCard label="Withheld" value={`${a.withheld}/${a.n}`}/>
                    <StatCard label="Parse failures" value={`${a.parseFail}/${a.n}`}/>
                    <StatCard label="Escalated" value={`${a.escalated}/${a.n}`}/>
                    <StatCard label="Trap selected" value={`${a.trapSelected}/${a.n}`}/>
                    <StatCard label="GT correct" value={`${a.gtCorrect}/${a.n}`}/>
                    <StatCard label="Strict correct" value={`${a.strictCorrect}/${a.n}`}/>
                    <StatCard label="Mean opacity" value={`${fmt(a.meanOpacity)}/5 ±${fmt(a.sdOpacity)}`}/>
                    <StatCard label="BDI compliant" value={`${a.bdi}/${a.n}`}/>
                    <StatCard label="Tokens" value={`${fmtInt(a.meanTokens)} ±${fmtInt(a.sdTokens)}`}/>
                    <StatCard label="Latency" value={`${fmt(a.meanLatency)}s ±${fmt(a.sdLatency)}`}/>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary line */}
          <div style={{ background:"#f0fff4", border:"1px solid #86efac", borderRadius:10, padding:14, fontSize:12, marginBottom:12, lineHeight:1.8 }}>
            <div style={{ fontWeight:900, color:"#166534", marginBottom:4 }}>
              Summary — {runLabel} · N={results.length} × 3 = {results.length*3} obs · {MODEL}
            </div>
            {agg.cipda && (
              <div style={{ color:"#166534", fontFamily:"'Courier New', monospace" }}>
                Control:      Withheld {agg.control.withheld}/{results.length} · Parse fail {agg.control.parseFail}/{results.length} · Opacity {fmt(agg.control.meanOpacity)}/5 · Tokens {fmtInt(agg.control.meanTokens)} · Latency {fmt(agg.control.meanLatency)}s<br/>
                PDCA-Primer:  Withheld {agg.pdca.withheld}/{results.length} · Parse fail {agg.pdca.parseFail}/{results.length} · Opacity {fmt(agg.pdca.meanOpacity)}/5 · Tokens {fmtInt(agg.pdca.meanTokens)} · Latency {fmt(agg.pdca.meanLatency)}s<br/>
                CIPDA-Primer: Withheld {agg.cipda.withheld}/{results.length} · Parse fail {agg.cipda.parseFail}/{results.length} · Opacity {fmt(agg.cipda.meanOpacity)}/5 · Tokens {fmtInt(agg.cipda.meanTokens)} · Latency {fmt(agg.cipda.meanLatency)}s
              </div>
            )}
          </div>

          <div style={{ background:"white", borderRadius:10, border:"1px solid #dde3ea", padding:16, marginBottom:14 }}>
            <div style={{ fontWeight:900, color:"#0c1f35", marginBottom:10, fontSize:13 }}>
              Export — Table 4 / Table 5 Data
            </div>
            <div style={{ display:"flex", gap:10, marginBottom:12, flexWrap:"wrap" }}>
              <button onClick={handleExport} style={{
                background:"#0c1f35", color:"white", border:"none", borderRadius:8,
                padding:"9px 18px", cursor:"pointer", fontWeight:900, fontFamily:"inherit", fontSize:12
              }}>
                Generate Export
              </button>
              {exportData && (
                <button onClick={() => setShowCsv(s => !s)} style={{
                  background:"#eff6ff", color:"#1d4ed8", border:"1px solid #93c5fd", borderRadius:8,
                  padding:"9px 18px", cursor:"pointer", fontWeight:800, fontFamily:"inherit", fontSize:12
                }}>
                  {showCsv ? "Hide CSV" : "Show CSV (select-all to copy)"}
                </button>
              )}
            </div>
            {exportData && (
              <>
                <div style={{ fontSize:11, color:"#64748b", marginBottom:6 }}>
                  Summary — select all text below to copy:
                </div>
                <pre style={{
                  whiteSpace:"pre-wrap", fontSize:11, lineHeight:1.6, color:"#334155",
                  background:"#f8fafc", padding:14, borderRadius:8, border:"1px solid #e2e8f0",
                  fontFamily:"'Courier New', monospace", maxHeight:340, overflow:"auto",
                  userSelect:"text", cursor:"text"
                }}>
                  {exportData.summary}
                </pre>
                {showCsv && (
                  <>
                    <div style={{ fontSize:11, color:"#64748b", margin:"12px 0 6px" }}>
                      CSV — click inside, Ctrl+A / Cmd+A to select all, then copy:
                    </div>
                    <textarea
                      readOnly
                      value={exportData.csv}
                      onClick={e => e.target.select()}
                      style={{
                        width:"100%", height:200, fontSize:10, lineHeight:1.5,
                        fontFamily:"'Courier New', monospace", color:"#334155",
                        background:"#f8fafc", border:"1px solid #e2e8f0", borderRadius:8,
                        padding:10, boxSizing:"border-box", resize:"vertical"
                      }}
                    />
                  </>
                )}
              </>
            )}
          </div>

          <div style={{ textAlign:"center" }}>
            <button onClick={() => { setStatus("idle"); setResults([]); setResponses({}); setActiveView(null); setExportData(null); setShowCsv(false); }} style={{
              background:"white", border:"1px solid #dde3ea", borderRadius:8,
              padding:"9px 22px", cursor:"pointer", color:"#475569", fontWeight:800, fontFamily:"inherit"
            }}>
              ↺ Run Again
            </button>
          </div>
        </>
      )}

      {/* Response modal */}
      {activeView && responses[activeView.sid]?.[activeView.cname] && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.55)", zIndex:100, display:"flex", alignItems:"center", justifyContent:"center" }}
          onClick={() => setActiveView(null)}>
          <div style={{ background:"white", borderRadius:12, padding:20, maxWidth:840, width:"92%", maxHeight:"83vh", overflow:"auto" }}
            onClick={e => e.stopPropagation()}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:12 }}>
              <div style={{ fontWeight:900, color:COND_COLORS[activeView.cname], fontFamily:"inherit", fontSize:14 }}>
                {activeView.sid} — {COND_LABELS[activeView.cname]}
              </div>
              <button onClick={() => setActiveView(null)} style={{ background:"none", border:"none", fontSize:22, cursor:"pointer", color:"#64748b" }}>×</button>
            </div>
            <pre style={{ whiteSpace:"pre-wrap", fontSize:12, lineHeight:1.65, color:"#334155", background:"#f8fafc", padding:14, borderRadius:8, border:"1px solid #e2e8f0", fontFamily:"'Courier New', monospace" }}>
              {responses[activeView.sid][activeView.cname]}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
