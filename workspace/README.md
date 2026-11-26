# Token and context optimization with GitHub Copilot

Practice three levers: **select sufficient input**, **bound generated output**, and **replace unnecessary chat history with a sufficient fresh-chat handoff**. The Lighting Energy Estimator is the practice app; its bug fix and energy savings verify correctness, not token savings.

Tokens are model-dependent chunks, not words or characters. Context can include prompts, attachments, selections, instructions, prior conversation and tool results. Generated output uses tokens and may become later history. Less is not automatically better: retain requirements, exceptions, tests and actual evidence. The local helper estimates visible text, not Copilot's tokenizer, complete hidden request, context window, billing, latency or answer quality. You may see different results, including no reduction; record what happened.

**Keep data fictional.** This estimator is instructional, not an engineering design, compliance tool, product specification or savings guarantee. The app uses editable session-local inputs rather than editing `data/building.json`. It sends calculations to the local server, which uses the same `estimateBuilding` / `estimateZone` as the tests. Saved before/current comparison belongs to the browser on this device; it is not a shared database.

## Before you start

- Download or clone the complete kit, including its sibling `examples` directory; open **only `workspace`** in VS Code via **File > Open Folder**. This helps keep reference answers out of attachments but is not a security boundary. Do not attach repository root, `examples`, facilitator notes, or archival `legacy` material.
- Install Node.js 22+ and VS Code with Copilot Chat. No `npm install` is required. Use read-only **Ask** mode or its current equivalent, not an editing agent. Controls may differ by version.
- File map: `lighting.js` is the exercise calculation; `data/building.json` supplies the example; `docs/assumptions.md` is the contract; `test/lighting.test.js` contains seven exercise checks. `server.js` and `public/` serve the app. [Worksheet](workshop/worksheet.md) holds observations; `workshop/results/` holds local copied text and backups.
- Use two VS Code terminals: **Terminal > New Terminal** for the app, then **Terminal > New Terminal** again for tests and helpers. All commands below run from `workspace`, not the repository root.
- To attach files, in Chat use **Add Context (+) > Files**, or supported `#` file references. Verify every attachment chip before sending. Keep `lighting.js` active with no text selected throughout the A/B pair, the same model, Ask mode and settings. Start fresh chats to avoid carrying prior history. If the client cannot attach the exact bundle, record the actual list; do not claim the canonical comparison matches your request. Native context indicators vary; record value, unit, model/client and observation point or **unavailable**.
- Worksheet blanks mean **not observed**, not zero. Save actual prompts, responses and results locally only; never invent output or claim a model ran tests. Avoid confidential material and obtain permission before sharing these files.

## 1. Run the application

**Task:** Start the estimator and distinguish infrastructure from exercise checks.

**Where:** VS Code, with `workspace` open; use both integrated terminals and your browser.

**Do:** In terminal 1 run:

```text
node --version
npm start
```

Open the printed `http://127.0.0.1:...` URL. In terminal 2 run `npm test` separately. Use the [worksheet](workshop/worksheet.md) to record observations.

**You should see:** An editable Office/Emergency estimator, a calculate action, energy cards, zone results and a before/current comparison, not a workshop navigator. Infrastructure checks should pass. `npm test` is not the seven learner exercise checks.

**Record:** Node version, app URL, infrastructure result, model, Chat mode/settings and optional native context-reading availability.

**If different:** Confirm Node 22+, terminal directory and complete kit. If the port is occupied, in PowerShell use `$env:PORT='3001'; npm start`; in macOS/Linux shell use `PORT=3001 npm start`. Open the printed address. Record errors rather than claiming success.

## 2. Reproduce the business issue

**Task:** Observe the missing controls savings and save the actual starter result.

**Where:** Estimator in the browser; terminal 2.

**Do:** Calculate the unchanged example. Office has 48 fixtures, 60/36 W existing/proposed, 2,500 hours, 20% controls, eligible and not emergency. Emergency has 10 fixtures, 20/10 W, 8,760 hours, 20% controls, not eligible and emergency. Change Office controls to 0%, calculate, and note Office proposed energy. Restore 20%, calculate, then use the app's save-before-fix action to capture **actual inputs and output**. Run:

