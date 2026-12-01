// app.js - the tool's logic.
// Step 2: screens and the hotel profile. Step 3: self-assessment questions.
// Step 4: results screen (the scoring itself is in scoring.js).
// Step 7 (1 Dec 2026): usability and accessibility fixes UX1-UX5 from the heuristic evaluation (T15, D30).

// "state" remembers the user's answers while the page is open.
// It lives only in memory: closing the tab forgets it (privacy by design).
const state = {
  profile: {},         // e.g. { cards: "Yes", guestWifi: "No" }
  answers: {},         // e.g. { C01: "Partly", C02: "No" }
  questionIndex: 0     // which self-assessment question is on screen
};

const ANSWER_OPTIONS = ["No", "Partly", "Yes"];

// ---------- Screens ----------

// Show one screen and hide the others (single-page app).
function showScreen(screenId) {
  document.querySelectorAll(".screen").forEach(screen => {
    screen.hidden = (screen.id !== screenId);
  });
  window.scrollTo(0, 0);
}

// ---------- Step 2: hotel profile ----------

// A profile question is only asked if its "askIf" question was answered Yes.
function isAsked(question) {
  return !question.askIf || state.profile[question.askIf] === "Yes";
}

// The answer that counts. A question that is not asked counts as "No"
// (e.g. no staff means no staff phones).
function profileAnswer(question) {
  return isAsked(question) ? state.profile[question.id] : "No";
}

// Controls that apply to this hotel: every control not hidden by a "No".
function applicableControls() {
  const hidden = new Set();
  PROFILE_QUESTIONS.forEach(question => {
    if (profileAnswer(question) === "No") {
      question.hides.forEach(id => hidden.add(id));
    }
  });
  return CONTROLS.filter(control => !hidden.has(control.id));
}

// Make a row of answer buttons. "onChoose" runs when one is clicked.
// createElement + textContent (not innerHTML) is the safe way to put text on a page.
function answerButtons(choices, selected, onChoose) {
  const row = document.createElement("div");
  row.className = "options";
  choices.forEach(choice => {
    const button = document.createElement("button");
    button.className = "option";
    button.textContent = choice;
    if (selected === choice) button.classList.add("selected");
    // Fix UX4 (accessibility): colour alone does not tell a screen reader which
    // answer is chosen. aria-pressed marks the button as a toggle that is on or off.
    button.setAttribute("aria-pressed", selected === choice ? "true" : "false");
    button.addEventListener("click", () => onChoose(choice));
    row.appendChild(button);
  });
  return row;
}

// Draw the profile questions with Yes / No buttons.
function renderProfile() {
  const box = document.getElementById("profileQuestions");
  box.replaceChildren();                       // clear old content

  PROFILE_QUESTIONS.filter(isAsked).forEach(question => {
    const card = document.createElement("div");
    card.className = "question";

    const text = document.createElement("p");
    text.textContent = question.text;
    card.appendChild(text);

    card.appendChild(answerButtons(["Yes", "No"], state.profile[question.id], choice => {
      state.profile[question.id] = choice;
      renderProfile();                         // redraw: may show or hide follow-up questions
    }));
    box.appendChild(card);
  });

  // "Next" only works when every question on screen has an answer.
  const allAnswered = PROFILE_QUESTIONS.filter(isAsked).every(q => state.profile[q.id]);
  document.getElementById("profileNextBtn").disabled = !allAnswered;
}

// ---------- Step 3: self-assessment ----------

// Draw the current question: progress, tier, question text, answer buttons, standards.
function renderQuestion() {
  const list = applicableControls();
  const control = list[state.questionIndex];
  const number = state.questionIndex + 1;

  // Progress bar and "Question 3 of 22"
  document.getElementById("progressBar").style.width = (number / list.length * 100) + "%";
  document.getElementById("progressText").textContent = "Question " + number + " of " + list.length;

  const card = document.getElementById("questionCard");
  card.replaceChildren();

  const tag = document.createElement("span");
  tag.className = "tag " + control.tier;
  tag.textContent = control.tier;
  card.appendChild(tag);

  const text = document.createElement("p");
  text.textContent = control.question;
  card.appendChild(text);

  card.appendChild(answerButtons(ANSWER_OPTIONS, state.answers[control.id], choice => {
    state.answers[control.id] = choice;
    renderQuestion();                          // redraw to show the chosen answer
  }));

  // Fix UX2: say what "Partly" means, so owners answer multi-part questions consistently.
  card.appendChild(el("p", "hint",
    "Partly = some of this is in place, or only on some devices or accounts."));

  // Traceability: every question shows where it comes from (criterion C2).
  const refs = document.createElement("p");
  refs.className = "refs";
  refs.textContent = control.id + " · NIST CSF " + control.refs.csf +
    " · Cyber Essentials: " + control.refs.ce + " · PCI DSS: " + control.refs.pci;
  card.appendChild(refs);

  // On the last question, "Next" becomes "See results".
  document.getElementById("questionNextBtn").textContent =
    (number === list.length) ? "See results" : "Next";
}

