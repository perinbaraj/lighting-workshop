'use strict';

const prompts = Object.freeze({
  broad: 'This lighting energy estimator ignores the Office controls percentage. With the default example, changing Office controls from 20% to 0% does not change proposed energy. Investigate the attached application and fix the calculation to meet its assumptions and tests. Keep emergency lighting safe: it must still get the fixture wattage upgrade but never the controls reduction. Preserve existing behavior elsewhere. Do not edit files. Return the complete replacement calculation function in a JavaScript code block so I can review and apply it.',
  focused: 'Fix only `estimateZone` in `lighting.js`. The default example currently reports 5,196 kWh/year proposed energy because eligible Office controls are ignored. Follow `docs/assumptions.md`: multiply proposed energy by `(1 - control_reduction)` only when `controls_eligible === true` and `emergency === false`. Emergency zones still receive proposed fixture wattage. Preserve return keys, full precision and zero-baseline behavior. Use `test/lighting.test.js` and `data/building.json` as acceptance criteria. Do not edit files. Return only complete replacement estimateZone in one JS code block; no other functions/files/explanation.',
  detailed: 'Explain the verified controls fix in the attached lighting estimator. Describe the calculation, why eligible Office controls change the result, why emergency lighting must be excluded from controls, and how the tests verify it. Give a detailed walkthrough. Do not edit files or claim to have run tests.',
  bounded: 'Explain the same controls fix in exactly three concise bullets: the calculation change, the emergency exception, and the verification command. Preserve the eligibility condition. Do not edit files, include code, or claim to have run tests.',
});

module.exports = { prompts };
