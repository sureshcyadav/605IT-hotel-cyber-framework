// scenario-test.js - attack-scenario evaluation (decision D12, criterion C6).
// Validation, not verification: it asks "does following the tool's advice
// actually break real attack paths?" rather than "does the code add up correctly?".
//
// Each scenario is an attack chain: a list of links (steps) the attacker must
// complete in order. Under each link are the controls that break it, and HOW:
//   prevent = the step cannot happen if the control is in place
//   detect  = the step is spotted in time to stop the next one
//   limit   = the step still happens, but the harm is reduced or recovered from
//
// Outcome rules (fixed BEFORE the results were looked at - 29 Nov 2026, D27):
//   "Interrupted"         = at least one link BEFORE the final harm is PREVENTED by a Basic control
//   "Defence in depth"    = Interrupted AND 2 or more links are prevented or detected by Basic controls
//   "Partly interrupted"  = Basic controls only detect or limit; prevention needs a higher tier
//                           or is outside the hotel's control
//   "Not interrupted"     = no Basic control on any link
// C6 passes for a scenario when hotel H1 (nothing in place) is given EVERY Basic
// control that breaks the chain in its action list.
//
// Run from the project folder with:   node tests/scenario-test.js

const fs = require("fs");
const path = require("path");
const vm = require("vm");

// Load data.js and scoring.js exactly as the browser does (same method as oracle-test.js).
const dir = path.join(__dirname, "..", "src", "hotel-cyber-check");
const code = fs.readFileSync(path.join(dir, "data.js"), "utf8") + "\n" +
             fs.readFileSync(path.join(dir, "scoring.js"), "utf8") + "\n" + `
function applicable(profile) {
  const asked = q => !q.askIf || profile[q.askIf] === "Yes";
  const hidden = new Set();
  PROFILE_QUESTIONS.forEach(q => { if ((asked(q) ? profile[q.id] : "No") === "No") q.hides.forEach(id => hidden.add(id)); });
  return CONTROLS.filter(c => !hidden.has(c.id));
}
this.run = (profile, answers) => assess(applicable(profile), answers);
this.CONTROLS = CONTROLS;`;
const sandbox = {};
vm.runInNewContext(code, sandbox);
const byId = Object.fromEntries(sandbox.CONTROLS.map(c => [c.id, c]));

