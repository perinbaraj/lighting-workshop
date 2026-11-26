import unittest

from lighting import estimate_building, estimate_zone, format_report, validate_inventory


def zone(**changes):
    value = {
        "name": "Test zone",
        "fixture_count": 1,
        "baseline_watts": 60,
        "proposed_watts": 36,
        "annual_hours": 2500,
        "control_reduction": 0.2,
        "controls_eligible": True,
        "emergency": False,
    }
    value.update(changes)
    return value


class LightingEstimatorTests(unittest.TestCase):
    def test_eligible_non_emergency_zone_applies_control_reduction(self):
        result = estimate_zone(zone())
        self.assertEqual(result["baseline_kwh"], 150.0)
        self.assertAlmostEqual(result["proposed_kwh"], 72.0)
        self.assertAlmostEqual(result["savings_kwh"], 78.0)

    def test_emergency_zone_gets_wattage_change_but_not_control_reduction(self):
        result = estimate_zone(zone(
            name="Emergency", fixture_count=10, baseline_watts=20, proposed_watts=10,
            annual_hours=8760, controls_eligible=True, emergency=True,
        ))
        self.assertEqual(result["baseline_kwh"], 1752.0)
        self.assertEqual(result["proposed_kwh"], 876.0)
        self.assertEqual(result["savings_kwh"], 876.0)

    def test_noneligible_ordinary_zone_does_not_apply_control_reduction(self):
        result = estimate_zone(zone(
            fixture_count=10, baseline_watts=20, proposed_watts=10,
            annual_hours=100, controls_eligible=False,
        ))
        self.assertEqual(result["proposed_kwh"], 10.0)

    def test_synthetic_building_matches_acceptance_totals(self):
        inventory = {
            "zones": [
                zone(name="Office", fixture_count=48, baseline_watts=60, proposed_watts=36,
                     annual_hours=2500, controls_eligible=True),
                zone(name="Emergency", fixture_count=10, baseline_watts=20, proposed_watts=10,
                     annual_hours=8760, controls_eligible=False, emergency=True),
            ]
        }
        result = estimate_building(inventory)
        self.assertEqual(result["zones"][0]["baseline_kwh"], 7200.0)
        self.assertAlmostEqual(result["zones"][0]["proposed_kwh"], 3456.0)
        self.assertAlmostEqual(result["zones"][0]["savings_kwh"], 3744.0)
        self.assertEqual(result["zones"][1]["baseline_kwh"], 1752.0)
        self.assertEqual(result["zones"][1]["proposed_kwh"], 876.0)
        self.assertEqual(result["zones"][1]["savings_kwh"], 876.0)
        self.assertEqual(result["total"]["baseline_kwh"], 8952.0)
        self.assertAlmostEqual(result["total"]["proposed_kwh"], 4332.0)
        self.assertAlmostEqual(result["total"]["savings_kwh"], 4620.0)

    def test_zero_inventory_and_zero_baseline_are_supported(self):
        empty = estimate_building({"zones": []})
        self.assertEqual(empty["total"]["baseline_kwh"], 0)
        self.assertIsNone(empty["total"]["savings_percent"])
        zero = estimate_zone(zone(fixture_count=0))
        self.assertIsNone(zero["savings_percent"])
        self.assertIn("N/A", format_report({"zones": [zero], "total": empty["total"]}))

    def test_invalid_inputs_are_rejected(self):
        invalid_cases = [
            (zone(fixture_count=-1), "fixture_count"),
            (zone(fixture_count=1.5), "fixture_count"),
            (zone(baseline_watts=-1), "baseline_watts"),
            (zone(proposed_watts=-1), "proposed_watts"),
            (zone(annual_hours=-1), "annual_hours"),
            (zone(control_reduction=-0.01), "control_reduction"),
            (zone(control_reduction=1.01), "control_reduction"),
            (zone(controls_eligible=1), "controls_eligible"),
            (zone(emergency="false"), "emergency"),
            (zone(name="  "), "name"),
        ]
        for invalid, message in invalid_cases:
            with self.subTest(invalid=invalid):
                with self.assertRaisesRegex(ValueError, message):
                    validate_inventory({"zones": [invalid]})

    def test_required_flags_and_finite_values_are_enforced(self):
        missing_flag = zone()
        del missing_flag["emergency"]
        with self.assertRaisesRegex(ValueError, "emergency"):
            validate_inventory({"zones": [missing_flag]})
        with self.assertRaisesRegex(ValueError, "finite number"):
            validate_inventory({"zones": [zone(annual_hours=float("nan"))]})
        with self.assertRaisesRegex(ValueError, "zones"):
            validate_inventory({})


if __name__ == "__main__":
    unittest.main()
