import { estimateTokens } from './tokens';

/*
 * Client-side prompt analysis — no API calls, nothing leaves the browser.
 * Scores the prompt against task categories via lexical + structural
 * signals, then estimates complexity and expected output length.
 */

export const CATEGORIES = {
  coding: { label: 'Coding & Debugging', icon: '⌨️' },
  research: { label: 'Research & Analysis', icon: '🔬' },
  study: { label: 'Studying & Explanation', icon: '📚' },
  writing: { label: 'Writing & Editing', icon: '✍️' },
  math: { label: 'Math & Logic', icon: '🧮' },
  summarize: { label: 'Summarization', icon: '📋' },
  extraction: { label: 'Data Extraction', icon: '🗂️' },
  brainstorm: { label: 'Brainstorming & Ideas', icon: '💡' },
  conversation: { label: 'General / Conversation', icon: '💬' },
};

const RULES = [
  // [category, points, regex, human-readable signal]
  ['coding', 5, /```|\bdef |\bfunction\b|\bconst |\bimport (?![a-z]+ tax)|\bclass \w+|<\/?[a-z]+>|\bSELECT\b.*\bFROM\b/i, 'contains code'],
  ['coding', 3, /\b(bug|debug|error|exception|stack ?trace|refactor|unit test|regex|compil|typescript|python|javascript|react|sql|api endpoint|npm|git)\b/i, 'programming vocabulary'],
  ['coding', 2, /\b(fix|implement|optimize|deploy)\b.{0,40}\b(code|function|script|component|query|app)\b/i, 'asks for code work'],
  ['math', 4, /\b(solve|integral|derivative|equation|theorem|proof|probability|matrix|algebra|calculus)\b/i, 'math vocabulary'],
  ['math', 3, /[∑∫√π≤≥≠±]|\$.*[=^].*\$|\b\d+\s*[x×]\s*\d+\b/, 'mathematical notation'],
  ['research', 4, /\b(research|compare|versus|vs\.?|pros and cons|analyz|evaluate|investigate|literature|sources?|cite|citations?|evidence)\b/i, 'research verbs'],
  ['research', 2, /\b(latest|current|recent|2\d{3}|market|trends?|industry|competitors?)\b/i, 'asks about current information'],
  ['study', 4, /\b(explain|teach me|what is|what are|how does|how do|why does|understand|learn|study|ELI5|in simple terms|step[- ]by[- ]step for|quiz me|flashcards?|exam|homework)\b/i, 'learning-oriented phrasing'],
  ['study', 2, /\blike i'?m (a )?(five|5|beginner|new)\b/i, 'asks for beginner level'],
  ['writing', 4, /\b(write|draft|compose|rewrite|rephrase|edit|proofread)\b.{0,50}\b(essay|blog|article|story|poem|email|letter|caption|post|copy|bio|speech|cover letter|resume)\b/i, 'asks for written content'],
  ['writing', 3, /\b(tone|persuasive|formal|casual|storytelling|narrative|catchy|headline)\b/i, 'style/tone requirements'],
  ['summarize', 5, /\b(summariz|tl;?dr|key (points|takeaways)|condense|shorten|bullet points? of|main ideas?)\b/i, 'asks for a summary'],
  ['extraction', 5, /\b(extract|parse|convert to|as json|to csv|into a table|structured|list all|pull out)\b/i, 'asks for structured extraction'],
  ['brainstorm', 4, /\b(brainstorm|ideas? for|suggest|name(s)? for|alternatives?|options for|come up with|creative ways)\b/i, 'idea generation'],
  ['conversation', 1, /\b(hi|hello|hey|thanks|what do you think|opinion)\b/i, 'conversational'],
];

const COMPLEXITY_SIGNALS = [
  [/\b(architect|design a system|trade-?offs?|multi-?step|end[- ]to[- ]end|production|scalab|concurren|distributed|prove|derive|optimi[sz]e)\b/i, 2, 'deep reasoning required'],
  [/\b(step by step|detailed|thorough|comprehensive|in depth|exhaustive)\b/i, 1, 'asks for depth'],
  [/\b(simple|quick|briefly|one (sentence|line|word)|short)\b/i, -1, 'asks for brevity'],
];

const OUTPUT_HINTS = [
  [/\b(\d{3,5})\s*words?\b/i, (m) => Math.round(parseInt(m[1], 10) * 1.4)],
  [/\bone (sentence|line)\b|\btl;?dr\b|\bbriefly\b/i, () => 60],
  [/\b(essay|article|blog|report|documentation|long[- ]form)\b/i, () => 1400],
  [/\b(story|chapter)\b/i, () => 1800],
  [/\b(email|caption|headline|tweet|bio)\b/i, () => 180],
  [/\b(list|bullet|names?|ideas?)\b/i, () => 320],
  [/```|\b(implement|refactor|write.{0,30}(code|function|script|component))\b/i, () => 900],
];

export function analyzePrompt(text) {
  const scores = Object.fromEntries(Object.keys(CATEGORIES).map((k) => [k, 0]));
  const signals = [];

  for (const [cat, pts, re, label] of RULES) {
    if (re.test(text)) {
      scores[cat] += pts;
      if (!signals.includes(label)) signals.push(label);
    }
  }

  const inputTokens = estimateTokens(text);

  // A big pasted body with a short instruction usually means summarize/extract
  if (inputTokens > 1200 && scores.summarize === 0 && scores.extraction === 0) {
    scores.summarize += 2;
    signals.push('large pasted text');
  }

  // Pick category (conversation as fallback)
  let category = 'conversation';
  let best = 0;
  for (const [cat, s] of Object.entries(scores)) {
    if (s > best) {
      best = s;
      category = cat;
    }
  }

  // Complexity 1–5
  let complexity = 2;
  if (inputTokens > 800) complexity += 1;
  if (best >= 7) complexity += 1;
  for (const [re, delta, label] of COMPLEXITY_SIGNALS) {
    if (re.test(text)) {
      complexity += delta;
      if (!signals.includes(label)) signals.push(label);
    }
  }
  complexity = Math.max(1, Math.min(5, complexity));

  // Expected output tokens
  let estOutputTokens = 450; // default medium answer
  for (const [re, fn] of OUTPUT_HINTS) {
    const m = text.match(re);
    if (m) {
      estOutputTokens = fn(m);
      break;
    }
  }
  if (complexity >= 4) estOutputTokens = Math.max(estOutputTokens, 800);

  return {
    category,
    categoryLabel: CATEGORIES[category].label,
    categoryIcon: CATEGORIES[category].icon,
    scores,
    signals: signals.slice(0, 6),
    complexity,
    inputTokens,
    estOutputTokens,
    needsLongContext: inputTokens > 24_000,
  };
}