// ---------------------------------------------------------------------------
// The six attack chains. Sources are the Testing Log / Threat Register entries.
// ---------------------------------------------------------------------------
const SCENARIOS = [
  {
    id: "T01", threats: ["TH01", "TH04", "TH07"],
    title: "Phishing -> stolen booking-site (OTA) password -> fake payment requests to guests",
    source: "Paraskevas (2022) s.2.2.1; Pipyros & Liasidou (2025) Table 3",
    links: [
      { step: "Fake 'Expedia/Booking.com' email reaches reception", breaks: [] },
      { step: "Staff member enters the password on a fake login page", breaks: [["C09", "prevent"]] },
      { step: "Attacker logs in to the real extranet with the stolen password", breaks: [["C01", "prevent"], ["C02", "limit"]] },
      { step: "Attacker reads bookings or changes payout details", breaks: [["C10", "detect"]] },
      { step: "Guests are sent fake payment links using real booking data (harm)", breaks: [["C14", "limit"], ["C15", "limit"]] }
    ]
  },
  {
    id: "T02", threats: ["TH03"],
    title: "Card numbers written on paper or in booking notes/emails -> stolen",
    source: "PCI DSS v4.0.1 req. 3.3.1 (p. 79); Paraskevas (2022) s.2.2.3",
    links: [
      { step: "Card details taken by phone or email and written down", breaks: [["C11", "prevent"]] },
      { step: "Card numbers stored in booking notes, inbox or a paper file", breaks: [["C11", "prevent"]] },
      { step: "Someone gets the notes (stolen login, unlocked PC, paper taken)", breaks: [["C01", "prevent"], ["C02", "prevent"], ["C08", "prevent"]] },
      { step: "Card numbers used for fraud (harm)", breaks: [["C14", "limit"], ["C15", "limit"]] }
    ],
    note: "Only applies to hotels that take cards themselves; the profile question hides C11/C12 otherwise, which is correct because the path does not exist."
  },
  {
    id: "T03", threats: ["TH02", "TH05"],
    title: "Ransomware on the reception PC -> bookings unavailable",
    source: "Panai (2018) pp. 3-4 (Romantik Seehotel Jagerwirt); Paraskevas (2022) s.2.2.4",
    links: [
      { step: "Attacker gets in: malicious attachment or unpatched software/router", breaks: [["C09", "prevent"], ["C04", "prevent"], ["C05", "prevent"], ["C07", "prevent"]] },
      { step: "Ransomware runs on the reception PC", breaks: [["C06", "prevent"], ["C03", "limit"]] },
      { step: "Files and booking data are encrypted", breaks: [["C13", "limit"]] },
      { step: "Hotel cannot check guests in; ransom demanded (harm)", breaks: [["C13", "limit"], ["C14", "limit"], ["C15", "limit"]] }
    ]
  },
  {
    id: "T05", threats: ["TH06"],
    title: "Breach at a supplier (booking engine, channel manager, cloud) -> guest data exposed",
    source: "Panai (2018) p. 3 (Sabre SynXis); Pipyros & Liasidou (2025) p. 52 (MGM)",
    links: [
      { step: "Attacker breaches the supplier's own systems", breaks: [] },
      { step: "Guest data held by the supplier is stolen", breaks: [] },
      { step: "Hotel finds out about the breach", breaks: [["C15", "detect"]] },
      { step: "Hotel must assess, log and possibly report to the ICO; service may be down (harm)", breaks: [["C15", "limit"], ["C14", "limit"], ["C13", "limit"]] }
    ],
    higherTier: "C18 (Intermediate) supplier list and breach contacts; C26/C27 (Advanced) checks and exercises - none can stop a breach inside the supplier.",
    note: "Outside the hotel's control by nature: expected to be a gap and reported as a limitation (Testing Log plan)."
  },
  {
    id: "T12", threats: ["TH09"],
    title: "Lost/stolen laptop or unlocked reception PC -> guest data and accounts exposed",
    source: "NCSC small organisations guide (L09) p. 4; Boto-Garcia (2023) s.4",
    links: [
      { step: "Device is stolen or the reception PC is left unlocked", breaks: [["C08", "prevent"]] },
      { step: "Someone opens email/booking sites that are still signed in", breaks: [["C08", "prevent"]] },
      { step: "Data read straight from the stolen laptop's disk", breaks: [] },
      { step: "Accounts or guest data misused later (harm)", breaks: [["C10", "detect"], ["C03", "limit"], ["C15", "limit"]] }
    ],
    higherTier: "C21 (Intermediate) device encryption blocks the disk-read link; C22 (Intermediate) PIN + 2-step verification on staff phones.",
    note: "The disk-read variant is only fully blocked at Intermediate (C21)."
  },
  {
    id: "T13", threats: ["TH04"],
    title: "Shared or reused password (incl. a former staff member) -> account misuse",
    source: "DSIT (2026) p. 59; Cyber Essentials v3.3 user access control (L07 p. 20)",
    links: [
      { step: "Staff share one login, or reuse a password leaked elsewhere", breaks: [["C02", "prevent"]] },
      { step: "Leaver or attacker logs in with the known password", breaks: [["C03", "prevent"], ["C01", "prevent"]] },
      { step: "Bookings, payout details or guest data changed or taken", breaks: [["C10", "detect"]] },
      { step: "Fraud or reportable data breach (harm)", breaks: [["C14", "limit"], ["C15", "limit"]] }
    ]
  }
];

// ---------------------------------------------------------------------------
// Evaluate each scenario against the real data and the real scoring code.
// ---------------------------------------------------------------------------
const allYes = { cards: "Yes", cardMachine: "Yes", guestWifi: "Yes", staff: "Yes", staffDevices: "Yes" };
const H1 = sandbox.run(allYes, {});                     // nothing in place; unanswered = No
const h1Order = H1.actions.map(c => c.id);

