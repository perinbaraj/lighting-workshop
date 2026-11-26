(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SnapshotRecords = factory();
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const fields = ['name', 'fixture_count', 'baseline_watts', 'proposed_watts', 'annual_hours', 'control_reduction', 'controls_eligible', 'emergency'];
  function normalize(inventory) {
    return { zones: inventory.zones.map(zone => Object.fromEntries(fields.map(field => [field, field === 'name' ? zone.name.trim() : zone[field]]))) };
  }
  function sameInputs(a, b) { return JSON.stringify(normalize(a)) === JSON.stringify(normalize(b)); }
  function capture(inventory, result) {
    return JSON.parse(JSON.stringify({ version: 1, inventory: normalize(inventory), result }));
  }
  function compare(snapshot, inventory, result) {
    if (!sameInputs(snapshot.inventory, inventory)) return { matches: false };
    return { matches: true, delta: {
      baseline_kwh: result.total.baseline_kwh - snapshot.result.total.baseline_kwh,
      proposed_kwh: result.total.proposed_kwh - snapshot.result.total.proposed_kwh,
      savings_kwh: result.total.savings_kwh - snapshot.result.total.savings_kwh,
      savings_percent: result.total.savings_percent === null || snapshot.result.total.savings_percent === null ? null : result.total.savings_percent - snapshot.result.total.savings_percent,
    } };
  }
  return { normalize, sameInputs, capture, compare };
});