function startAssessment() {
  state.questionIndex = 0;
  renderQuestion();
  showScreen("assessment");
}

function nextQuestion() {
  const list = applicableControls();
  if (state.questionIndex < list.length - 1) {
    state.questionIndex++;
    renderQuestion();
  } else {
    showResults();
  }
}

function previousQuestion() {
  if (state.questionIndex > 0) {
    state.questionIndex--;
    renderQuestion();
  } else {
    showScreen("profile");                     // back from question 1 goes to the profile
  }
}

// ---------- Step 4: results ----------

// Small helper: make an element with a class and some text.
function el(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

// One row of a score table: name, a bar, and "47% (18/38)".
function scoreRow(name, score, note) {
  const row = el("div", "score-row");
  row.appendChild(el("span", "score-name", name));
  const bar = el("div", "score-bar");
  const fill = el("div", "score-fill");
  fill.style.width = (score.percent || 0) + "%";
  bar.appendChild(fill);
  row.appendChild(bar);
  row.appendChild(el("span", "score-value",
    score.percent === null ? "n/a" : score.percent + "% (" + score.earned + "/" + score.max + ")" + (note || "")));
  return row;
}

// Draw the results from the scoring functions. The maths happens in scoring.js;
// this function only displays what assess() returns (logic separate from display).
function showResults() {
  const result = assess(applicableControls(), state.answers);

  // Hotel level
  document.getElementById("levelValue").textContent = result.level;

  // Fix UX5: date the results, so a printed or saved copy shows when the check was done
  // (the tool advises a review in 12 months). en-GB gives "1 December 2026".
  document.getElementById("checkedDate").textContent = "Checked on " +
    new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  // Warning for unanswered questions (test FT06)
  const warning = document.getElementById("unansweredWarning");
  warning.hidden = result.unanswered.length === 0;
  warning.textContent = result.unanswered.length + " question(s) not answered (" +
    result.unanswered.join(", ") + "). They are counted as No.";

  // Tier scores
  const tierBox = document.getElementById("tierScores");
  tierBox.replaceChildren();
  TIERS.forEach(tier => {
    const score = result.tiers[tier];
    tierBox.appendChild(scoreRow(tier, score, score.achieved ? " ✓ achieved" : ""));
  });

  // NIST CSF Function scores
  const functionBox = document.getElementById("functionScores");
  functionBox.replaceChildren();
  Object.keys(FUNCTION_NAMES).forEach(code => {
    functionBox.appendChild(scoreRow(FUNCTION_NAMES[code], result.functions[code]));
  });

  // Prioritised action list
  const actionBox = document.getElementById("actionList");
  actionBox.replaceChildren();
  if (result.actions.length === 0) {
    actionBox.appendChild(el("p", "note", "No actions: every applicable control is in place. Review your answers again in 12 months."));
  }
  result.actions.forEach((control, index) => {
    const answer = state.answers[control.id];
    const item = el("li", "action");
    const head = el("p", "action-head");
    head.appendChild(el("span", "tag " + control.tier, control.tier));
    head.appendChild(el("span", "answer-badge " + (answer || "No"), answer || "Not answered"));
    item.appendChild(head);
    item.appendChild(el("p", "action-text", (index + 1) + ". " + control.action));
    item.appendChild(el("p", "small", "Why: reduces " +
      control.threats.map(id => THREATS[id].name.charAt(0).toLowerCase() + THREATS[id].name.slice(1)).join("; ") +
      " (priority " + controlPriority(control) + ")."));
    item.appendChild(el("p", "refs", control.id + " · NIST CSF " + control.refs.csf +
      " · Cyber Essentials: " + control.refs.ce + " · PCI DSS: " + control.refs.pci));
    actionBox.appendChild(item);
  });

  showScreen("results");
}

// ---------- Connect the buttons ----------
document.getElementById("startBtn").addEventListener("click", () => {
  renderProfile();
  showScreen("profile");
});
document.getElementById("profileBackBtn").addEventListener("click", () => showScreen("welcome"));
document.getElementById("profileNextBtn").addEventListener("click", startAssessment);
document.getElementById("questionBackBtn").addEventListener("click", previousQuestion);
document.getElementById("questionNextBtn").addEventListener("click", nextQuestion);
document.getElementById("resultsBackBtn").addEventListener("click", () => {
  state.questionIndex = applicableControls().length - 1;
  renderQuestion();
  showScreen("assessment");
});
document.getElementById("printBtn").addEventListener("click", () => window.print());
document.getElementById("restartBtn").addEventListener("click", () => {
  // Fix UX1 (error prevention): one tap used to wipe every answer with no undo.
  // confirm() asks first; Cancel returns false and nothing is cleared.
  if (!confirm("This clears all your answers. Start again?")) return;
  state.profile = {};                          // forget everything (privacy by design)
  state.answers = {};
  state.questionIndex = 0;
  showScreen("welcome");
});
