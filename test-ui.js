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
const htmlMatch = indexSrc.match(/app\.get\('\/',\s*\(c\)\s*=>\s*c\.html\(`([\s\S]*?)`\)\);/);
assert(htmlMatch, 'HTML template not found in index.js');
const html = htmlMatch[1];

const scriptMatches = [...html.matchAll(/<script(?:\s+type="([^"]*)")?>([\s\S]*?)<\/script>/g)];
assert(scriptMatches.length >= 2, 'Expected inline scripts in HTML');

scriptMatches.forEach((m, idx) => {
  const type = m[1] || 'text/javascript';
  const code = m[2].trim();
  if (!code) return;
  if (type === 'module') {
    // Strip import statements for syntax validation in VM
    const stripped = code.replace(/^\s*import\s+[\s\S]*?;\s*$/gm, '');
    new vm.Script(stripped, { filename: `inline-module-${idx}.js` });
  } else {
    new vm.Script(code, { filename: `inline-script-${idx}.js` });
  }
});

console.log('4. Verifying critical DOM IDs and handlers exist in HTML...');
const requiredIds = [
  'sidebar', 'sidebarBackdrop', 'historyList', 'messages', 'welcome', 'chat',
  'input', 'send', 'stop', 'attachMenu', 'docInput', 'galleryInput', 'cameraInput',
  'imgPreviewBar', 'imgPreviewThumb', 'imgPreviewName', 'voiceScreen', 'voiceStatus',
  'voiceMic', 'voiceInput', 'vedu-plugins-modal', 'vedu-tool-modal', 'vedu-side-modal',
  'vedu-auth-overlay', 'gemini-avatar-btn', 'gemini-profile-menu'
];
for (const id of requiredIds) {
  assert(html.includes(`id="${id}"`), `Missing required DOM element id="${id}"`);
}

const requiredHandlers = [
  'veduSidebarAction', 'toggleMenu', 'closeSidebar', 'newChat',
  'openGalleryPicker', 'openCameraPicker', 'openDocPicker', 'openPluginsPanel',
  'openVoiceMode', 'closeVoiceMode', 'sendMessage', 'stopMessage',
  'veduCreateProject', 'veduOpenProject', 'veduDeleteProject',
  'veduOpenLibraryFile', 'veduDeleteLibraryFile', 'veduSetTheme'
];
for (const fn of requiredHandlers) {
  assert(html.includes(`function ${fn}`), `Missing handler function ${fn}`);
}

// Verify auth middleware comes BEFORE /api/chat
const authPos = indexSrc.indexOf("app.use('/api/*'");
const chatPos = indexSrc.indexOf("app.post('/api/chat'");
assert(authPos > 0 && authPos < chatPos, 'Auth middleware must be registered BEFORE /api/chat');

console.log('ALL STATIC & CONTRACT CHECKS PASSED!');
