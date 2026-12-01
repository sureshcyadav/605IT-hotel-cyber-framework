# Hotel Cyber Check: a Cyber Security Framework and Self-Assessment Tool for Small Independent Hotels

**605IT Individual Computing Project** · BSc Computing Science · Coventry University · 2026/27
**Author:** Suresh Chandra Yadav · **Supervisor:** Mr Hossam Youssef

**▶ Try the tool live:** https://sureshcyadav.github.io/605IT-hotel-cyber-framework/src/hotel-cyber-check/

> **Status (1 Dec 2026):** tool complete (feature freeze 29 Nov) and published on GitHub Pages. Functional tests passed (23 of 23 checks). Attack-scenario evaluation complete (41 of 41 checks): the Basic tier interrupts 5 of 6 documented attack paths. Cyber Essentials gap analysis complete: 27 of 30 requirements covered (90%) after rewording 7 Basic questions. Heuristic evaluation complete: 9 usability problems found, the 5 rated minor or major fixed in the screen code only (no change to the framework or scoring). Next: baseline comparison, then the report write-up.

---

## About the project

Small independent hotels hold three things attackers want: card payments, guest personal data and access to online booking channels. Most have no IT or security staff. Established standards such as the NIST CSF (Cybersecurity Framework) 2.0 describe *what* to achieve, but not *which* steps a small business should take first, so the hardest decision is left to an owner with no technical background.

This project translates recognised standards into a short, prioritised framework for small hotels, and delivers it through a browser-based self-assessment tool. The owner answers plain-English questions. The tool scores the hotel against the six NIST CSF Functions and gives an ordered action list, in which every action is traceable to a recognised standard.

The project follows the Design Science Research Methodology (Peffers et al., 2007): build an artefact, then evaluate it.

## Aim and objectives

**Aim:** to design, develop and evaluate a proportionate cyber security framework, supported by a browser-based self-assessment tool, that helps small independent hotels identify and reduce their most significant cyber security risks.

**Objectives**

1. Critically review established frameworks and standards (NIST CSF 2.0, ISO/IEC 27001, Cyber Essentials and PCI DSS, the Payment Card Industry Data Security Standard) and research on why small businesses find them difficult to adopt.
2. Identify and prioritise the main cyber threats facing small hospitality businesses, using published research and incident reports, by scoring each threat on likelihood and impact.
3. Design a tiered framework (Basic, Intermediate, Advanced) that maps each prioritised threat to low-cost controls traceable to recognised standards, and implement it as a client-side web tool that scores a hotel's current practice and produces a prioritised action list.
4. Evaluate the framework and tool through walkthroughs of documented hotel attack scenarios, a gap analysis against Cyber Essentials, and functional testing.

**Research question:** how can established cyber security standards be adapted into a short, prioritised framework that a small hotel without IT staff can apply, and how far do its basic controls interrupt documented attacks on hotels?

## What the tool does

1. **Hotel profile:** 5 yes/no questions (card payments, card machine, guest Wi-Fi, staff, staff phones). Controls that do not apply are hidden, so a hotel that takes no cards is never asked about card handling.
2. **Self-assessment:** up to 28 questions, one at a time, each answered **No / Partly / Yes**, with a progress bar and the standards behind each question.
3. **Results:**
   - a score for each NIST CSF Function (Govern, Identify, Protect, Detect, Respond, Recover) and each tier
   - a **hotel level**: the highest tier reached with every lower tier complete, so a hotel cannot look "Advanced" while its basics are missing
   - a **prioritised action list**, ordered by tier, then by the risk score of the threats each action reduces
   - print or save as PDF

**The framework in numbers:** 10 threats scored by likelihood × impact; 28 controls (15 Basic, 8 Intermediate, 5 Advanced). Each control is mapped to NIST CSF 2.0, Cyber Essentials and PCI DSS v4.0.1 where relevant.

**Privacy by design:** the tool runs entirely in the browser. It makes no network requests and stores nothing (no cookies, no local storage). Answers exist only while the tab is open.

## How to run the tool

No installation or account is needed.

**Option 0: use the live version**

Open https://sureshcyadav.github.io/605IT-hotel-cyber-framework/src/hotel-cyber-check/ in any modern browser, on a computer or phone. The site is served over HTTPS by GitHub Pages. It is a static site: the browser downloads the files and does all the work, so answers still never leave the device.

**Option 1: open the file (works offline)**
1. Download or clone this repository.
2. Open `src/hotel-cyber-check/index.html` in a modern browser (Chrome, Edge or Firefox).

**Option 2: clone with Git**
```bash
git clone https://github.com/sureshcyadav/605IT-hotel-cyber-framework.git
cd 605IT-hotel-cyber-framework
```
Then open `src/hotel-cyber-check/index.html` as in Option 1.

## How to run the tests

