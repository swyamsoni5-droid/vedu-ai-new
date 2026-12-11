const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

console.log('1. Checking backend syntax (index.js)...');
const indexSrc = fs.readFileSync('index.js', 'utf8');
new vm.Script(indexSrc, { filename: 'index.js' });

console.log('2. Checking extension syntax (vedu-ext.js)...');
const extSrc = fs.readFileSync('vedu-ext.js', 'utf8');
new vm.Script(extSrc, { filename: 'vedu-ext.js' });

console.log('3. Extracting and validating inline browser scripts...');
const htmlMatch = indexSrc.match(/`([\s\S]*<!DOCTYPE html>[\s\S]*)`/);
const html = htmlMatch ? htmlMatch[1] : indexSrc;
const scriptMatches = [...html.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/gi)];
scriptMatches.forEach((m, idx) => {
  const code = m[1].trim();
  if (!code || /type\s*=\s*["']module["']/i.test(m[0])) return;
  new vm.Script(code, { filename: `inline-script-${idx}.js` });
});

console.log('4. Verifying critical DOM IDs exist in HTML...');
const requiredIds = ['sidebar', 'historyList', 'input', 'send', 'stop'];
for (const id of requiredIds) {
  assert(html.includes(`id="${id}"`), `Missing required element id="${id}"`);
}

console.log('ALL STATIC & CONTRACT CHECKS PASSED!');
