'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { measure, formatMeasurement, method } = require('./measurement');

const names = Object.freeze([
  'response-detailed', 'response-bounded', 'history', 'handoff',
  'prompt-broad', 'prompt-focused', 'prompt-detailed', 'prompt-bounded',
]);
const results = path.resolve(__dirname, '..', 'workshop', 'results');

function measureResult(name, directory = results) {
  if (!names.includes(name)) throw new Error(`Choose one of: ${names.join(', ')}.`);
  const file = path.resolve(directory, `${name}.txt`);
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (error) {
    throw new Error(`Participant text unavailable: cannot read ${file}: ${error.message}`);
  }
  return { file, measurement: measure(text) };
}

if (require.main === module) {
  try {
    if (process.argv.length !== 3) throw new Error(`Usage: npm run workshop:measure -- <${names.join('|')}>`);
    const result = measureResult(process.argv[2]);
    console.log(`Participant-entered text: ${result.file}`);
    console.log(method);
    console.log(`Visible text estimate: ${formatMeasurement(result.measurement)}`);
    console.log('Not actual Copilot usage or billing; attachments, hidden context, and uncopied conversation are not included.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { names, measureResult };
