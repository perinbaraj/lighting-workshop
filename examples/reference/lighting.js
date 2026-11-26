'use strict';

const fs = require('node:fs');
const path = require('node:path');

const requiredFields = [
  'name', 'fixture_count', 'baseline_watts', 'proposed_watts', 'annual_hours',
  'control_reduction', 'controls_eligible', 'emergency',
];

function validateInventory(inventory) {
  if (!inventory || typeof inventory !== 'object' || !Array.isArray(inventory.zones)) {
    throw new Error('inventory must contain a zones array');
  }
  for (const [index, zone] of inventory.zones.entries()) {
    if (!zone || typeof zone !== 'object' || Array.isArray(zone)) {
      throw new Error(`zone #${index + 1} must be an object`);
    }
    for (const field of requiredFields) {
      if (!Object.hasOwn(zone, field)) throw new Error(`zone #${index + 1} is missing ${field}`);
    }
    if (typeof zone.name !== 'string' || !zone.name.trim()) {
      throw new Error(`zone #${index + 1}: name must be a non-empty string`);
    }
    if (!Number.isInteger(zone.fixture_count) || zone.fixture_count < 0) {
      throw new Error(`zone ${zone.name}: fixture_count must be a nonnegative integer`);
    }
    for (const field of ['baseline_watts', 'proposed_watts', 'annual_hours', 'control_reduction']) {
      if (typeof zone[field] !== 'number' || !Number.isFinite(zone[field])) {
        throw new Error(`zone ${zone.name}: ${field} must be a finite number`);
      }
      if (zone[field] < 0 || (field === 'control_reduction' && zone[field] > 1)) {
        throw new Error(`zone ${zone.name}: ${field} is out of range`);
      }
    }
    for (const field of ['controls_eligible', 'emergency']) {
      if (typeof zone[field] !== 'boolean') {
        throw new Error(`zone ${zone.name}: ${field} must be a boolean`);
      }
    }
  }
  return inventory.zones;
}

// BEGIN WORKSHOP FUNCTION
function estimateZone(zone) {
  const baseline = zone.fixture_count * zone.baseline_watts * zone.annual_hours / 1000;
  let proposed = zone.fixture_count * zone.proposed_watts * zone.annual_hours / 1000;
  if (zone.controls_eligible && !zone.emergency) {
    proposed *= 1 - zone.control_reduction;
  }
  const savings = baseline - proposed;
  return {
    name: zone.name.trim(),
    baseline_kwh: baseline,
    proposed_kwh: proposed,
    savings_kwh: savings,
    savings_percent: baseline === 0 ? null : savings / baseline * 100,
  };
}
// END WORKSHOP FUNCTION

function estimateBuilding(inventory) {
  const zones = validateInventory(inventory).map(estimateZone);
  const baseline = zones.reduce((sum, zone) => sum + zone.baseline_kwh, 0);
  const proposed = zones.reduce((sum, zone) => sum + zone.proposed_kwh, 0);
  const savings = baseline - proposed;
  return {
    zones,
    total: {
      baseline_kwh: baseline,
      proposed_kwh: proposed,
      savings_kwh: savings,
      savings_percent: baseline === 0 ? null : savings / baseline * 100,
    },
  };
}

function formatReport(result) {
  const value = (number) => number.toLocaleString('en-US', {
    minimumFractionDigits: 1, maximumFractionDigits: 1,
  });
  const lines = ['Annual lighting energy estimate (kWh/year)'];
  for (const zone of [...result.zones, { name: 'TOTAL', ...result.total }]) {
    const percent = zone.savings_percent === null ? 'N/A' : `${zone.savings_percent.toFixed(2)}%`;
    lines.push(`${zone.name}: baseline ${value(zone.baseline_kwh)}, proposed ${value(zone.proposed_kwh)}, savings ${value(zone.savings_kwh)} (${percent})`);
  }
  return lines.join('\n');
}

module.exports = { validateInventory, estimateZone, estimateBuilding, formatReport };

if (require.main === module) {
  try {
    const inventory = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'building.json'), 'utf8'));
    console.log(formatReport(estimateBuilding(inventory)));
  } catch (error) {
    console.error(`Cannot produce lighting report: ${error.message}`);
    process.exitCode = 1;
  }
}
