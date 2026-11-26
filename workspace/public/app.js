'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const records = window.SnapshotRecords;
  const storageKey = 'lighting-estimator-before-fix-v1';
  const fields = [
    ['name', 'Zone name', 'text'], ['fixture_count', 'Fixture count', 'number'],
    ['baseline_watts', 'Existing watts / fixture', 'number'], ['proposed_watts', 'Proposed watts / fixture', 'number'],
    ['annual_hours', 'Annual hours', 'number'], ['control_reduction', 'Controls reduction (%)', 'number'],
  ];
  let example, current, snapshot, revision = 0, storageAvailable = true;
  const format = n => n === null ? 'N/A' : new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n);
  const showError = text => { $('error').textContent = text; $('error').hidden = !text; };
  function storageError(error) {
    storageAvailable = false;
    $('storage-error').textContent = `Browser storage is unavailable; the before-code-fix result cannot be saved or changed. ${error.message}`;
    $('storage-error').hidden = false;
  }
  function readSnapshot() {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return null;
      const saved = JSON.parse(raw);
      if (saved.version !== 1 || !Array.isArray(saved.inventory?.zones) || !Array.isArray(saved.result?.zones) || !saved.result?.total ||
          ['baseline_kwh', 'proposed_kwh', 'savings_kwh'].some(key => !Number.isFinite(saved.result.total[key])) ||
          !(saved.result.total.savings_percent === null || Number.isFinite(saved.result.total.savings_percent))) throw new Error('The saved result is invalid.');
      records.normalize(saved.inventory);
      return saved;
    } catch (error) { storageError(error); return null; }
  }
  function createZone(zone) {
    const fieldset = document.createElement('fieldset');
    fieldset.className = 'zone';
    const legend = document.createElement('legend');
    fieldset.append(legend);
    const grid = document.createElement('div'); grid.className = 'zone-grid';
    for (const [key, title, type] of fields) {
      const label = document.createElement('label'); label.textContent = title;
      const input = document.createElement('input'); input.type = type; input.name = key; input.required = true;
      if (type === 'number') { input.min = '0'; input.step = key === 'fixture_count' ? '1' : 'any'; }
      if (key === 'control_reduction') {
        input.max = '100'; input.value = String(zone[key] * 100);
        input.dataset.initialPercent = input.value; input.dataset.initialReduction = String(zone[key]);
      } else input.value = String(zone[key]);
      label.append(input); grid.append(label);
    }
    fieldset.append(grid);
    const flags = document.createElement('div'); flags.className = 'flags';
    for (const [key, title] of [['controls_eligible', 'Controls eligible'], ['emergency', 'Emergency lighting']]) {
      const label = document.createElement('label'); const input = document.createElement('input');
      input.type = 'checkbox'; input.name = key; input.checked = zone[key]; label.append(input, document.createTextNode(title)); flags.append(label);
    }
    const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'secondary'; remove.textContent = 'Remove zone';
    remove.addEventListener('click', () => { fieldset.remove(); renumber(); changed(); }); flags.append(remove);
    fieldset.append(flags); $('zones').append(fieldset); renumber();
  }
  function renumber() { [...$('zones').children].forEach((zone, i) => { zone.querySelector('legend').textContent = `Zone ${i + 1}`; zone.querySelector('button').setAttribute('aria-label', `Remove zone ${i + 1}`); }); }
  function inventoryFromForm() {
    const zones = [...$('zones').children].map((element, index) => {
      const zone = {};
      for (const [key, title, type] of fields) {
        const input = element.querySelector(`[name="${key}"]`); const raw = input.value.trim();
        if (type === 'text') {
          if (!raw) throw new Error(`Zone ${index + 1}: ${title} is required.`);
          zone[key] = raw; continue;
        }
        if (!raw || !input.validity.valid || !Number.isFinite(Number(raw))) throw new Error(`Zone ${index + 1}: enter a valid ${title.toLowerCase()}.`);
        const number = Number(raw);
        if (number < 0 || (key === 'fixture_count' && !Number.isInteger(number)) || (key === 'control_reduction' && number > 100)) throw new Error(`Zone ${index + 1}: ${title} is out of range.`);
        zone[key] = key === 'control_reduction' ? (raw === input.dataset.initialPercent ? Number(input.dataset.initialReduction) : number / 100) : number;
      }
      for (const key of ['controls_eligible', 'emergency']) zone[key] = element.querySelector(`[name="${key}"]`).checked;
      return zone;
    });
    return { ...example, zones };
  }
  function cell(row, text) { const td = document.createElement('td'); td.textContent = text; row.append(td); }
  function renderResult(result) {
    const t = result.total;
    $('baseline').textContent = format(t.baseline_kwh); $('proposed').textContent = format(t.proposed_kwh);
    $('savings').textContent = format(t.savings_kwh); $('percent').textContent = t.savings_percent === null ? 'N/A' : `${format(t.savings_percent)}%`;
    $('result-rows').replaceChildren();
    for (const zone of result.zones) {
      const row = document.createElement('tr');
      cell(row, zone.name); cell(row, format(zone.baseline_kwh)); cell(row, format(zone.proposed_kwh)); cell(row, format(zone.savings_kwh)); cell(row, zone.savings_percent === null ? 'N/A' : `${format(zone.savings_percent)}%`);
      $('result-rows').append(row);
    }
    const maximum = Math.max(t.baseline_kwh, t.proposed_kwh, 1);
    for (const [id, value] of [['existing-meter', t.baseline_kwh], ['proposed-meter', t.proposed_kwh]]) {
      $(id).max = maximum;
      $(id).value = value;
      $(id).textContent = `${format(value)} kWh/year`;
    }
    $('energy-comparison').textContent = `Existing installation: ${format(t.baseline_kwh)} kWh/year. Proposed upgrade: ${format(t.proposed_kwh)} kWh/year.`;
  }
  function renderComparison() {
    $('capture').disabled = !!snapshot || !current || current.revision !== revision || !storageAvailable;
    $('recapture').hidden = !snapshot; $('recapture').disabled = !current || current.revision !== revision || !storageAvailable;
    $('reset-snapshot').hidden = !snapshot; $('reset-snapshot').disabled = !storageAvailable;
    $('comparison-table-wrap').hidden = true;
    if (!snapshot) { $('snapshot-status').textContent = 'No before-code-fix result saved.'; return; }
    let inputs;
    try { inputs = inventoryFromForm(); } catch { $('snapshot-status').textContent = 'Fix the input errors and recalculate to compare results.'; return; }
    if (!records.sameInputs(snapshot.inventory, inputs)) { $('snapshot-status').textContent = 'Different inputs: not a controlled comparison.'; return; }
    if (!current || current.revision !== revision) { $('snapshot-status').textContent = 'Inputs match the saved result. Calculate to compare.'; return; }
    const comparison = records.compare(snapshot, current.inventory, current.result);
    $('snapshot-status').textContent = 'Inputs match. Changes compare the saved result with the current calculation.';
    $('comparison-rows').replaceChildren();
    for (const [key, label] of [['baseline_kwh', 'Existing energy (kWh/year)'], ['proposed_kwh', 'Proposed energy (kWh/year)'], ['savings_kwh', 'Annual savings (kWh/year)'], ['savings_percent', 'Savings percentage (percentage points)']]) {
      const row = document.createElement('tr'); cell(row, label); cell(row, format(snapshot.result.total[key])); cell(row, format(current.result.total[key])); cell(row, format(comparison.delta[key])); $('comparison-rows').append(row);
    }
    $('comparison-table-wrap').hidden = false;
  }
  function changed() {
    revision++;
    if (current) $('result-status').textContent = 'Inputs changed. The displayed result is from the last calculation; recalculate to update it.';
    renderComparison();
  }
  async function calculate(event) {
    event.preventDefault(); showError('');
    let inventory;
    try { inventory = inventoryFromForm(); } catch (error) { showError(error.message); renderComparison(); return; }
    const started = revision;
    $('calculate').disabled = true;
    try {
      const response = await fetch('/api/estimate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(inventory) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Calculation failed.');
      if (started !== revision) return;
      current = { inventory, result, revision }; renderResult(result); $('result-status').textContent = 'Calculated from the current inputs.'; renderComparison();
    } catch (error) { showError(`Could not calculate: ${error.message}`); }
    finally { $('calculate').disabled = false; }
  }
  function save(recapture) {
    if (!storageAvailable || !current || current.revision !== revision || (snapshot && !recapture)) return;
    if (recapture && !window.confirm('Replace the saved before-code-fix result with the current inputs and result?')) return;
    const next = records.capture(current.inventory, current.result);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); snapshot = next; renderComparison(); }
    catch (error) { storageError(error); renderComparison(); }
  }
  $('scenario').addEventListener('submit', calculate);
  $('scenario').addEventListener('input', changed);
  $('scenario').addEventListener('change', event => { if (event.target.type === 'checkbox') changed(); });
  $('add-zone').addEventListener('click', () => { createZone({ name: 'New zone', fixture_count: 0, baseline_watts: 0, proposed_watts: 0, annual_hours: 0, control_reduction: 0, controls_eligible: false, emergency: false }); changed(); $('zones').lastElementChild.querySelector('input').focus(); });
  $('restore').addEventListener('click', () => {
    let edited = true;
    try { edited = !records.sameInputs(inventoryFromForm(), example); } catch { /* Invalid edits also need confirmation. */ }
    if (edited && !window.confirm('Discard your edited inputs and restore the example?')) return;
    $('zones').replaceChildren(); example.zones.forEach(createZone); changed(); showError('');
  });
  $('capture').addEventListener('click', () => save(false));
  $('recapture').addEventListener('click', () => save(true));
  $('reset-snapshot').addEventListener('click', () => {
    if (!storageAvailable || !window.confirm('Delete the saved before-code-fix result?')) return;
    try { localStorage.removeItem(storageKey); snapshot = null; renderComparison(); } catch (error) { storageError(error); renderComparison(); }
  });
  async function init() {
    snapshot = readSnapshot();
    try {
      const response = await fetch('/api/inventory'); const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Cannot load example inventory.');
      example = data; data.zones.forEach(createZone); renderComparison();
      $('scenario').requestSubmit();
    } catch (error) { showError(`Could not load example inputs: ${error.message}`); $('calculate').disabled = true; $('restore').disabled = true; $('add-zone').disabled = true; }
  }
  init();
})();
