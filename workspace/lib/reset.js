'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const workspace = path.resolve(__dirname, '..');
const starter = path.resolve(workspace, '..', 'examples', 'starter', 'lighting.js');

function requireRegularFile(file) {
  const stat = fs.lstatSync(file);
  if (!stat.isFile()) throw new Error(`Not a regular file: ${file}`);
}

function readStarter(file) {
  const contents = fs.readFileSync(file);
  const source = contents.toString('utf8');
  const begin = '// BEGIN WORKSHOP FUNCTION';
  const end = '// END WORKSHOP FUNCTION';
  if (source.indexOf(begin) < 0 || source.indexOf(begin) !== source.lastIndexOf(begin) ||
      source.indexOf(end) < source.indexOf(begin) || source.indexOf(end) !== source.lastIndexOf(end) ||
      !/function\s+estimateZone\s*\(\s*zone\s*\)/.test(source.slice(source.indexOf(begin), source.indexOf(end)))) {
    throw new Error(`Preserved starter is missing its unique exercise function: ${file}`);
  }
  try { new vm.Script(source, { filename: file }); }
  catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new Error(`Preserved starter has invalid JavaScript: ${error.message}`);
  }
  return contents;
}

function reset({ confirmed, root = workspace, starterFile = starter }) {
  if (!confirmed) throw new Error('Reset restores the entire lighting.js file. Pass --confirm to proceed.');
  const current = path.resolve(root, 'lighting.js');
  const workshop = path.resolve(root, 'workshop');
  const results = path.join(workshop, 'results');
  const backup = path.join(results, 'lighting.backup.js');
  requireRegularFile(starterFile);
  const starterContents = readStarter(starterFile);
  requireRegularFile(current);
  if (!fs.lstatSync(workshop).isDirectory()) throw new Error(`Not a directory: ${workshop}`);
  try {
    fs.mkdirSync(results);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  if (!fs.lstatSync(results).isDirectory()) throw new Error(`Not a directory: ${results}`);
  try {
    fs.copyFileSync(current, backup, fs.constants.COPYFILE_EXCL);
  } catch (error) {
    if (error.code === 'EEXIST') {
      throw new Error(`Backup already exists; move or preserve it before resetting: ${backup}`);
    }
    throw error;
  }
  try {
    fs.writeFileSync(current, starterContents);
  } catch (error) {
    throw new Error(`Backup saved at ${backup}, but restore failed: ${error.message}`);
  }
  return backup;
}

if (require.main === module) {
  try {
    if (process.argv.length !== 3 || process.argv[2] !== '--confirm') {
      throw new Error('Reset restores the entire lighting.js file. Usage: npm run workshop:reset -- --confirm');
    }
    const backup = reset({ confirmed: true });
    console.log(`Backup saved: ${backup}`);
    console.log('Restored only lighting.js from the preserved starter.');
  } catch (error) {
    console.error(`Reset failed: ${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = { reset };
