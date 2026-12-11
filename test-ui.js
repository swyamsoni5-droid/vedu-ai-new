const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

console.log('1. Checking backend syntax (index.js)...');
const serverCode = fs.readFileSync('index.js', 'utf8');
new vm.Script(serverCode);

console.log('2. Checking extension syntax (vedu-ext.js)...');
if (fs.existsSync('vedu-ext.js')) {
  const extCode = fs.readFileSync('vedu-ext.js', 'utf8');
  new vm.Script(extCode);
}

console.log('3. Checking UI structure (index.html or index.js)...');
const uiSource = fs.existsSync('index.html')
  ? fs.readFileSync('index.html', 'utf8')
  : serverCode;

assert(uiSource.includes('id="sidebar"'), 'Missing #sidebar in UI');
assert(uiSource.includes('id="input"'), 'Missing #input in UI');
assert(uiSource.includes('id="send"'), 'Missing #send in UI');

console.log('All syntax and UI checks passed!');