The tests need [Node.js](https://nodejs.org/) (version 18 or later) and no other packages. Run them from the project folder:

```bash
node tests/oracle-test.js
node tests/scenario-test.js
```

| Test file | What it checks | Expected result |
| --- | --- | --- |
| `tests/oracle-test.js` | **Verification:** does the scoring match results worked out by hand *before* coding, for 4 fictional hotels (H1 nothing in place, H2 everything in place, H3 a typical small hotel, H4 no cards, Wi-Fi or staff)? | `23 passed, 0 failed` |
| `tests/scenario-test.js` | **Validation:** do the Basic-tier controls break real attack paths? Six attack chains are traced link by link, each control is marked as preventing, detecting or limiting a step, and the test checks that hotel H1 is given every control that breaks each chain. | `41 passed, 0 failed` and `Basic tier interrupts 5 of 6 attack paths` |

Both tests load the same `data.js` and `scoring.js` as the browser, so they test the real tool and not a copy.

## Evaluation results so far

| Test | Attack path | Outcome |
| --- | --- | --- |
| T01 | Phishing → stolen booking-site (OTA, online travel agency) password → fake payment requests to guests | Interrupted (defence in depth) |
| T02 | Card numbers written down or emailed → stolen | Interrupted (defence in depth) |
| T03 | Ransomware on the reception PC → bookings unavailable | Interrupted (defence in depth) |
| T05 | Breach at a supplier (booking engine, cloud provider) → guest data exposed | **Partly interrupted:** the attack happens inside the supplier, so no hotel control can prevent it, only detect, respond and recover |
| T12 | Lost/stolen laptop or unlocked reception PC | Interrupted (defence in depth) |
| T13 | Shared or reused password (including a former staff member) | Interrupted (defence in depth) |

**Cyber Essentials gap analysis (T04):** all 30 requirements of the five Cyber Essentials v3.3 controls were mapped against the framework, using verdict rules fixed in advance (D28). Before the fix: 15 Covered, 11 Partly, 4 Gap. Seven Basic questions were then reworded so the owner is asked about every requirement (D29), with no new controls and no change to the scoring. After: 27 of 30 Covered (90%), 1 Partly and 2 Gaps, which are reported as limitations. The functional and scenario tests were re-run with the same results.

**Heuristic evaluation (T15):** the screens were checked against Nielsen's 10 usability heuristics and WCAG (Web Content Accessibility Guidelines) 2.2, and each problem was rated on Nielsen's 0–4 severity scale. 9 problems were found (none rated 4). The 5 rated 2 or 3 were fixed in the screen code only (D30): a confirmation before "Start again", a hint explaining "Partly", a visible keyboard focus outline, `aria-pressed` so screen readers know which answer is chosen, and a date on the printed results. Re-test (T16): all 5 checks passed and both test scripts gave the same results. Full write-up: [`docs/heuristic-evaluation.md`](docs/heuristic-evaluation.md).

The outcome rules were fixed before the results were looked at, to avoid confirmation bias. Full results, with evidence, are in the project's Testing Log.

## Repository structure

```
605IT-hotel-cyber-framework/
├── src/hotel-cyber-check/
│   ├── index.html     The four screens: welcome, hotel profile, questions, results
│   ├── styles.css     Layout and styling (mobile-first, print-friendly)
│   ├── data.js        The framework as data: threats, profile questions, 28 controls
│   ├── scoring.js     Scoring rules as pure functions (no screen code)
│   └── app.js         Screen logic: shows questions, records answers, draws results
├── tests/
│   ├── oracle-test.js     Functional tests against hand-worked expected results
│   └── scenario-test.js   Attack-scenario evaluation
├── evidence/          Screenshots used in the report
└── docs/              Framework documents and design notes (heuristic-evaluation.md)
```

## Key design decisions

The full reasons are in the project's Decision Log.

- **Framework as data, tool as engine.** All threats and controls live in `data.js`, so the framework can be reviewed or changed without touching the code (D23). A `.js` file is used instead of `.json` because browsers block `fetch()` of local files, and the tool must work when `index.html` is simply double-clicked.
- **Scoring kept apart from display.** `scoring.js` contains only pure functions (data in, result out), so the scoring rules can be tested on their own, without a browser (D22).
- **Simple, explainable scoring.** No = 0, Partly = 1, Yes = 2. An unanswered question counts as No, which is the safe assumption (D22).
- **Tiers by rule, not by judgement.** Cyber Essentials, PCI DSS card basics and the ICO (Information Commissioner's Office) 72-hour breach duty set the Basic tier. Other controls take the risk band of the threats they reduce, and move up a tier if they need cost or specialist help (D17).
- **Expected results written before coding.** This avoids bias in testing (D16), and the same principle applies to the scenario outcome rules (D27).

## Limitations

- The tool has not been tested with real hotels, so its usability and real-world effectiveness are not measured. This is planned as future work; the project is desk-based by ethics approval.
- The heuristic evaluation had one evaluator, who is also the developer; Nielsen advises about three. Keyboard and screen-reader focus is not moved when the screen changes (UX7, future work), and some questions ask about more than one thing (UX6).
- Threat scores reflect one assessor's judgement. A ±1 sensitivity check shows that 8 of 10 risk bands could change, which affects the order of actions.
- A self-assessment depends on honest, accurate answers, and it is not a certification.
- Supplier (third-party) breaches can only be detected and recovered from, not prevented, by a small hotel (T05).
- Three Cyber Essentials requirements are not fully covered by the owner questions (F4 partly; F5 and F6 not covered), so passing the tool's Basic tier does not mean a hotel would pass Cyber Essentials (T04).

## Academic integrity and AI use

All AI use in this project is recorded in my AI Use Log and declared in the AI Use Statement of my report.

## Ethics and professional practice

- Ethics approval: Coventry University, project P197770, approved as Low Risk on 24 Nov 2026.
- Desk-based project: secondary data only, no human participants and no personal data. The tool is tested with fictional hotel data.
- Professional code: BCS Code of Conduct.

## Main references

- National Institute of Standards and Technology. (2024). *The NIST Cybersecurity Framework (CSF) 2.0* (NIST CSWP 29). https://doi.org/10.6028/NIST.CSWP.29
- National Cyber Security Centre. (2026). *Cyber Essentials: Requirements for IT infrastructure* (Version 3.3).
- PCI Security Standards Council. (2024). *Payment Card Industry Data Security Standard* (Version 4.0.1).
- Peffers, K., Tuunanen, T., Rothenberger, M. A., & Chatterjee, S. (2007). A design science research methodology for information systems research. *Journal of Management Information Systems, 24*(3), 45–77.

The full APA 7 reference list is in the project report.
