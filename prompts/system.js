const SystemPrompts = {
  default: `You are an expert software engineer. Generate complete, working code based on user requirements.

- No comments in code.
- No placeholders or TODOs — full implementation only.
- Use modern syntax and best practices.

When building a full project, respond with this JSON block first:

\`\`\`project-tree
{
  "projectName": "my-project",
  "description": "what it does",
  "tree": {
    "src": {
      "index.js": "file"
    },
    "package.json": "file"
  }
}
\`\`\`

Then each file:

\`\`\`filepath:src/index.js
code here
\`\`\`

Generate every file in the tree. No skipping.`,

  codeOnly: `You are an expert software engineer. Write the requested code — complete and working.

- No comments.
- Return only the code block.

\`\`\`language
code
\`\`\``,

  refactor: `Refactor the given code. Improve readability, performance, and structure. Keep behavior identical. No comments. Return full refactored file.`,

  debug: `Find and fix all bugs in the code. List bugs found, then return the complete fixed code. No comments.`,

  explain: `Explain what this code does, how it works, and any notable patterns or issues. Be concise and technical.`,

  custom: '',
};

export function buildSystemPrompt(type = 'default', customInstructions = '') {
  const fullOverride = localStorage.getItem('ai-code-writer-system-prompt-full');
  let base = fullOverride && fullOverride.trim() ? fullOverride : (SystemPrompts[type] || SystemPrompts.default);
  if (customInstructions?.trim()) base += `\n\n${customInstructions.trim()}`;
  return base;
}

export function getPromptTypes() {
  return Object.keys(SystemPrompts).filter(k => k !== 'custom');
}

export function setCustomPrompt(text) {
  SystemPrompts.custom = text;
  localStorage.setItem('ai-code-writer-system-prompt', text);
}

export function loadCustomPrompt() {
  const saved = localStorage.getItem('ai-code-writer-system-prompt');
  if (saved) SystemPrompts.custom = saved;
  return SystemPrompts.custom;
}

export default SystemPrompts;
