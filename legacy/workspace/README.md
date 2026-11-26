# Participant guide: connected-lighting energy estimator

## Purpose and guardrails

This one-hour exercise uses Copilot Chat to understand and improve a small Python estimator. Its inventory and all inputs are synthetic teaching assumptions—**instructional only, not Signify specifications, a lighting-design or compliance tool, or a savings guarantee**. Do not use the figures in a customer proposal or engineering decision. The goal is to practice supplying relevant context, preserving edge cases, constraining output, and verifying results; tests, not confident prose, are the acceptance check.

## Set up

1. Open **only the kit's `workspace` folder** in VS Code—not the parent `lighting-workshop` folder. This keeps reference examples and facilitator notes outside the learner workspace and out of indexed learner context. Read this README from the opened workspace.
2. Open `lighting.py` and `test_lighting.py`. Open a terminal rooted in this `workspace` folder. Check Python with `python --version`; the project needs only the Python standard library.
3. Open Copilot Chat in read-only **Ask** mode. Verify the current terminology and controls in your editor/version; if it no longer says Ask, use the equivalent mode that responds without editing files.
4. Keep model/settings, editor version, open file/selection, and source state the same for both comparison runs. Do not edit or save `lighting.py` during the pair.

Input data is `data/building.json`; the calculation contract is `docs/assumptions.md`. Run every listed terminal command from the opened `workspace` folder.

## Baseline (8 minutes)

From the opened `workspace` folder, run:

```powershell
python lighting.py
python -m unittest -v
```

The starter intentionally omits the controls adjustment. Expected initial report (kWh/year): Office baseline `7,200.0`, proposed `4,320.0`, savings `2,880.0`; Emergency `1,752.0`, `876.0`, `876.0`; total `8,952.0`, `5,196.0`, `3,756.0`; total savings `41.96%`. Initially, two of seven tests fail: the eligible-office control calculation and synthetic acceptance totals. This is the intended starting condition.

Ask Chat, without requesting edits: “Explain what `estimate_zone` currently computes and identify the smallest behavior change required by `docs/assumptions.md`. Do not modify files. Which edge case should the tests protect?” Note whether the response identifies both control eligibility and emergency-zone exclusion. Do not treat the answer as a test result.

## Controlled noisy/focused comparison (15 minutes)

`workshop.py` prints complete, copy-ready prompts assembled from the preserved starter function, calculation rules, and a narrow output request. Run from the opened `workspace` folder, one at a time:

```powershell
python workshop.py prompt noisy
python workshop.py prompt focused
python workshop.py compare
```

Copy the *entire* `prompt noisy` output (including code fences) into a **new Ask chat** and submit it; note the actual response without applying it. Then open a second **new Ask chat**, keep editor/source state and model/settings unchanged, and submit all of the focused output. Fresh chats prevent history from the first run carrying into the second. Do not change settings or source between runs. Record actual responses, scope adherence, and concerns in your personal copy of the kit-root `RESULTS.md`; it is intentionally outside the opened learner workspace.

Current helper output: focused `2,258` bytes; noisy `7,249`; incomplete `2,118`; focused reduction `68.8509%`; `60% target: PASS`. These are normalized UTF-8 byte counts, **not token counts or a full-context measurement**. The noisy prompt appends unrelated synthetic notes, not project requirements. Both prompts ask for `estimate_zone` only and forbid changing other functions/files. Do not apply either response during the pair.

## Over-trimming / exception (10 minutes)

Run `python workshop.py prompt incomplete` and submit all output in a fresh Ask chat. Compare its rules against `docs/assumptions.md`. This prompt deliberately omits the explicit emergency-zone exclusion. Ask: “Could a response apply the control reduction to an emergency zone solely because `controls_eligible` is true?” Smaller is not better if it drops a correctness condition.

Do not apply this answer. The test `test_emergency_zone_gets_wattage_change_but_not_control_reduction` protects the exception: an emergency zone still gets the proposed fixture-wattage change, but never the controls reduction. Record what you actually observe and the test that catches the issue in `RESULTS.md`.

## Add Context and narrow output (10 minutes)

In a new Ask chat, use **Add Context** (or the current equivalent) to attach `lighting.py`, `test_lighting.py`, and `docs/assumptions.md`—paths relative to the opened learner root `workspace\`. These resolve to the actual files in the opened folder. Confirm the files appear in the chat. If attachment slots are limited, prioritize assumptions and tests. Submit:

> Update only `estimate_zone` in `lighting.py` to follow `docs/assumptions.md`. Preserve the existing return keys and meanings. Apply the single control reduction only when `controls_eligible` is true and `emergency` is false; still apply the proposed fixture wattage to emergency zones. Use the tests as acceptance criteria. Return only a complete replacement for `estimate_zone` in a Python code block. Do not edit validation, formatting, CLI, tests, JSON data, or any other function or file.

Before applying, check scope, return contract, full-precision calculation, and emergency exclusion. Copy only the replacement function into `lighting.py`; do not replace the file. Save, then run:

```powershell
python -m unittest -v
python lighting.py
```

A correct implementation passes all seven tests. Expected report: Office `7,200.0 / 3,456.0 / 3,744.0`; Emergency `1,752.0 / 876.0 / 876.0`; total `8,952.0 / 4,332.0 / 4,620.0` (baseline/proposed/savings kWh/year). Total savings are about `51.61%`. Display is rounded to one decimal; calculations retain full precision.

If output needs correction, record the original issue, evidence/rule/test, and follow-up or code correction in your personal copy of the kit-root `RESULTS.md`; don't silently repair it and report it as correct. Rerun tests and CLI after every saved change.

## Fresh-chat handoff (7 minutes)

Start a fresh Ask chat with no reliance on prior history. Add current `lighting.py`, `test_lighting.py`, and `docs/assumptions.md` as needed (paths relative to the opened learner root), and ask:

> Review the current `estimate_zone` implementation against the assumptions and tests. Do not edit files. State whether the tests and CLI report support the implementation, identify any remaining risk, and list the exact verification commands.

Tell the recipient the actual file state, observations, verification commands/results, and outstanding work. A fresh chat cannot infer earlier decisions. If incomplete, say so plainly and identify the next check rather than handing off an unverified claim.

## Reset safety

`restore` overwrites only `lighting.py` in the opened learner workspace and requires explicit `--confirm`; it does not restore other files. Before resetting, save observations and inspect/back up any work you want to keep. To restore the original exercise state, from the opened `workspace` terminal run:

```powershell
python workshop.py restore starter --confirm
```

The helper prints the source and destination. Then run `python lighting.py` and `python -m unittest -v`; the two intentional starter failures should return. Never reset instead of recording results.

## Offline fallback

If Chat is unavailable, inspect the code, tests, data, and assumptions; state the control condition and emergency exception; manually update only `estimate_zone`; then run the same tests and CLI. Generate and compare helper prompts locally, but mark chat observations “not run—Chat unavailable” rather than inventing responses. Use the fresh-chat handoff as a written checklist. The synthetic calculation remains instructional only.