// scoring.js - the scoring rules (decision D22), kept apart from the screen code.
// Every function here is "pure": it takes data in and returns a result.
// None of them read or change the page, so they can be tested on their own
// against the hand-worked expected results for hotels H1-H4 (test oracle, criterion C1).

// A2. Points for each answer. Not-applicable controls never reach these functions.
const POINTS = { No: 0, Partly: 1, Yes: 2 };

// A2. An unanswered question counts as "No" - the safe assumption.
function answerOf(control, answers) {
  return answers[control.id] || "No";
}

// Points earned out of the maximum possible, as a whole-number percentage.
// Returns null when a group has no applicable controls (nothing to score).
function scoreGroup(controls, answers) {
  const earned = controls.reduce((sum, control) => sum + POINTS[answerOf(control, answers)], 0);
  const max = controls.length * 2;
  return { earned, max, percent: max === 0 ? null : Math.round(earned / max * 100) };
}

// A3. One score per NIST CSF (Cybersecurity Framework) Function.
// A control mapped to two Functions counts in both (e.g. C13: Protect and Recover).
function functionScores(controls, answers) {
  const scores = {};
  Object.keys(FUNCTION_NAMES).forEach(code => {
    const inFunction = controls.filter(control => control.functions.includes(code));
    scores[code] = scoreGroup(inFunction, answers);
  });
  return scores;
}

// A3. One score per tier. A tier is "achieved" only when every applicable control in it is Yes.
function tierScores(controls, answers) {
  const scores = {};
  TIERS.forEach(tier => {
    const inTier = controls.filter(control => control.tier === tier);
    scores[tier] = scoreGroup(inTier, answers);
    scores[tier].achieved = inTier.every(control => answerOf(control, answers) === "Yes");
  });
  return scores;
}

// A3. Hotel level = the highest tier achieved with every lower tier also achieved.
// The loop stops at the first tier that is not achieved, so a hotel cannot look
// "Advanced" while its basics are missing (hotel H4).
function hotelLevel(tiers) {
  let level = "Below Basic";
  for (const tier of TIERS) {
    if (!tiers[tier].achieved) break;
    level = tier;
  }
  return level;
}

// A4. Priority = the highest risk score among the threats the control reduces.
function controlPriority(control) {
  return Math.max(...control.threats.map(id => THREATS[id].score));
}

// A5. The action list: every control not answered Yes, sorted by
// tier, then priority (highest first), then No before Partly, then control ID.
function actionList(controls, answers) {
  return controls
    .filter(control => answerOf(control, answers) !== "Yes")
    .sort((a, b) =>
      TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier) ||                 // 1. Basic first
      controlPriority(b) - controlPriority(a) ||                       // 2. higher priority first
      POINTS[answerOf(a, answers)] - POINTS[answerOf(b, answers)] ||   // 3. No (0) before Partly (1)
      a.id.localeCompare(b.id)                                         // 4. ID breaks any tie
    );
}

// Everything the results screen needs, in one object.
function assess(controls, answers) {
  const tiers = tierScores(controls, answers);
  return {
    functions: functionScores(controls, answers),
    tiers,
    level: hotelLevel(tiers),
    actions: actionList(controls, answers),
    unanswered: controls.filter(control => !answers[control.id]).map(control => control.id)
  };
}