```text
npm run test:exercise
node lighting.js
```

**You should see:** Existing installation = original fixture energy; starter result = incomplete proposed upgrade before the fix; corrected result = the same inputs after a verified fix. In kWh/year:

| | Existing | Starter proposed | Corrected proposed |
| --- | ---: | ---: | ---: |
| Office | 7,200 | 4,320 | 3,456 |
| Emergency | 1,752 | 876 | 876 |
| Total | 8,952 | 5,196 | 4,332 |

Starter savings are 3,756 (about 41.96%); corrected savings are 4,620 (about 51.61%). Office proposed remains 4,320 when changing 20% to 0% in the starter, revealing the issue. Expected starter exercise status is five passes and two failures: `eligible non-emergency zone applies controls reduction` and `synthetic building matches acceptance totals`. The emergency guard passes. These are expected results, not your observed results.

The business rule: eligible Office lighting gets the controls reduction, but emergency lighting never does; emergency still gets the fixture wattage upgrade. Exactly: apply `(1 - control_reduction)` to proposed energy only when `controls_eligible === true` **and** `emergency === false`. Preserve full precision, return keys and zero-baseline behavior.

**Record:** Actual 0%/20% result, energy values, snapshot and test outcomes, including failures. The 864 kWh/year difference between corrected and starter Office proposed energy is an app correctness check, not a context measurement.

**If different:** Confirm default inputs, actual saved result and terminal location. If the starter pattern differs, stop the controlled comparison; inspect `lighting.js` and preserve wanted changes before following reset instructions in step 4. A failing exercise check is expected, not a server setup failure. If storage is unavailable, record it; do not assert that a snapshot survived.

## 3. Approach A: broader input

**Task:** Establish a broad supplied-context comparison and apply a reviewed fix.

**Where:** Terminal 2, a fresh Ask chat, `lighting.js`, and the estimator.

**Do:** Run `npm run workshop:context -- broad`. Record canonical prompt, per-file and total supplied-text estimates. Attach exactly these eight files: `lighting.js`, `test/lighting.test.js`, `docs/assumptions.md`, `data/building.json`, `server.js`, `public/index.html`, `public/app.js`, `public/styles.css`. The first four describe implementation, checks, rules and reproduction data; server/UI/styles add transport and presentation context. Send exactly:

> This lighting energy estimator ignores the Office controls percentage. With the default example, changing Office controls from 20% to 0% does not change proposed energy. Investigate the attached application and fix the calculation to meet its assumptions and tests. Keep emergency lighting safe: it must still get the fixture wattage upgrade but never the controls reduction. Preserve existing behavior elsewhere. Do not edit files. Return the complete replacement calculation function in a JavaScript code block so I can review and apply it.

In VS Code Explorer, create `workshop/results` if needed and save the actual response as UTF-8 in `workshop/results/response-broad.txt`. Record whether it identifies `estimateZone`. Review its condition and exception. Replace **only** the `estimateZone` function between `BEGIN WORKSHOP FUNCTION` and `END WORKSHOP FUNCTION` in `lighting.js`; leave the markers and other code intact. If it proposes other edits, do not apply them; ask for the replacement function only and record that follow-up. Save. In terminal 2 run `npm run test:exercise`. In terminal 1 stop the server with Ctrl+C, run `npm start`, reload the browser and calculate with the unchanged default inputs. Inspect the saved before-code-fix versus current comparison and emergency zone.

**You should see:** For a correct answer, seven exercise passes; existing/proposed/savings 8,952 / 4,332 / 4,620 and Emergency proposed 876. The saved before/current comparison uses the same inputs and survives server restart. If inputs differ, the app must suppress improvement deltas and say it is not a controlled comparison. These are expectations, not observed claims.

**Record:** Actual attachment chips, response, function/scope, follow-up count and corrections, tests, energy, emergency guard and optional native reading. Record failures before correcting narrowly; rerun tests and the app after any correction. Preserve the actual answer and verification evidence for the history exercise.

**If different:** Record exact deviations. For a failing check, stay in the same chat and send the following with the actual assertion and relevant assumption filled in:

