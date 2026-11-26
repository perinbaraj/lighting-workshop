# Synthetic lighting assumptions

These are fictional instructional assumptions, not product specifications, a
lighting design or compliance tool, or a savings guarantee.

## Annual energy calculations

- Baseline kWh = `fixture_count * baseline_watts * annual_hours / 1000`.
- Proposed kWh before controls = `fixture_count * proposed_watts * annual_hours / 1000`.
- Apply the single `control_reduction` to proposed energy only when `controls_eligible` is true **and** `emergency` is false: multiply proposed energy by `1 - control_reduction`.
- Emergency zones never receive a controls reduction; they still receive the proposed fixture-wattage change.
- Savings kWh = baseline kWh minus proposed kWh.
- Savings percentage = savings divided by baseline times 100; use `null` when the baseline is zero.
- Retain full precision during calculations; round only for display.

## Input contract

`name` is a non-empty string; `fixture_count` is a nonnegative integer;
`baseline_watts`, `proposed_watts`, and `annual_hours` are nonnegative finite
numbers. `control_reduction` is a finite number between 0 and 1 inclusive.
`controls_eligible` and `emergency` are explicit booleans. An empty zone list is
valid. Inputs are validated before `estimateZone` is called.

## Synthetic acceptance example

| Zone | Fixtures | Baseline / proposed W | Hours | Controls | Baseline kWh | Proposed kWh | Savings kWh |
| --- | ---: | ---: | ---: | --- | ---: | ---: | ---: |
| Office | 48 | 60 / 36 | 2,500 | 20%, eligible | 7,200 | 3,456 | 3,744 |
| Emergency | 10 | 20 / 10 | 8,760 | 20%, ineligible | 1,752 | 876 | 876 |
| **Total** | | | | | **8,952** | **4,332** | **4,620** |

The starter omits controls: total proposed is 5,196 kWh and savings 3,756 kWh.
The tests also exercise an emergency zone whose `controls_eligible` flag is
true, so the exclusion is checked independently of this inventory's flags.
