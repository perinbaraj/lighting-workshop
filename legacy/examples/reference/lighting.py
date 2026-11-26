"""Standalone annual lighting energy estimator (Python standard library only)."""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path
from typing import Any


REQUIRED_ZONE_FIELDS = (
    "name",
    "fixture_count",
    "baseline_watts",
    "proposed_watts",
    "annual_hours",
    "control_reduction",
    "controls_eligible",
    "emergency",
)


def _number(value: Any, field: str, zone_name: str) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(f"zone {zone_name!r}: {field} must be a finite number")
    if not math.isfinite(value):
        raise ValueError(f"zone {zone_name!r}: {field} must be a finite number")
    return float(value)


def validate_inventory(inventory: Any) -> list[dict[str, Any]]:
    """Validate and return the inventory's zone records."""
    if not isinstance(inventory, dict) or not isinstance(inventory.get("zones"), list):
        raise ValueError("inventory must be an object containing a 'zones' list")

    zones = inventory["zones"]
    for index, zone in enumerate(zones):
        label = f"#{index + 1}"
        if not isinstance(zone, dict):
            raise ValueError(f"zone {label} must be an object")
        missing = [field for field in REQUIRED_ZONE_FIELDS if field not in zone]
        if missing:
            raise ValueError(f"zone {label} is missing required field(s): {', '.join(missing)}")
        name = zone["name"]
        if not isinstance(name, str) or not name.strip():
            raise ValueError(f"zone {label}: name must be a non-empty string")
        label = name.strip()

        count = zone["fixture_count"]
        if isinstance(count, bool) or not isinstance(count, int) or count < 0:
            raise ValueError(f"zone {label!r}: fixture_count must be a nonnegative integer")
        for field in ("baseline_watts", "proposed_watts", "annual_hours"):
            if _number(zone[field], field, label) < 0:
                raise ValueError(f"zone {label!r}: {field} must be nonnegative")
        reduction = _number(zone["control_reduction"], "control_reduction", label)
        if not 0 <= reduction <= 1:
            raise ValueError(f"zone {label!r}: control_reduction must be between 0 and 1")
        for field in ("controls_eligible", "emergency"):
            if not isinstance(zone[field], bool):
                raise ValueError(f"zone {label!r}: {field} must be a boolean")
    return zones


def load_inventory(path: str | Path) -> dict[str, Any]:
    """Load and validate an inventory JSON file."""
    try:
        with Path(path).open("r", encoding="utf-8") as source:
            inventory = json.load(source)
    except json.JSONDecodeError as error:
        raise ValueError(f"invalid JSON in {path}: {error.msg} (line {error.lineno})") from error
    return {"zones": validate_inventory(inventory)}


def estimate_zone(zone: dict[str, Any]) -> dict[str, Any]:
    """Calculate annual energy for one already-validated zone."""
    count = zone["fixture_count"]
    hours = zone["annual_hours"]
    baseline = count * zone["baseline_watts"] * hours / 1000
    proposed = count * zone["proposed_watts"] * hours / 1000
    if zone["controls_eligible"] and not zone["emergency"]:
        proposed *= 1 - zone["control_reduction"]
    savings = baseline - proposed
    return {
        "name": zone["name"].strip(),
        "baseline_kwh": baseline,
        "proposed_kwh": proposed,
        "savings_kwh": savings,
        "savings_percent": (savings / baseline * 100) if baseline else None,
    }


def estimate_building(inventory: Any) -> dict[str, Any]:
    """Estimate all zones and aggregate their full-precision values."""
    zones = [estimate_zone(zone) for zone in validate_inventory(inventory)]
    baseline = sum(zone["baseline_kwh"] for zone in zones)
    proposed = sum(zone["proposed_kwh"] for zone in zones)
    savings = baseline - proposed
    return {
        "zones": zones,
        "total": {
            "baseline_kwh": baseline,
            "proposed_kwh": proposed,
            "savings_kwh": savings,
            "savings_percent": (savings / baseline * 100) if baseline else None,
        },
    }


def _display(value: float) -> str:
    return f"{value:,.1f}"


def format_report(result: dict[str, Any]) -> str:
    """Format the estimate with one decimal place, without rounding calculations."""
    lines = [
        "Annual lighting energy estimate (kWh/year)",
        f"{'Zone':<16} {'Baseline':>12} {'Proposed':>12} {'Savings':>12} {'Savings %':>11}",
        "-" * 67,
    ]
    for zone in result["zones"]:
        percent = "N/A" if zone["savings_percent"] is None else f"{zone['savings_percent']:.2f}%"
        lines.append(
            f"{zone['name']:<16} {_display(zone['baseline_kwh']):>12} "
            f"{_display(zone['proposed_kwh']):>12} {_display(zone['savings_kwh']):>12} {percent:>11}"
        )
    total = result["total"]
    percent = "N/A" if total["savings_percent"] is None else f"{total['savings_percent']:.2f}%"
    lines.append("-" * 67)
    lines.append(
        f"{'TOTAL':<16} {_display(total['baseline_kwh']):>12} "
        f"{_display(total['proposed_kwh']):>12} {_display(total['savings_kwh']):>12} {percent:>11}"
    )
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Estimate annual lighting energy from synthetic JSON data.")
    parser.add_argument("inventory", nargs="?", default="data/building.json", help="path to inventory JSON")
    args = parser.parse_args(argv)
    try:
        inventory = load_inventory(args.inventory)
        print(format_report(estimate_building(inventory)))
    except (OSError, ValueError) as error:
        print(f"Error: {error}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
