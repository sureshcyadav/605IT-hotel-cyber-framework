// app.js - the tool's logic.
// Step 2: screens and the hotel profile. Step 3: self-assessment questions.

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

// Temporary results for Step 3: shows how many questions were answered.
// Unanswered questions will count as "No" in Step 4 (scoring rule D22).
function showResults() {
  const list = applicableControls();
  const answered = list.filter(control => state.answers[control.id]).length;
  document.getElementById("resultsSummary").textContent =
    "You answered " + answered + " of " + list.length + " questions." +
    (answered < list.length ? " " + (list.length - answered) + " unanswered will count as No." : "");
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
