const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { existsSync } = require('node:fs');

for (const file of ['index.js', 'vedu-ext.js']) {
  test(file + ' parses without syntax errors', () => {
    assert.ok(existsSync(file), file + ' must exist');
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr || result.stdout || 'node --check failed');
  });
}
