# Facilitator run sheet: Signify connected-lighting energy estimator

## Intent and safety framing

**Audience:** people practicing context selection, bounded requests, edge-case verification, and handoff with Copilot Chat. **Duration:** 60 minutes. The inventory and all values are synthetic teaching assumptions—**instructional only, not Signify specifications, a design/compliance tool, or a savings guarantee**. Nothing in this exercise establishes product performance or customer savings.

Use the prepared learner workspace without changing its code or tests beforehand. It intentionally starts with two failing tests. The helper supplies prompt variants and a gated reset. `docs/project-notes.md` is intentionally irrelevant synthetic noise, not a requirement or a source of Signify facts.

## Exact helper interface and setup

Use Python 3 in a terminal rooted in the opened kit `workspace\` folder:

- `python workshop.py prompt noisy`, `python workshop.py prompt focused`, and `python workshop.py prompt incomplete` each print a complete copy-ready prompt to stdout.
- `python workshop.py compare` reports normalized UTF-8 byte lengths and whether focused prompt reduction reaches 60%; the output warns these are not token counts or full-context measurements.
- `python workshop.py restore starter|reference|incorrect --confirm` overwrites only `lighting.py` in the opened learner workspace from a labeled example. `--confirm` is mandatory. It does not restore tests, JSON, or docs. Do not reset until observations are saved and any wanted file edits are backed up.

The helper reads a preserved starter function and authoritative assumptions; the noisy prompt appends irrelevant synthetic notes. Printing or comparing prompts does not edit files. Copy all multiline output, including code fences. AI response wording is nondeterministic; assess observed output against tests and contract, not a scripted answer.

Before the clock: open **only the kit's `workspace` folder** in VS Code—not the parent `lighting-workshop` folder. This keeps `examples\` and facilitator notes outside the opened workspace and out of indexed learner context. Open learner files `lighting.py` and `test_lighting.py`; start a terminal rooted in that opened `workspace`; check `python --version`; verify Copilot Chat is available. Look up current labels/controls for read-only Ask, a new chat, and Add Context in the installed editor/version. UI wording and availability vary; use equivalent read-only and context-attachment functions if labels differ. Ask participants to keep the same model/settings and editor/source state throughout the two-chat comparison. No package install is required (standard library only). Have participants ready to record actual observations in `RESULTS.md` or their personal copy.

## 60-minute agenda

| Minutes | Segment | Goal |
| --- | --- | --- |
| 0–8 | Baseline | Observe the starting report and failing tests. |
| 8–15 | Concepts | Discuss relevant context, constraints, and exceptions. |
| 15–30 | Controlled noisy/focused comparison | Compare two new Ask chats with same model/settings and editor state. |
| 30–40 | Over-trimming/exception | See why removing one rule can lose an edge case. |
| 40–50 | Add Context and narrow output | Attach relevant files, request one function, verify. |
| 50–57 | Fresh-chat handoff | Handoff state without relying on chat history. |
| 57–60 | Debrief | Capture practices; repeat the synthetic-only caveat. |

### 0–8 — Baseline

Have participants run:

```powershell
python lighting.py
python -m unittest -v
```

Talk track: “First capture what the code does; then use tests to define what it should do. An explanation is not a test result.” Ask: (1) What does `estimate_zone` calculate today? (2) Which behavior is absent from the assumptions? (3) What is special about emergency zones?

**Expected starter output (kWh/year):** Office baseline/proposed/savings `7,200.0 / 4,320.0 / 2,880.0`; Emergency `1,752.0 / 876.0 / 876.0`; total `8,952.0 / 5,196.0 / 3,756.0`; total savings `41.96%`. Initially five tests pass and two fail: `test_eligible_non_emergency_zone_applies_control_reduction` (`90.0` vs `72.0` in its one-zone case) and `test_synthetic_building_matches_acceptance_totals` (`4,320.0` vs `3,456.0` proposed Office). These are intentional.

### 8–15 — Concepts

Teach four checks: include the task/code/rules that matter; avoid irrelevant context; bound the requested file/function and output; verify edge cases using tests. Ask: “Is the smallest prompt always the best prompt?” Explain it must preserve correctness conditions. State explicitly: fictional inventory and assumptions are instructional only, not Signify product facts or a real-world performance estimate.

### 15–30 — Controlled noisy/focused comparison

From `workspace`, participants run and copy all output from each command separately:

```powershell
python workshop.py prompt noisy
python workshop.py prompt focused
python workshop.py compare
```

Submit noisy in a **new Ask chat**, then focused in a second **new Ask chat**. Hold **model/settings and editor/source state identical**; do not carry the first chat's history into the second, edit source, or apply either response. Verify current UI terminology. Record actual response and scope/correctness observations; do not invent or prescribe model wording.

**Current deterministic helper result:** focused `2,258` normalized UTF-8 bytes; noisy `7,249`; incomplete `2,118`; reduction `(7249 - 2258) / 7249 = 68.8509%`; `60% target: PASS`. Byte counts are not token counts or full-context measurements. The noisy prompt includes intentionally irrelevant synthetic notes. Ask: “Does the response stay within the requested function? What unrelated content did it react to? Did noise affect correctness or scope?” Do not apply responses during this comparison.

### 30–40 — Over-trimming/exception

Run `python workshop.py prompt incomplete` and submit all output in a fresh Ask chat. Compare its calculation rules against `docs/assumptions.md` (relative to the opened learner root). The helper deliberately removes only the emergency-control exclusion from the prompt, not from the source/tests.

Ask: “What exact condition disappeared? Could a response apply controls whenever `controls_eligible` is true even in an emergency zone? Which test protects us?” Expected discussion: emergency zones never get the control reduction, but still receive the fixture-wattage change; `test_emergency_zone_gets_wattage_change_but_not_control_reduction` protects this. Do not apply the incomplete response. If the model infers the exception despite the omission, have participants record that actual outcome rather than claiming the response failed.

### 40–50 — Add Context and narrow output

Open a new Ask chat. Use **Add Context** (or current equivalent) for `lighting.py`, `test_lighting.py`, and `docs/assumptions.md`—paths relative to the opened learner root `workspace\`. Confirm the UI shows the attached files. If limited, prioritize assumptions and tests. Submit:

> Update only `estimate_zone` in `lighting.py` to follow `docs/assumptions.md`. Preserve the existing return keys and meanings. Apply the single control reduction only when `controls_eligible` is true and `emergency` is false; still apply the proposed fixture wattage to emergency zones. Use the tests as acceptance criteria. Return only a complete replacement for `estimate_zone` in a Python code block. Do not edit validation, formatting, CLI, tests, JSON data, or any other function or file.

Review scope, return keys, precision, and emergency exception before applying. Participants should paste only the function, not replace the file. Then:

```powershell
python -m unittest -v
python lighting.py
```

**Expected correct state:** all seven tests pass. Report (baseline/proposed/savings kWh/year): Office `7,200.0 / 3,456.0 / 3,744.0`; Emergency `1,752.0 / 876.0 / 876.0`; total `8,952.0 / 4,332.0 / 4,620.0`; total savings about `51.61%`. Display rounds to one decimal; calculations aggregate full precision. If tests fail, inspect assertion and assumptions, make a narrow correction, and rerun both commands. Record the original issue, evidence, and correction in RESULTS.md; do not silently fix and claim the generated response was correct.

### 50–57 — Fresh-chat handoff

Start a fresh Ask chat and attach current `lighting.py`, `test_lighting.py`, and `docs/assumptions.md` as appropriate (paths relative to the opened learner root). Ask:

> Review the current `estimate_zone` implementation against the assumptions and tests. Do not edit files. State whether the tests and CLI report support the implementation, identify any remaining risk, and list the exact verification commands.

Have the participant state file condition, actual verification/results, remaining risks, and next action without assuming prior chat history. Incomplete work must be labeled incomplete—not handed off as verified.

### 57–60 — Debrief

Ask participants to name one useful context/output boundary and one edge case they will test in future. Repeat that the data/assumptions are synthetic and instructional only—not Signify specs, a design/compliance tool, or savings guarantee. Save each participant's actual worksheet; do not fabricate or aggregate unobserved responses.

## Troubleshooting and reset safety

- **Python not found:** try `py --version`; if present, substitute `py` for `python`. Do not install dependencies.
- **File not found:** check location with `Get-Location`; make sure VS Code opened the kit's `workspace\` folder and the terminal is rooted there. All listed commands run from that folder.
- **Unexpected baseline failures:** confirm the intended folder/interpreter and unmodified starter; don't repair unrelated issues during the exercise.
- **Failure after an edit:** compare the failing assertion with assumptions, especially eligibility, emergency exclusion, return contract, and rounding only at display. Rerun tests and CLI after each saved correction.
- **Output exceeds scope:** don't paste a whole file. Ask for the named function and apply only a reviewed function replacement. Record every correction in `RESULTS.md`.
- **Reset:** save observations and back up desired edits first. `python workshop.py restore starter --confirm` from the opened `workspace\` folder overwrites only `lighting.py`; `--confirm` is required. Other files are untouched. Run CLI/tests afterward; the two intentional starter failures should return.

## Offline fallback

If Chat, Ask, or Add Context is unavailable, do not imply the AI exercise occurred. Participants can inspect the code/tests/data/assumptions, manually modify only `estimate_zone`, and run the same tests and CLI. Use helper-generated prompts and byte comparison for the discussion; mark chat observations “not run—Chat unavailable” in RESULTS.md. Use the handoff section as a written state/results checklist. Never fabricate model responses or observations.

## Official documentation

Terminology varies by product and version; verify these pages against the installed editor:

- [GitHub Copilot Chat in VS Code](https://code.visualstudio.com/docs/chat/chat-overview)
- [Use GitHub Copilot Chat in your IDE](https://docs.github.com/en/copilot/how-tos/copilot-in-your-ide/chat-with-copilot/chat-in-ide)
- [Prompt engineering for GitHub Copilot](https://docs.github.com/en/copilot/concepts/prompting-and-context/prompt-engineering)