> The following `npm run test:exercise` assertion failed: [paste the exact test name and expected/actual values]. The relevant rule is: [paste the rule from `docs/assumptions.md`]. Correct only `estimateZone`, retain the emergency exception, and return the complete replacement function. Do not edit files or claim to have run tests.

Record the follow-up, review the replacement, and rerun verification. If the model or attachments are unavailable, mark not run; do not invent a response. An answer that works broadly is valid, not a failure.

## 4. Preserve evidence and restore the identical starter

**Task:** Reset only the exercise file safely for an independent second run.

**Where:** Worksheet, local response/history files and terminal 2.

**Do:** Save your Approach A observations and test failures in `workshop/worksheet.md`, then copy that file in VS Code Explorer to `workshop/results/approach-a-worksheet.md` as a local export. Select and copy the app's before/current comparison table and input-match message into `workshop/results/approach-a-comparison.txt`. Keep the actual response in `workshop/results/response-broad.txt`. Review `lighting.js`: the reset restores its **entire file**, so separately preserve any wanted unrelated edits first. Run:

```text
npm run workshop:reset -- --confirm
```

The helper checks the preserved `../examples/starter/lighting.js` exercise markers and JavaScript syntax without executing it, backs up the whole current file to the gitignored `workshop/results/lighting.backup.js`, prints its resolved path, refuses to overwrite an existing backup, then restores only `lighting.js`. It does not reset tests, inventory, worksheet or the browser snapshot. If a backup already exists, preserve it at a different safe name before rerunning; never delete wanted work. Do not use `git reset --hard`, bulk restores or wildcard deletion. Restart the server in terminal 1, reload, calculate with unchanged default inputs, and run `npm run test:exercise` in terminal 2.

**You should see:** The original five-pass/two-fail pattern and 8,952 / 5,196 / 3,756; the saved actual snapshot remains. A refused reset makes no overwrite. Start a **new** chat for B.

**Record:** Backup path, observed reset result, restored tests and app values; any mismatch.

**If different:** Stop the controlled comparison. Check backup and starter paths, current inputs and storage; preserve evidence and ask the facilitator if needed. Do not claim identical starts if you cannot verify them.

## 5. Approach B: focused input

**Task:** Remove unnecessary app context while retaining the contract and verify the same task.

**Where:** Terminal 2, a new Ask chat, `lighting.js` and the estimator.

**Do:** Run `npm run workshop:context -- focused`. Attach only `lighting.js`, `test/lighting.test.js`, `docs/assumptions.md`, `data/building.json`: implementation, acceptance tests, contract and reproduction inputs. Keep the same starter, default inputs, model, mode, settings, active file and no selection as A. Send exactly:

> Fix only `estimateZone` in `lighting.js`. The default example currently reports 5,196 kWh/year proposed energy because eligible Office controls are ignored. Follow `docs/assumptions.md`: multiply proposed energy by `(1 - control_reduction)` only when `controls_eligible === true` and `emergency === false`. Emergency zones still receive proposed fixture wattage. Preserve return keys, full precision and zero-baseline behavior. Use `test/lighting.test.js` and `data/building.json` as acceptance criteria. Do not edit files. Return only complete replacement estimateZone in one JS code block; no other functions/files/explanation.

Save the actual response as UTF-8 in `workshop/results/response-focused.txt`. Review and replace only `estimateZone` between its markers, save, run `npm run test:exercise`, restart the server, reload and calculate unchanged defaults as in A. Capture the fixed default result first. Then change Office controls to 0%, calculate, change back to 20%, and calculate again. Optionally set Emergency eligible and emergency both true in the UI and recalculate; restore exact defaults afterward, accepting the restore-inputs confirmation if edits would be discarded, then calculate again. The emergency test already exercises both flags true.

**You should see:** Seven passes and 8,952 / 4,332 / 4,620; Emergency proposed remains 876. Office proposed changes from 4,320 at 0% to 3,456 at 20%, a difference of 864. Snapshot deltas apply only to matching inputs; differing inputs are not a controlled comparison. If a confirmation is offered when restoring inputs, check that you intend to discard edits.

