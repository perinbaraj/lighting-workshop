# Lighting energy estimator assumptions

This document is the authoritative calculation contract for the workshop. The inventory is fictional. This instructional estimator is not a product-specific energy model, lighting design tool, compliance assessment, or guarantee of savings.

## Annual energy calculations

For each zone, using the full input values:

- **Baseline annual energy (kWh)** = fixture count × baseline fixture watts × annual operating hours ÷ 1,000.
- **Proposed annual energy before controls (kWh)** = fixture count × proposed fixture watts × annual operating hours ÷ 1,000.
- Apply the zone's single, explicit `control_reduction` only when `controls_eligible` is true **and** `emergency` is false: proposed annual energy = proposed energy before controls × (1 − control reduction).
- Emergency zones are never eligible for the control reduction. They still receive the fixture-wattage change.
- **Savings (kWh)** = baseline annual energy − proposed annual energy.
- **Savings percentage** = savings ÷ baseline annual energy × 100. Show `N/A` when baseline energy is zero.

The control reduction is one combined assumption. Do not separately add occupancy and daylight percentages. Keep full precision in the calculation and round only when displaying results.

## Input contract

Each zone must provide a non-empty `name`; nonnegative integer `fixture_count`; nonnegative finite `baseline_watts`, `proposed_watts`, and `annual_hours`; `control_reduction` from 0 through 1 inclusive; and explicit boolean `controls_eligible` and `emergency` flags. Invalid input must be reported explicitly rather than silently coerced. An empty `zones` list is a valid zero-inventory case.

## Synthetic acceptance example

| Zone | Fixtures | Baseline / proposed W | Hours/year | Control input | Baseline kWh | Proposed kWh | Savings kWh |
| --- | ---: | ---: | ---: | --- | ---: | ---: | ---: |
| Office | 48 | 60 / 36 | 2,500 | 20%, eligible | 7,200 | 3,456 | 3,744 |
| Emergency | 10 | 20 / 10 | 8,760 | 20%, ineligible | 1,752 | 876 | 876 |
| **Total** | | | | | **8,952** | **4,332** | **4,620** |

The starter intentionally omits the control adjustment: total proposed energy is 5,196 kWh and savings are 3,756 kWh. The incorrect variant applies controls to emergency fixtures too: total proposed energy is 4,156.8 kWh and overstated savings are 4,795.2 kWh.