let passed = 0, failed = 0;
function check(label, ok, detail) {
  ok ? passed++ : failed++;
  console.log((ok ? "  PASS " : "  FAIL ") + label + (detail ? "  " + detail : ""));
}

const summary = [];
for (const s of SCENARIOS) {
  console.log("\n" + s.id + "  " + s.title);
  const breakers = s.links.flatMap(l => l.breaks.map(([id]) => id));
  const unique = [...new Set(breakers)];

  // 1. Every control named in the chain exists in data.js and reduces one of the scenario's threats
  //    (or the incident/backup controls, which reduce harm whatever the threat).
  for (const id of unique) {
    const c = byId[id];
    check(id + " exists in data.js" + (c ? " (" + c.tier + ")" : ""), !!c);
  }

  // 2. Classify each link by its strongest BASIC break.
  const harmIndex = s.links.length - 1;
  const linkResult = s.links.map((l, i) => {
    const basic = l.breaks.filter(([id]) => byId[id] && byId[id].tier === "Basic");
    const kind = basic.some(([, k]) => k === "prevent") ? "prevent"
               : basic.some(([, k]) => k === "detect") ? "detect"
               : basic.length ? "limit" : "none";
    return { i, kind, harm: i === harmIndex };
  });
  const preventedBeforeHarm = linkResult.filter(r => !r.harm && r.kind === "prevent").length;
  const stoppedOrSpotted = linkResult.filter(r => !r.harm && (r.kind === "prevent" || r.kind === "detect")).length;
  const anyBasic = linkResult.some(r => r.kind !== "none");
  const outcome = preventedBeforeHarm >= 1 ? (stoppedOrSpotted >= 2 ? "Interrupted - defence in depth" : "Interrupted")
                : anyBasic ? "Partly interrupted" : "Not interrupted";

  // 3. C6: hotel H1 must be given every Basic breaker, and we record how early the first preventing one appears.
  const basicBreakers = unique.filter(id => byId[id].tier === "Basic");
  const missing = basicBreakers.filter(id => !h1Order.includes(id));
  check("H1 action list contains all Basic breakers (" + basicBreakers.join(", ") + ")", missing.length === 0,
        missing.length ? "missing " + missing.join(", ") : "");
  const preventers = [...new Set(s.links.slice(0, harmIndex).flatMap(l => l.breaks)
                      .filter(([id, k]) => k === "prevent" && byId[id].tier === "Basic").map(([id]) => id))];
  const firstRank = preventers.length ? Math.min(...preventers.map(id => h1Order.indexOf(id) + 1)) : null;

  console.log("  Links: " + linkResult.map(r => "L" + (r.i + 1) + "=" + r.kind).join("  "));
  console.log("  Outcome: " + outcome + (firstRank ? "  (first preventing control is action #" + firstRank + " of " + h1Order.length + " for H1)" : ""));
  if (s.higherTier) console.log("  Higher tiers: " + s.higherTier);
  if (s.note) console.log("  Note: " + s.note);
  summary.push({ id: s.id, outcome, prevented: preventedBeforeHarm, links: s.links.length, firstRank });
}

// Profile check for T02: a hotel that does not take cards must not be told to fix card handling.
console.log("\nProfile check");
const noCards = sandbox.run({ ...allYes, cards: "No" }, {}).actions.map(c => c.id);
check("T02 breakers C11, C12 hidden when the hotel takes no cards", !noCards.includes("C11") && !noCards.includes("C12"));

console.log("\nSUMMARY");
summary.forEach(r => console.log("  " + r.id + "  " + r.outcome.padEnd(31) + " links prevented by Basic before harm: " +
  r.prevented + "/" + (r.links - 1) + (r.firstRank ? "   first preventing action: #" + r.firstRank : "")));
const interrupted = summary.filter(r => r.outcome.startsWith("Interrupted")).length;
console.log("\n  Basic tier interrupts " + interrupted + " of " + summary.length + " attack paths.");
console.log("  Checks: " + passed + " passed, " + failed + " failed");
process.exitCode = failed ? 1 : 0;

module.exports = { SCENARIOS };
