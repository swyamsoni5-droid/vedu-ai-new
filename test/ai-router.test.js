'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { routeRequest, getLatestUserText } = require('../ai-router');

test('routes ordinary chat to the fast model', () => {
  const route = routeRequest([{ role: 'user', text: 'Hello, how are you?' }]);
  assert.equal(route.task, 'general');
  assert.equal(route.model, 'gemini-3.5-flash-lite');
  assert.equal(route.useSearch, false);
});

test('routes complex reasoning to the reasoning model', () => {
  const route = routeRequest([{ role: 'user', text: 'Analyze the architecture and explain trade-offs step by step.' }]);
  assert.equal(route.task, 'reasoning');
  assert.equal(route.model, 'gemini-3.8-flash');
});

test('routes coding requests to software engineering instructions', () => {
  const route = routeRequest([{ role: 'user', text: 'Help me fix this JavaScript API bug.' }]);
  assert.equal(route.task, 'coding');
  assert.match(route.instruction, /software engineering/);
});

test('routes current information to grounded web search', () => {
  const route = routeRequest([{ role: 'user', text: 'What is the latest market price today?' }]);
  assert.equal(route.task, 'research');
  assert.equal(route.useSearch, true);
});

test('honours explicit web search and thinking switches', () => {
  const route = routeRequest([{ role: 'user', text: 'Explain photosynthesis.' }], { browseWeb: true, thinkingMode: true });
  assert.equal(route.useSearch, true);
  assert.equal(route.model, 'gemini-3.8-flash');
});

test('detects study mode and latest user message', () => {
  const messages = [
    { role: 'user', text: 'old question' },
    { role: 'model', text: 'answer' },
    { role: 'user', text: 'Act as VEDU Study Mode and teach me algebra.' }
  ];
  assert.equal(getLatestUserText(messages), messages[2].text);
  assert.equal(routeRequest(messages).task, 'study');
});
