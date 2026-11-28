// oracle-test.js - checks scoring.js against the expected results written BEFORE coding
// ("Scoring Rules and Expected Results (test oracle H1-H4)", 18 Nov 2026). Criterion C1.
// Run from the project folder with:   node tests/oracle-test.js
// No browser and no extra packages are needed.

const fs = require("fs");
const path = require("path");
const vm = require("vm");

// Load data.js and scoring.js exactly as the browser does, plus a copy of the
// profile filter from app.js, into one sandbox.
const dir = path.join(__dirname, "..", "src", "hotel-cyber-check");
const code = fs.readFileSync(path.join(dir, "data.js"), "utf8") + "\n" +
             fs.readFileSync(path.join(dir, "scoring.js"), "utf8") + "\n" + `
function applicable(profile) {
  const asked = q => !q.askIf || profile[q.askIf] === "Yes";
  const hidden = new Set();
  PROFILE_QUESTIONS.forEach(q => { if ((asked(q) ? profile[q.id] : "No") === "No") q.hides.forEach(id => hidden.add(id)); });
  return CONTROLS.filter(c => !hidden.has(c.id));
}
this.run = (profile, answers) => { const list = applicable(profile); return { list, ...assess(list, answers) }; };
this.ids = CONTROLS.map(c => c.id);`;
const sandbox = {};
vm.runInNewContext(code, sandbox);

// Helpers to build the answer sets.
const allYes = { cards: "Yes", cardMachine: "Yes", guestWifi: "Yes", staff: "Yes", staffDevices: "Yes" };
const every = value => Object.fromEntries(sandbox.ids.map(id => [id, value]));
const fmt = s => s.percent + "% (" + s.earned + "/" + s.max + ")";

let passed = 0, failed = 0;
function check(test, label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  ok ? passed++ : failed++;
  console.log((ok ? "PASS " : "FAIL ") + test + " " + label + (ok ? "" : "\n     expected " + JSON.stringify(expected) + "\n     actual   " + JSON.stringify(actual)));
}
function checkHotel(test, r, exp) {
  if (exp.shown) check(test, "questions shown", r.list.length, exp.shown);
  check(test, "function scores", Object.fromEntries(Object.entries(r.functions).map(([k, s]) => [k, fmt(s)])), exp.functions);
  check(test, "tier scores", Object.fromEntries(Object.entries(r.tiers).map(([k, s]) => [k, fmt(s)])), exp.tiers);
  check(test, "hotel level", r.level, exp.level);
  check(test, "action list", r.actions.map(c => c.id), exp.actions);
}

// H1 - nothing in place
checkHotel("H1", sandbox.run(allYes, every("No")), {
  functions: { GV: "0% (0/12)", ID: "0% (0/8)", PR: "0% (0/38)", DE: "0% (0/4)", RS: "0% (0/6)", RC: "0% (0/4)" },
  tiers: { Basic: "0% (0/30)", Intermediate: "0% (0/16)", Advanced: "0% (0/10)" },
  level: "Below Basic",
  actions: ["C01","C09","C10","C14","C15","C02","C03","C04","C06","C11","C12","C13","C05","C07","C08",
            "C23","C20","C22","C17","C16","C18","C19","C21","C27","C24","C25","C28","C26"]
});

// H2 - everything in place
checkHotel("H2", sandbox.run(allYes, every("Yes")), {
  functions: { GV: "100% (12/12)", ID: "100% (8/8)", PR: "100% (38/38)", DE: "100% (4/4)", RS: "100% (6/6)", RC: "100% (4/4)" },
  tiers: { Basic: "100% (30/30)", Intermediate: "100% (16/16)", Advanced: "100% (10/10)" },
  level: "Advanced",
  actions: []
});

// H3 - typical small hotel
const h3 = every("No");
["C04","C05","C06","C08","C12","C16"].forEach(id => h3[id] = "Yes");
["C01","C03","C07","C11","C13","C19"].forEach(id => h3[id] = "Partly");
const h3Expected = {
  functions: { GV: "17% (2/12)", ID: "25% (2/8)", PR: "47% (18/38)", DE: "50% (2/4)", RS: "0% (0/6)", RC: "25% (1/4)" },
  tiers: { Basic: "50% (15/30)", Intermediate: "19% (3/16)", Advanced: "0% (0/10)" },
  level: "Below Basic",
  actions: ["C09","C10","C14","C15","C01","C02","C03","C11","C13","C07",
            "C23","C20","C22","C17","C18","C19","C21","C27","C24","C25","C28","C26"]
};
checkHotel("H3", sandbox.run(allYes, h3), h3Expected);

// FT06 - H3 with C02 left unanswered gives the same result, plus a warning
const h3Blank = { ...h3 };
delete h3Blank.C02;
const ft06 = sandbox.run(allYes, h3Blank);
checkHotel("FT06", ft06, h3Expected);
check("FT06", "unanswered warning", ft06.unanswered, ["C02"]);

// H4 - no cards, no guest Wi-Fi, owner only
const h4 = every("Yes");
h4.C01 = "No"; h4.C13 = "No"; h4.C14 = "Partly";
const h4Result = sandbox.run({ cards: "No", guestWifi: "No", staff: "No" }, h4);
check("H4", "hidden controls", sandbox.ids.filter(id => !h4Result.list.some(c => c.id === id)), ["C11","C12","C17","C22","C23","C25"]);
checkHotel("H4", h4Result, {
  shown: 22,
  functions: { GV: "100% (12/12)", ID: "100% (8/8)", PR: "85% (22/26)", DE: "100% (4/4)", RS: "83% (5/6)", RC: "25% (1/4)" },
  tiers: { Basic: "81% (21/26)", Intermediate: "100% (10/10)", Advanced: "100% (8/8)" },
  level: "Below Basic",
  actions: ["C01","C14","C13"]
});

console.log("\n" + passed + " passed, " + failed + " failed");
process.exitCode = failed ? 1 : 0;
