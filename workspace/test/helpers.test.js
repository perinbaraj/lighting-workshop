'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { measure, normalizeText } = require('../lib/measurement');
const { manifests, contextReport } = require('../lib/context');
const { prompts } = require('../lib/prompts');
const { names, measureResult } = require('../lib/measure');
const { reset } = require('../lib/reset');

const workspace = path.resolve(__dirname, '..');

function fixture(t) {
  const root = fs.mkdtempSync(path.join(__dirname, '.helpers-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

function write(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, value);
}

test('measurement normalizes NFC, line endings and trailing newlines, counting code points and bytes', () => {
  assert.equal(normalizeText('e\u0301\r\n😀\r\n\n'), 'é\n😀\n');
  assert.deepEqual(measure('e\u0301\r\n😀\r\n\n'), { characters: 4, bytes: 8, estimatedTokens: 1 });
  assert.deepEqual(measure('\r\n'), { characters: 0, bytes: 0, estimatedTokens: 0 });
  assert.deepEqual(measure('abcd'), { characters: 5, bytes: 5, estimatedTokens: 2 });
});

test('canonical manifests include actual learner files and use preserved starter for both reports', (t) => {
  assert.deepEqual(manifests.focused, ['lighting.js', 'test/lighting.test.js', 'docs/assumptions.md', 'data/building.json']);
  assert.deepEqual(manifests.broad, [...manifests.focused, 'server.js', 'public/index.html', 'public/app.js', 'public/styles.css']);
  const guide = fs.readFileSync(path.join(workspace, 'README.md'), 'utf8');
  for (const [name, prompt] of Object.entries(prompts)) {
    assert.ok(guide.includes(`> ${prompt}`), `${name} prompt differs from the participant guide`);
  }
  const root = fixture(t);
  const starter = path.join(root, 'preserved.js');
  write(starter, 'starter');
  for (const file of manifests.broad) write(path.join(root, ...file.split('/')), file === 'lighting.js' ? 'edited' : file);
  for (const name of ['broad', 'focused']) {
    const report = contextReport(name, root, starter);
    assert.deepEqual(report.files.map((file) => file.file), manifests[name]);
    assert.deepEqual(report.files[0].measurement, measure('starter'));
    assert.deepEqual(report.prompt, measure(prompts[name]));
    assert.equal(report.source.characters, report.files.reduce((sum, file) => sum + file.measurement.characters, 0));
    assert.equal(report.source.bytes, report.files.reduce((sum, file) => sum + file.measurement.bytes, 0));
    assert.equal(report.source.estimatedTokens, Math.ceil(report.source.characters / 4));
    assert.equal(report.combined.characters, report.source.characters + report.prompt.characters);
    assert.equal(report.combined.estimatedTokens, Math.ceil(report.combined.characters / 4));
  }
  fs.unlinkSync(path.join(root, 'docs', 'assumptions.md'));
  assert.throws(() => contextReport('focused', root, starter), /Cannot read docs\/assumptions\.md/);
  fs.unlinkSync(starter);
  assert.throws(() => contextReport('focused', root, starter), /Cannot read lighting\.js/);
  assert.throws(() => contextReport('unrecognized', root, starter), /Choose broad or focused/);
});

test('participant measurements use only named files and missing observations are unavailable', (t) => {
  const root = fixture(t);
  assert.deepEqual(names, ['response-detailed', 'response-bounded', 'history', 'handoff', 'prompt-broad', 'prompt-focused', 'prompt-detailed', 'prompt-bounded']);
  for (const name of names) {
    assert.throws(() => measureResult(name, root), /Participant text unavailable/);
    const file = path.join(root, `${name}.txt`);
    write(file, 'actual response\r\n');
    assert.deepEqual(measureResult(name, root), { file, measurement: measure('actual response\r\n') });
  }
  assert.throws(() => measureResult('../other', root), /Choose one of/);
});

test('reset needs confirmation and a starter; preserves unrelated files and never overwrites backup', (t) => {
  const root = fixture(t);
  const starter = path.join(root, 'starter.js');
  const current = path.join(root, 'lighting.js');
  const workshop = path.join(root, 'workshop');
  const backup = path.join(workshop, 'results', 'lighting.backup.js');
  const notes = path.join(workshop, 'worksheet.md');
  const snapshot = path.join(workshop, 'snapshot.json');
  write(current, 'edited entire lighting file');
  write(notes, 'participant notes');
  write(snapshot, 'saved result');
  assert.throws(() => reset({ confirmed: false, root, starterFile: starter }), /--confirm/);
  assert.throws(() => reset({ confirmed: true, root, starterFile: starter }), /ENOENT/);
  assert.equal(fs.readFileSync(current, 'utf8'), 'edited entire lighting file');
  assert.equal(fs.existsSync(backup), false);
  write(starter, 'not the workshop starter');
  assert.throws(() => reset({ confirmed: true, root, starterFile: starter }), /missing its unique exercise function/);
  write(starter, '// BEGIN WORKSHOP FUNCTION\nfunction estimateZone(zone) {\n// END WORKSHOP FUNCTION\n');
  assert.throws(() => reset({ confirmed: true, root, starterFile: starter }), /invalid JavaScript/);
  assert.equal(fs.readFileSync(current, 'utf8'), 'edited entire lighting file');
  assert.equal(fs.existsSync(backup), false);
  const starterContents = fs.readFileSync(path.resolve(workspace, '..', 'examples', 'starter', 'lighting.js'));
  write(starter, starterContents);
  assert.equal(reset({ confirmed: true, root, starterFile: starter }), backup);
  assert.equal(fs.readFileSync(backup, 'utf8'), 'edited entire lighting file');
  assert.deepEqual(fs.readFileSync(current), starterContents);
  assert.equal(fs.readFileSync(notes, 'utf8'), 'participant notes');
  assert.equal(fs.readFileSync(snapshot, 'utf8'), 'saved result');
  write(current, 'second edit');
  assert.throws(() => reset({ confirmed: true, root, starterFile: starter }), /Backup already exists/);
  assert.equal(fs.readFileSync(current, 'utf8'), 'second edit');
  assert.equal(fs.readFileSync(backup, 'utf8'), 'edited entire lighting file');
});

test('CLI refuses missing measurement, invalid names and reset without confirmation', () => {
  for (const [script, args, expected] of [
    ['measure.js', ['history'], /Participant text unavailable/],
    ['measure.js', ['../lighting'], /Choose one of/],
    ['reset.js', [], /--confirm/],
    ['context.js', ['unknown'], /Choose broad or focused/],
  ]) {
    // History may legitimately exist in a participant's workspace; use a fixture for that case instead.
    if (script === 'measure.js' && args[0] === 'history' && fs.existsSync(path.join(workspace, 'workshop', 'results', 'history.txt'))) continue;
    const result = spawnSync(process.execPath, [path.join(workspace, 'lib', script), ...args], { encoding: 'utf8' });
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, expected);
  }
});
