# Heuristic evaluation of Hotel Cyber Check (T15)

**Date:** 1 December 2026 · **Tool version:** after feature freeze (29 Nov 2026) · **Decision:** D30 · **Testing Log:** T15 (evaluation), T16 (re-test after fixes)

## Why a heuristic evaluation

The tool has not been tested with real hotel owners: the project is desk-based under its ethics approval (P197770, no human participants). A heuristic evaluation is an expert inspection that needs no participants. The evaluator checks each screen against Nielsen's 10 usability heuristics (Nielsen, 1994a) and rates every problem found on Nielsen's 0–4 severity scale (Nielsen, 1994b). Accessibility was checked against WCAG (Web Content Accessibility Guidelines) 2.2 (W3C, 2024).

**Severity scale (Nielsen, 1994b):** 0 = not a usability problem; 1 = cosmetic, fix only if time allows; 2 = minor, low priority; 3 = major, high priority; 4 = catastrophe, must fix before release.

**Rule set before any fix was made:** fix every problem rated 2 or above **only if** the fix touches the screen code (`app.js`, `styles.css`, `index.html`) and not the framework or scoring (`data.js`, `scoring.js`). This respects the feature freeze (D18): the framework and the tested scoring stay unchanged. Everything else is reported as a limitation.

## Method

1. Read the screen code (`index.html`, `styles.css`, `app.js`) and ran the tool in a Chromium browser at phone width (420 px) and laptop width (800 px), with all profile questions answered Yes (all 28 questions shown).
2. Walked through all four screens (welcome, profile, questions, results) with the mouse, and checked keyboard focus with Tab and Shift+Tab.
3. Checked each screen against the 10 heuristics and the WCAG 2.2 criteria named in the table, and rated each problem.

## Findings

| ID | Screen | Problem | Heuristic / WCAG 2.2 | Severity | Action |
| --- | --- | --- | --- | --- | --- |
| UX1 | Results | "Start again" wiped every answer with one tap and no undo | 3 User control and freedom; 5 Error prevention | 3 Major | **Fixed:** confirmation dialog; Cancel keeps all answers |
| UX2 | Questions | No explanation of "Partly". Several questions ask about more than one thing (e.g. C03), so owners may answer the same situation differently | 6 Recognition rather than recall; 10 Help and documentation | 2 Minor | **Fixed:** one-line hint under the answer buttons |
| UX3 | All | No visible keyboard focus: a keyboard user cannot see which button is selected | 4 Consistency and standards; WCAG 2.4.7 Focus Visible (Level AA) | 3 Major | **Fixed:** orange outline with `:focus-visible` |
| UX4 | Profile, questions | The chosen answer was shown by colour only, so a screen reader could not tell which answer was selected | 1 Visibility of system status; WCAG 4.1.2 Name, Role, Value (Level A) | 3 Major | **Fixed:** `aria-pressed="true/false"` on every answer button |
| UX5 | Results (print) | Printed or saved results were not dated, although the tool advises a review in 12 months | 10 Help and documentation | 2 Minor | **Fixed:** "Checked on [date]" under the results title |
| UX6 | Questions | Some questions ask about two or three things at once (a side effect of the D29 rewording) | 2 Match between system and the real world | 2 Minor | **Limitation:** changing the questions would change the framework after the freeze; the UX2 hint reduces the effect |
| UX7 | All | When the screen changes, keyboard and screen-reader focus is not moved to the new heading | 1 Visibility of system status | 2 Minor | **Future work:** needs focus management for every screen change, which is a larger change |
| UX8 | Questions, results | The standards line (e.g. "NIST CSF PR.AA") uses abbreviations an owner may not know | 2 Match between system and the real world | 1 Cosmetic | **Kept:** it gives the traceability required by criterion C2 |
| UX9 | Results | The unanswered-question warning lists control IDs (e.g. C04), not the question text | 9 Help users recognise, diagnose and recover from errors | 1 Cosmetic | **Kept:** the owner can go back with "Back to questions" |

**Strengths found:** one question per screen with a progress bar and "Question n of N" (heuristics 1 and 8); answers kept when going back (3, 6); questions that do not apply are hidden by the profile (8); plain English; same answer buttons on every screen (4); unanswered questions are flagged and counted as No, the safe assumption (5, 9).

**Result:** 9 problems; 5 fixed (UX1–UX5, all rated 2 or 3), 2 reported as limitations or future work, 2 cosmetic and kept on purpose. No problem was rated 4.

## Re-test after the fixes (T16)

| Check | Expected | Result |
| --- | --- | --- |
| `node tests/oracle-test.js` (regression) | 23 passed, 0 failed | 23 passed, 0 failed |
| `node tests/scenario-test.js` (regression) | 41 passed, 0 failed; 5 of 6 paths interrupted | 41 passed, 0 failed; 5 of 6 |
| UX1 "Start again" → Cancel | Results and answers stay | Pass |
| UX1 "Start again" → OK | Welcome screen; profile answers cleared | Pass |
| UX2 Partly hint | Shown under the answer buttons on every question | Pass |
| UX3 Tab to an answer button | 3 px orange outline visible | Pass |
| UX4 Choose "Partly" | Partly `aria-pressed="true"`, No and Yes `"false"` | Pass |
| UX5 Results and print view | "Checked on 1 December 2026" | Pass |
| Browser console | No JavaScript errors | Pass (none) |

Evidence: `evidence/step7-ux-fixes-question.png` (hint, selected answer, focus outline) and `evidence/step7-ux-fixes-results-date.png` (print view with date).

## Limitations of this evaluation

- **One evaluator.** Nielsen (1994b) advises that one evaluator's severity ratings are not reliable and that about three evaluators are needed. The ratings here are one person's judgement, and the evaluator is also the developer, so some problems may be missed.
- A heuristic evaluation predicts usability problems; it does not measure whether real hotel owners can complete the check. Testing with owners remains future work.
- Accessibility was checked only for the criteria listed, with automated checks of the page and keyboard use, not with a real screen reader.

## References

Nielsen, J. (1994a). Enhancing the explanatory power of usability heuristics. In *Proceedings of the SIGCHI Conference on Human Factors in Computing Systems* (pp. 152–158). ACM. https://doi.org/10.1145/191666.191729

Nielsen, J. (1994b, November 1). *Severity ratings for usability problems*. Nielsen Norman Group. https://www.nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/

W3C. (2024). *Web Content Accessibility Guidelines (WCAG) 2.2* (W3C Recommendation, 12 December 2024). https://www.w3.org/TR/WCAG22/
