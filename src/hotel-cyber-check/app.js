// app.js - the tool's logic. Step 2: screens and the hotel profile.

// "state" remembers the user's answers while the page is open.
// It lives only in memory: closing the tab forgets it (privacy by design).
const state = {
  profile: {}          // e.g. { cards: "Yes", guestWifi: "No" }
};

// Show one screen and hide the others.
function showScreen(screenId) {
  document.querySelectorAll(".screen").forEach(screen => {
    screen.hidden = (screen.id !== screenId);
  });
  window.scrollTo(0, 0);
}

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

// Draw the profile questions with Yes / No buttons.
// createElement + textContent (not innerHTML) is the safe way to put text on a page.
function renderProfile() {
  const box = document.getElementById("profileQuestions");
  box.replaceChildren();                       // clear old content

  PROFILE_QUESTIONS.filter(isAsked).forEach(question => {
    const card = document.createElement("div");
    card.className = "question";

    const text = document.createElement("p");
    text.textContent = question.text;
    card.appendChild(text);

    const options = document.createElement("div");
    options.className = "options";
    ["Yes", "No"].forEach(choice => {
      const button = document.createElement("button");
      button.className = "option";
      button.textContent = choice;
      if (state.profile[question.id] === choice) button.classList.add("selected");
      button.addEventListener("click", () => {
        state.profile[question.id] = choice;
        renderProfile();                       // redraw: may show or hide follow-up questions
      });
      options.appendChild(button);
    });
    card.appendChild(options);
    box.appendChild(card);
  });

  // "Next" only works when every question on screen has an answer.
  const allAnswered = PROFILE_QUESTIONS.filter(isAsked).every(q => state.profile[q.id]);
  document.getElementById("profileNextBtn").disabled = !allAnswered;
}

// Temporary summary for Step 2: proves the filtering works.
function showAssessment() {
  const applicable = applicableControls();
  const hiddenIds = CONTROLS.filter(c => !applicable.includes(c)).map(c => c.id);
  document.getElementById("applicableSummary").textContent =
    applicable.length + " of " + CONTROLS.length + " questions apply to your hotel." +
    (hiddenIds.length ? " Hidden: " + hiddenIds.join(", ") + "." : "");
  showScreen("assessment");
}

// Connect the buttons to the functions above.
document.getElementById("startBtn").addEventListener("click", () => {
  renderProfile();
  showScreen("profile");
});
document.getElementById("profileBackBtn").addEventListener("click", () => showScreen("welcome"));
document.getElementById("profileNextBtn").addEventListener("click", showAssessment);
document.getElementById("assessmentBackBtn").addEventListener("click", () => showScreen("profile"));
