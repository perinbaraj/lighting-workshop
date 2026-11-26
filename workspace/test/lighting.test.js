'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateInventory, estimateZone, estimateBuilding, formatReport } = require('../lighting');
const inventory = require('../data/building.json');

function zone(changes = {}) {
  return {
    name: 'Test zone', fixture_count: 1, baseline_watts: 60, proposed_watts: 36,
    annual_hours: 2500, control_reduction: 0.2, controls_eligible: true,
    emergency: false, ...changes,
  };
}

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} should equal ${expected}`);
}

test('eligible non-emergency zone applies controls reduction', () => {
  const result = estimateZone(zone());
  assert.equal(result.baseline_kwh, 150);
  near(result.proposed_kwh, 72);
  near(result.savings_kwh, 78);
});

test('emergency zone gets wattage change but never controls reduction', () => {
  const result = estimateZone(zone({
    name: 'Emergency', fixture_count: 10, baseline_watts: 20, proposed_watts: 10,
    annual_hours: 8760, controls_eligible: true, emergency: true,
  }));
  assert.equal(result.baseline_kwh, 1752);
  assert.equal(result.proposed_kwh, 876);
  assert.equal(result.savings_kwh, 876);
});

test('noneligible ordinary zone does not apply controls reduction', () => {
  const result = estimateZone(zone({
    fixture_count: 10, baseline_watts: 20, proposed_watts: 10,
    annual_hours: 100, controls_eligible: false,
  }));
  assert.equal(result.proposed_kwh, 10);
});

test('synthetic building matches acceptance totals', () => {
  const result = estimateBuilding(inventory);
  assert.equal(result.zones[0].baseline_kwh, 7200);
  near(result.zones[0].proposed_kwh, 3456);
  near(result.zones[0].savings_kwh, 3744);
  assert.equal(result.zones[1].baseline_kwh, 1752);
  assert.equal(result.zones[1].proposed_kwh, 876);
  assert.equal(result.zones[1].savings_kwh, 876);
  assert.equal(result.total.baseline_kwh, 8952);
  near(result.total.proposed_kwh, 4332);
  near(result.total.savings_kwh, 4620);
});

test('empty inventory and zero baseline are supported', () => {
  const empty = estimateBuilding({ zones: [] });
  assert.equal(empty.total.baseline_kwh, 0);
  assert.equal(empty.total.savings_percent, null);
  const zero = estimateZone(zone({ fixture_count: 0 }));
  assert.equal(zero.savings_percent, null);
  assert.match(formatReport({ zones: [zero], total: empty.total }), /N\/A/);
});

test('invalid inputs are rejected', () => {
  for (const [changes, field] of [
    [{ fixture_count: -1 }, 'fixture_count'],
    [{ fixture_count: 1.5 }, 'fixture_count'],
    [{ baseline_watts: -1 }, 'baseline_watts'],
    [{ proposed_watts: -1 }, 'proposed_watts'],
    [{ annual_hours: -1 }, 'annual_hours'],
    [{ control_reduction: -0.01 }, 'control_reduction'],
    [{ control_reduction: 1.01 }, 'control_reduction'],
    [{ controls_eligible: 1 }, 'controls_eligible'],
    [{ emergency: 'false' }, 'emergency'],
    [{ name: '  ' }, 'name'],
  ]) {
    assert.throws(() => validateInventory({ zones: [zone(changes)] }), new RegExp(field));
  }
});

test('required flags and finite values are enforced', () => {
  const missing = zone();
  delete missing.emergency;
  assert.throws(() => validateInventory({ zones: [missing] }), /emergency/);
  assert.throws(() => validateInventory({ zones: [zone({ annual_hours: NaN })] }), /finite/);
  assert.throws(() => validateInventory({}), /zones/);
});
