'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createServer, MAX_BODY_BYTES } = require('../server');
const { estimateBuilding } = require('../lighting');
const records = require('../public/records');
const example = require('../data/building.json');
let server, base;
before(async () => {
  server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { await new Promise(resolve => server.close(resolve)); });
const post = body => fetch(`${base}/api/estimate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) });
const copy = value => structuredClone(value);

test('fixed routes, methods and example inventory', async () => {
  const inventory = await fetch(`${base}/api/inventory`);
  assert.deepEqual(await inventory.json(), example);
  assert.equal((await fetch(`${base}/`)).status, 200);
  assert.equal((await fetch(`${base}/api/estimate`)).status, 405);
  assert.equal((await fetch(`${base}/api/inventory`, { method: 'POST' })).status, 405);
  assert.equal((await fetch(`${base}/lighting.js`)).status, 404);
  assert.equal((await fetch(`${base}/api/workshop`)).status, 404);
});

test('estimate endpoint matches the exercise implementation, including empty and zero inventories', async () => {
  const fractional = copy(example); fractional.zones[0].baseline_watts = 0.123456789; fractional.zones[0].annual_hours = 4321.123;
  for (const inventory of [example, fractional, { zones: [] }, { zones: [{ ...example.zones[0], fixture_count: 0 }] }]) {
    const response = await post(inventory);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), estimateBuilding(inventory));
  }
  assert.equal(estimateBuilding({ zones: [] }).total.savings_percent, null);
});

test('malformed, invalid and oversized inputs fail without changing a previous result', async () => {
  const good = await (await post(example)).json();
  const mutations = [
    z => delete z.name, z => { z.name = ''; }, z => { z.fixture_count = '48'; },
    z => { z.fixture_count = -1; }, z => { z.fixture_count = 1.5; },
    z => { z.baseline_watts = -1; }, z => { z.proposed_watts = 'NaN'; },
    z => { z.annual_hours = null; }, z => { z.control_reduction = 1.1; },
    z => { z.control_reduction = -0.1; }, z => { z.controls_eligible = 1; },
    z => { z.emergency = 'false'; }, z => { z.baseline_watts = 1e308; },
  ];
  for (const mutate of mutations) {
    const invalid = copy(example); mutate(invalid.zones[0]);
    const response = await post(invalid); assert.equal(response.status, 400); assert.ok((await response.json()).error);
  }
  for (const body of ['{', '{"zones":[{"fixture_count":1e999}]}', '{"zones":null}', 'null']) assert.equal((await post(body)).status, 400);
  assert.equal((await post(' '.repeat(MAX_BODY_BYTES + 1))).status, 413);
  assert.deepEqual(await (await post(example)).json(), good);
});

test('snapshot owns actual inputs and results, compares all zone fields and survives serialization', () => {
  const inputs = copy(example); const result = estimateBuilding(inputs); const saved = records.capture(inputs, result);
  assert.deepEqual(saved.result, result);
  inputs.zones[0].name = 'Changed'; result.total.savings_kwh = 999;
  assert.equal(saved.inventory.zones[0].name, 'Office'); assert.equal(saved.result.total.savings_kwh, 3756);
  const restored = JSON.parse(JSON.stringify(saved));
  const now = estimateBuilding(example); now.total.savings_kwh += 864;
  assert.equal(records.compare(restored, example, now).delta.savings_kwh, 864);
  for (const [field, value] of Object.entries({ name: 'Other', fixture_count: 49, baseline_watts: 61, proposed_watts: 37, annual_hours: 2501, control_reduction: 0.21, controls_eligible: false, emergency: true })) {
    const different = copy(example); different.zones[0][field] = value;
    assert.deepEqual(records.compare(restored, different, now), { matches: false }, field);
  }
  const withWhitespace = copy(example); withWhitespace.zones[0].name = ' Office ';
  assert.equal(records.sameInputs(restored.inventory, withWhitespace), true);
  const zero = { zones: [] }; const zeroSnapshot = records.capture(zero, estimateBuilding(zero));
  assert.equal(records.compare(zeroSnapshot, zero, estimateBuilding(zero)).delta.savings_percent, null);
});

const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

test('browser: edits, errors, persistence, corrected controls, mobile and keyboard', { skip: !fs.existsSync(edge), timeout: 60000 }, async () => {
  const profile = path.join(__dirname, `.browser-test-${process.pid}-${Date.now()}`);
  fs.mkdirSync(profile);
  const browser = spawn(edge, ['--headless=new', '--disable-gpu', '--disable-background-networking', '--disable-sync', '--disable-extensions', '--disable-component-update', '--no-first-run', '--no-default-browser-check', '--remote-allow-origins=*', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
  let socket;
  try {
    const portFile = path.join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await pause(100);
    assert.ok(fs.existsSync(portFile), 'browser debugging port did not start');
    const browserPort = Number(fs.readFileSync(portFile, 'utf8').split(/\r?\n/)[0]);
    const target = await (await fetch(`http://127.0.0.1:${browserPort}/json/new?${encodeURIComponent(base)}`, { method: 'PUT' })).json();
    socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
    let next = 0; const pending = new Map();
    socket.onmessage = event => {
      const message = JSON.parse(event.data);
      if (message.id && pending.has(message.id)) {
        const { resolve, reject } = pending.get(message.id); pending.delete(message.id);
        message.error ? reject(new Error(message.error.message)) : resolve(message.result);
      }
      if (message.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: false }).catch(() => {});
    };
    function send(method, params = {}) { return new Promise((resolve, reject) => { const id = ++next; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })); }); }
    async function evaluate(expression) {
      const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
      return result.result.value;
    }
    async function wait(expression) {
      for (let i = 0; i < 100; i++) { if (await evaluate(expression)) return; await pause(100); }
      throw new Error(`Timed out waiting for ${expression}`);
    }
    async function change(selector, value) {
      await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); ${typeof value === 'boolean' ? `el.checked = ${value}` : `el.value = ${JSON.stringify(value)}`}; el.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    }
    async function calculate() {
      await evaluate(`document.querySelector('#scenario').requestSubmit()`);
      await wait(`!document.querySelector('#calculate').disabled`);
      await pause(50);
    }
    await send('Page.enable'); await send('Runtime.enable');
    await wait(`document.querySelector('#proposed')?.textContent === '5,196'`);
    assert.equal(await evaluate(`document.querySelector('#baseline').textContent`), '8,952');
    assert.equal(await evaluate(`document.querySelector('#savings').textContent`), '3,756');
    assert.equal(await evaluate(`document.querySelector('#existing-meter').value`), 8952);
    assert.equal(await evaluate(`document.querySelector('#proposed-meter').value`), 5196);
    await change('.zone:first-child [name=control_reduction]', '0'); await calculate();
    assert.equal(await evaluate(`document.querySelector('#proposed').textContent`), '5,196');
    await change('.zone:first-child [name=control_reduction]', '20'); await calculate();
    await evaluate(`document.querySelector('#capture').click()`);
    const saved = await evaluate(`localStorage.getItem('lighting-estimator-before-fix-v1')`);
    assert.ok(saved); assert.equal(JSON.parse(saved).result.total.savings_kwh, 3756);
    await change('.zone:first-child [name=fixture_count]', '-1'); await calculate();
    assert.equal(await evaluate(`document.querySelector('#error').hidden`), false);
    assert.equal(await evaluate(`document.querySelector('#savings').textContent`), '3,756');
    assert.equal(await evaluate(`localStorage.getItem('lighting-estimator-before-fix-v1')`), saved);
    await change('.zone:first-child [name=fixture_count]', '49');
    assert.match(await evaluate(`document.querySelector('#snapshot-status').textContent`), /different inputs/i);
    assert.equal(await evaluate(`document.querySelector('#comparison-table-wrap').hidden`), true);
    await evaluate(`document.querySelector('#restore').click()`);
    await pause(100);
    assert.equal(await evaluate(`document.querySelector('.zone:first-child [name=fixture_count]').value`), '49');
    await change('.zone:first-child [name=fixture_count]', '48');
    await new Promise(resolve => server.close(resolve));
    const fixed = require('../../examples/reference/lighting').estimateBuilding;
    server = createServer(fixed);
    const port = Number(new URL(base).port);
    await new Promise(resolve => server.listen(port, '127.0.0.1', resolve));
    await send('Page.reload');
    await wait(`document.querySelector('#proposed')?.textContent === '4,332'`);
    assert.equal(await evaluate(`localStorage.getItem('lighting-estimator-before-fix-v1')`), saved);
    assert.equal(await evaluate(`document.querySelector('#savings').textContent`), '4,620');
    assert.equal(await evaluate(`document.querySelector('#comparison-table-wrap').hidden`), false);
    await change('.zone:last-child [name=controls_eligible]', true); await calculate();
    let zones = await evaluate(`Array.from(document.querySelectorAll('#result-rows tr'), r => Array.from(r.cells, c => c.textContent))`);
    assert.equal(zones[0][2], '3,456'); assert.equal(zones[1][2], '876');
    await change('.zone:first-child [name=control_reduction]', '0');
    await change('.zone:last-child [name=control_reduction]', '0'); await calculate();
    zones = await evaluate(`Array.from(document.querySelectorAll('#result-rows tr'), r => Array.from(r.cells, c => c.textContent))`);
    assert.equal(zones[0][2], '4,320'); assert.equal(zones[1][2], '876');
    await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 1, mobile: true });
    assert.equal(await evaluate(`document.documentElement.scrollWidth <= window.innerWidth`), true);
    await evaluate(`document.body.focus()`);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    assert.ok(await evaluate(`document.activeElement.tagName === 'BUTTON' || document.activeElement.tagName === 'INPUT'`));
  } finally {
    if (socket) socket.close();
    browser.kill();
    await new Promise(resolve => { if (browser.exitCode !== null) resolve(); else { browser.once('exit', resolve); setTimeout(resolve, 3000); } });
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
});
