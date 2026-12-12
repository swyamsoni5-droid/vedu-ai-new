const fs = require('fs');
const assert = require('assert');

const html = fs.readFileSync('index.html', 'utf8');
assert(html.includes('VEDU AI'), 'index.html missing title');
assert(html.includes('vedu-ext.js'), 'index.html missing vedu-ext.js script');

if (fs.existsSync('vedu-ext.js')) {
  const ext = fs.readFileSync('vedu-ext.js', 'utf8');
  new Function(ext);
}

console.log('UI syntax and contract checks passed!');