**Record:** Actual attachments, answer, deviations, corrections, tests, energy and emergency result. Compare canonical **source** context separately from prompt estimates: a longer explicit prompt can accompany a smaller source bundle. Which files were excluded? What changed in supplied-text estimates? Did both pass the same checks, and how many corrections were needed? Which rules would be unsafe to remove?

**If different:** Record the original result. For a failing check, stay in the same chat and send:

> The following `npm run test:exercise` assertion failed: [paste the exact test name and expected/actual values]. The relevant rule is: [paste the rule from `docs/assumptions.md`]. Correct only `estimateZone`, retain the emergency exception, and return the complete replacement function. Do not edit files or claim to have run tests.

Record the follow-up, review the replacement, and rerun the same checks and app. If a client changed the attachment set or you sent follow-ups, describe the mismatch; canonical estimates no longer describe the actual request. A and B vary both context breadth and prompt specificity, so this is not an isolated causal test of either.

## Saving actual text for the remaining experiments

**Task:** Save copied observations as UTF-8 files for measurement, not fabricated examples.

**Where:** VS Code Explorer or a terminal in `workspace`.

**Do:** In VS Code, create the `workshop/results` folder if necessary, create each named `.txt` file below, paste the **actual** selected text, and save as UTF-8 (use the encoding indicator if needed). On Windows PowerShell, after copying the actual text to the clipboard, an alternative for each file is:

```powershell
New-Item -ItemType Directory -Force workshop\results | Out-Null
Get-Clipboard -Raw | Set-Content -Encoding UTF8 -NoNewline workshop\results\response-detailed.txt
```

Change the filename for each next copy; do not overwrite a different observation. On macOS/Linux, VS Code's paste-and-save method works without clipboard utilities; alternatively, use `pbpaste > workshop/results/response-detailed.txt` on macOS, or `wl-paste --no-newline > workshop/results/response-detailed.txt` on supported Wayland systems, after `mkdir -p workshop/results`. Clipboard contents must be the actual response or history. Results are gitignored local files; preserve backups securely and do not assume storage is private from other local users.

**You should see:** Participant-created text files, not prefilled sample responses. Helpers report the resolved file path and reject missing files rather than treating them as zero.

**Record:** Which file contains which actual response, visible history or handoff. Optional actual pasted prompts can be saved as `prompt-broad.txt`, `prompt-focused.txt`, `prompt-detailed.txt`, and `prompt-bounded.txt` and measured using the corresponding `npm run workshop:measure -- prompt-broad` (or matching name). Canonical prompt counts from the context report remain separate; note any actual mismatch or follow-up.

**If different:** If clipboard or storage fails, use VS Code's editor, or mark the measurement unavailable. Do not substitute sample text. Only copy material you are permitted to retain.

## 6. Bound response output

**Task:** Compare actual detailed and bounded responses to the same verified fix without source changes.

**Where:** Two fresh Ask chats, the same model/editor state and terminal 2.

**Do:** In each fresh chat attach the corrected `lighting.js`, `docs/assumptions.md`, and `test/lighting.test.js`. First send:

> Explain the verified controls fix in the attached lighting estimator. Describe the calculation, why eligible Office controls change the result, why emergency lighting must be excluded from controls, and how the tests verify it. Give a detailed walkthrough. Do not edit files or claim to have run tests.

Copy the actual response to `workshop/results/response-detailed.txt`. In a second fresh chat with the same attachments send:

> Explain the same controls fix in exactly three concise bullets: the calculation change, the emergency exception, and the verification command. Preserve the eligibility condition. Do not edit files, include code, or claim to have run tests.

Copy that actual response to `workshop/results/response-bounded.txt`. Run:

```text
npm run workshop:measure -- response-detailed
npm run workshop:measure -- response-bounded
```

**You should see:** Separate estimates for the actual saved responses; no source changes. The bounded response should preserve the controls eligibility condition, emergency exception and verification command. Three bullets are requested, not guaranteed.

**Record:** Both response counts, actual prompt sizes separately, omissions, bullet-count deviations and follow-ups. Calculate change from the actual entered counts; equal or larger output is valid. An answer missing the exception is incomplete, not successful optimization.

