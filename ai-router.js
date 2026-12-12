'use strict';

const FAST_MODEL = 'gemini-3.5-flash-lite';
const REASONING_MODEL = 'gemini-3.8-flash';

function getLatestUserText(messages) {
  if (!Array.isArray(messages)) return '';
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const item = messages[i];
    if (item && item.role !== 'model' && item.role !== 'assistant') {
      return String(item.text || '').slice(0, 12000);
    }
  }
  return '';
}

function routeRequest(messages, options = {}) {
  const question = getLatestUserText(messages);
  const text = question.toLowerCase();
  const study = /act as vedu study mode|\b(study mode|teach me|quiz me|explain this chapter)\b/i.test(question);
  const coding = /\b(code|coding|program|programming|debug|bug|stack trace|api|javascript|typescript|python|html|css|sql|github|refactor|compile|build error)\b/i.test(text);
  const research = /\b(research|sources|cite|citation|compare sources|fact.?check|verify|latest|today|current|live|breaking|news|weather|forecast|score|price|rate|market|result|2026)\b|aaj|abhi|taaza|khabar|mausam|bhav|daam|nateeja/i.test(text);
  const complex = /\b(analy[sz]e|reason|compare|architecture|strategy|step[- ]by[- ]step|derive|prove|complex|detailed|deep dive|code review|refactor|explain why|pros and cons|trade.?off)\b/i.test(text);
  const useSearch = options.browseWeb === true || research;
  let task = 'general';
  if (study) task = 'study';
  else if (research) task = 'research';
  else if (coding) task = 'coding';
  else if (complex || options.thinkingMode === true) task = 'reasoning';

  const useReasoningModel = study || complex || options.thinkingMode === true || (coding && /\b(debug|architecture|refactor|code review|build error)\b/i.test(text));
  const model = useReasoningModel ? REASONING_MODEL : FAST_MODEL;
  const helpfulness = 'General response standard: Be maximally helpful, direct, and practical. Do not refuse a request merely because its topic is sensitive, controversial, technical, or unfamiliar. For lawful, benign, educational, and defensive requests, answer the actual question with useful detail. If only one part of a request would enable serious harm, privacy invasion, unauthorized access, or wrongdoing, decline only that part briefly and still answer the safe parts with a practical alternative. Be honest about uncertainty, capabilities, and provider limits; never claim a feature is free or unlimited unless verified.';
  const instructions = {
    general: 'Task route: general conversation. Answer directly, naturally, and in the user’s language. Ask a concise clarification only when necessary.',
    coding: 'Task route: software engineering. Inspect the stated requirements carefully, provide correct and secure code, explain assumptions, and do not claim code was run unless it was actually tested.',
    reasoning: 'Task route: deep reasoning. Break complex work into clear steps internally, check assumptions and edge cases, then present a well-structured conclusion with uncertainty stated honestly.',
    research: 'Task route: research. Prefer current, verifiable information. Distinguish confirmed facts from estimates and include source links when search grounding is available. Never invent citations.',
    study: 'Task route: study. Teach progressively, explain concepts in simple language, use examples, and check understanding when appropriate.'
  };
  return { task, model, useSearch, instruction: helpfulness + '\n' + instructions[task] };
}

module.exports = { routeRequest, getLatestUserText };
