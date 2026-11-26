'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { measure, formatMeasurement, method } = require('./measurement');
const { prompts } = require('./prompts');

const workspace = path.resolve(__dirname, '..');
const starter = path.resolve(workspace, '..', 'examples', 'starter', 'lighting.js');
const focused = Object.freeze([
  'lighting.js', 'test/lighting.test.js', 'docs/assumptions.md', 'data/building.json',
]);
const manifests = Object.freeze({
  focused,
  broad: Object.freeze([...focused, 'server.js', 'public/index.html', 'public/app.js', 'public/styles.css']),
});

function contextReport(name, root = workspace, starterFile = starter) {
  if (!Object.hasOwn(manifests, name)) throw new Error('Choose broad or focused.');
  const files = manifests[name].map((file) => {
    const sourcePath = file === 'lighting.js' ? starterFile : path.join(root, ...file.split('/'));
    let text;
    try {
      text = fs.readFileSync(sourcePath, 'utf8');
    } catch (error) {
      throw new Error(`Cannot read ${file} (${sourcePath}): ${error.message}`);
    }
    return { file, sourcePath, measurement: measure(text) };
  });
  const characters = files.reduce((total, file) => total + file.measurement.characters, 0);
  const source = {
    characters,
    bytes: files.reduce((total, file) => total + file.measurement.bytes, 0),
    estimatedTokens: Math.ceil(characters / 4),
  };
  const prompt = measure(prompts[name]);
  // The combined estimate uses the sum of individually normalized inputs, without invented separators.
  const combinedCharacters = source.characters + prompt.characters;
  return {
    name, files, source, prompt,
    combined: {
      characters: combinedCharacters,
      bytes: source.bytes + prompt.bytes,
      estimatedTokens: Math.ceil(combinedCharacters / 4),
    },
  };
}

function printReport(name) {
  const report = contextReport(name);
  console.log(`Canonical supplied-text estimate: ${name}`);
  console.log(method);
  console.log('The lighting.js attachment is measured from the preserved starter, not the current edited file.');
  console.log('These estimates are not actual Copilot attachment tokens, context window, usage, or billing; clients can alter context and add hidden material.');
  console.log('Record different attachments or follow-up prompts separately; this canonical report then does not measure your actual request.');
  for (const file of report.files) console.log(`File ${file.file}: ${formatMeasurement(file.measurement)}`);
  console.log(`Source total: ${formatMeasurement(report.source)}`);
  console.log(`Canonical prompt: ${formatMeasurement(report.prompt)}`);
  console.log(`Canonical source + prompt total: ${formatMeasurement(report.combined)}`);
  console.log(`Prompt text:\n${prompts[name]}`);
}

if (require.main === module) {
  try {
    if (process.argv.length !== 3) throw new Error('Usage: npm run workshop:context -- broad|focused');
    printReport(process.argv[2]);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { manifests, contextReport };