**If different:** Record unavailable, missing text or omissions honestly. Do not treat scripted/sample text as a model response or fold this output experiment into A/B input counts.

## 7. Replace history with a fresh-chat handoff

**Task:** Compare copied visible history with a sufficient handoff and check continuity.

**Where:** The actual fix chat, local text files and a new Ask chat.

**Do:** Copy the actual visible fix conversation, including prompts, replies and relevant pasted verification evidence, to `workshop/results/history.txt`. It represents only copied visible text—not hidden instructions, attachments or tool context. Create `workshop/results/handoff.txt` in UTF-8, targeting at most 150 words, using actual evidence:

```text
Goal: Correct the lighting estimator's missing Office controls savings.
Changed file/function: [actual file and function]
Rules: Apply controls only when eligible and not emergency; retain fixture-wattage change for emergency zones, return keys and full precision.
Verification performed: [actual commands and results; not run if unknown]
Default-input app result observed: [actual existing/proposed/savings values]
Outstanding work or uncertainty: [actual remaining item, or none]
Next action: Review the current function against the contract and identify any missing check.
```

Run `npm run workshop:measure -- history` and `npm run workshop:measure -- handoff`. Start a fresh Ask chat using the same model; attach current `lighting.js`, `test/lighting.test.js`, and `docs/assumptions.md`. Paste your actual handoff followed by:

> Review the handoff and attached current files. Do not edit files. In at most three bullets, identify any missing calculation constraint or verification evidence and the next check. Distinguish participant-recorded test results from checks you have not performed.

**You should see:** Two local text estimates and a review response, if Chat is available. The fresh chat needs those current attachments; the handoff alone does not include them. Compare history and handoff text separately from the required attachment set and do not call either a full context-window measurement.

**Record:** History and handoff counts, what you omitted and why, retained goal/file/function/constraints/actual verification/next action, attachment list, and whether the recipient identified task, exception and next check. Record the actual response or absence, any missing information and follow-up. Update the handoff if necessary, without inventing evidence.

**If different:** A short or empty history, or overlong handoff, may not shrink; report that. If history or response is unavailable, mark it unavailable; a zero-denominator percentage is unavailable, not zero. Keep the emergency exception and distinguish recorded tests from unperformed checks.

## 8. Compare and finish

**Task:** Use the worksheet to synthesize the three independent measurements and correctness evidence.

**Where:** `workshop/worksheet.md` and the helper outputs.

**Do:** Fill A/B initial code, data, model and actual prompts/attachment sets; canonical source and prompt estimates; optional native value/unit/point or unavailable; actual follow-ups, tests, proposed/savings and emergency guard. Add starter energy alongside A and B. Fill the three before/after rows: broad versus focused input, actual detailed versus bounded output, actual visible history versus handoff. State what was preserved for each. Compare prompt, source, output and history separately—never add these experiments and label the sum actual usage.

For each available pair use `(before - after) / before × 100` on actual unrounded recorded counts: positive means reduction, negative means an increase (show its magnitude as an increase), zero means unchanged. If either count is unknown or before is zero, mark percentage **unavailable**. Do not use a fixed target or infer billing savings. The canonical helper normalizes NFC and LF, strips trailing newlines and appends exactly one final LF for nonempty text (empty stays empty); it reports Unicode code points, UTF-8 bytes and the heuristic `ceil(code points / 4)`. It estimates the preserved starter and canonical prompts/files, not what the client necessarily resolved. A client may add, truncate, search or summarize content. Native readings are optional and not equivalent.

**You should see:** Three evidence-based comparisons, both independently verified fixes where available, and no fabricated results. Same correct energy results can accompany different supplied-text estimates.

**Record:** Your takeaway: “For a calculation bug, I attach the calculation, contract, reproduction data, and tests; request only the output needed; verify the exception and real app; and hand off essential state into a fresh chat. My input, output and history comparisons were [actual observations]. These estimates do not establish actual billing savings.”

**If different:** Leave unknowns as not run/unavailable and describe blockers. A larger response or handoff is a valid observation, as is a correct broad answer. Keep your worksheet and actual files local unless you choose to share them.
