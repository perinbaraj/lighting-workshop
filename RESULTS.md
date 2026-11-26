# Participant observations: connected-lighting energy estimator

> Record only what you personally observe. Leave fields blank until the activity; do not fill in expected model responses as observations. All inventory values and assumptions are synthetic and instructional only—not Signify specifications, a design/compliance tool, or a savings guarantee.

## Session and environment

- Date/time: ______________________________________________
- Participant: _____________________________________________
- Editor/product and version: _______________________________
- Chat mode/label observed: __________________________________
- Model and settings (same for both comparison chats): ________
- Python version: ___________________________________________
- Editor/source state held constant during pair?  Yes / No
- If no, what changed? ______________________________________

## Baseline

Commands run:

- [ ] `python lighting.py`
- [ ] `python -m unittest -v`

Observed CLI totals (kWh/year):

- Baseline: __________________ Proposed: __________________
- Savings: ___________________ Savings percent: ____________
- Tests passed: ______________ Tests failed: _______________
- Which tests failed and what did they show?

  __________________________________________________________
  __________________________________________________________

What did `estimate_zone` currently do? ______________________

What behavior or exception did you identify? _________________

## Controlled prompt comparison

Helper output from `python workshop.py compare`:

- Focused bytes: __________ Noisy bytes: __________
- Incomplete bytes: ________ Focused reduction: ______________
- Target status: ___________

Reminder: helper values are normalized UTF-8 byte counts, not token counts or a full-context measurement.

### Noisy prompt — new Ask chat #1

- Prompt command: `python workshop.py prompt noisy`
- Model/settings matched the focused run? ____________________
- Observed answer/output (paste or summarize faithfully):

  __________________________________________________________
  __________________________________________________________
  __________________________________________________________

- Scope adherence / unrelated content noticed: ______________
  __________________________________________________________
- Correctness concerns to verify: ____________________________
  __________________________________________________________

### Focused prompt — new Ask chat #2

- Prompt command: `python workshop.py prompt focused`
- Same editor state and model/settings as chat #1? ____________
- Observed answer/output (paste or summarize faithfully):

  __________________________________________________________
  __________________________________________________________
  __________________________________________________________

- Scope adherence / relevant details noticed: ________________
  __________________________________________________________
- Correctness concerns to verify: ____________________________
  __________________________________________________________

What actually differed between responses? ____________________

Did the byte reduction itself predict correctness? Why/why not?

____________________________________________________________

## Over-trimming and exception

- Prompt command: `python workshop.py prompt incomplete`
- What rule or condition was absent from the prompt? __________
- What did the actual response do with the emergency case?

  __________________________________________________________
  __________________________________________________________

- Which test checks this behavior? ___________________________
- Did the answer preserve proposed fixture-wattage change for emergency zones? ____________________________________________
- What correction or clarification would you add? _____________
  __________________________________________________________

## Add Context and narrow output

Files added using the current UI context control:

- [ ] `lighting.py` (relative to the opened learner `workspace\` folder)
- [ ] `test_lighting.py`
- [ ] `docs/assumptions.md`
- Other / omitted (explain): __________________________________

Did the UI show attached files before sending? _________________

Did the response return only `estimate_zone` and preserve the contract? _______________________________________________

What did you inspect before applying it? _____________________

### Corrections made (if any)

Record the assistant's original issue, the rule/test that exposed it, the follow-up or code correction, and verification. Do not silently replace a wrong answer and report it as correct.

1. Original issue: __________________________________________
   Rule/test evidence: ______________________________________
   Follow-up or code correction: ____________________________
   Verification after correction: ___________________________

2. Original issue: __________________________________________
   Rule/test evidence: ______________________________________
   Follow-up or code correction: ____________________________
   Verification after correction: ___________________________

### Final verification after saved changes

Commands run:

- [ ] `python -m unittest -v`
- [ ] `python lighting.py`

Actual test result: __________________________________________

Actual CLI total baseline/proposed/savings: __________________

Actual total savings percent: ________________________________

Remaining risk, discrepancy, or unresolved question: __________

____________________________________________________________

## Fresh-chat handoff

- New chat used without relying on earlier chat history? _______
- Files/context supplied: _____________________________________
- Actual review/response (do not infer):

  __________________________________________________________
  __________________________________________________________

- File state and verification commands/results handed off:

  __________________________________________________________
  __________________________________________________________

- Outstanding work or next action: ____________________________

## Offline fallback (if applicable)

If Chat or Add Context was unavailable, mark observations “not run—Chat unavailable”; do not invent responses.

- What was unavailable? ______________________________________
- Tests/CLI run and actual results: ____________________________
- Manual change and remaining work: ___________________________