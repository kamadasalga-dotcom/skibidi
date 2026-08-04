const PROJECT_TREE_REGEX = /```project-tree\s*([\s\S]*?)```/;
const FILE_BLOCK_REGEX = /```filepath:([^\s`]+)\s*([\s\S]*?)```/g;
const GENERIC_CODE_BLOCK_REGEX = /```(\w[\w.-]*)?\n([\s\S]*?)```/g;

export function parseProjectTree(responseText) {
  const match = responseText.match(PROJECT_TREE_REGEX);
  if (!match) return null;

  try {
    const raw = match[1].trim();
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function parseFileBlocks(responseText) {
  const files = [];
  const seen = new Set();
  const regex = new RegExp(FILE_BLOCK_REGEX.source, 'g');
  let match;

  while ((match = regex.exec(responseText)) !== null) {
    const filePath = match[1].trim();
    if (seen.has(filePath)) continue;
    seen.add(filePath);
    files.push({
      path: sanitizePath(filePath),
      content: match[2].trim(),
    });
  }

  return files;
}

export function parseCodeBlocks(responseText) {
  const blocks = [];
  const filePathPositions = getFileBlockRanges(responseText);
  const regex = new RegExp(GENERIC_CODE_BLOCK_REGEX.source, 'g');
  let match;

  while ((match = regex.exec(responseText)) !== null) {
    const start = match.index;
    const raw = match[0];

    if (raw.includes('project-tree')) continue;
    if (isInsideFileBlock(start, filePathPositions)) continue;

    blocks.push({
      language: match[1] || 'text',
      content: match[2].trim(),
    });
  }

  return blocks;
}

function getFileBlockRanges(text) {
  const ranges = [];
  const regex = new RegExp(FILE_BLOCK_REGEX.source, 'g');
  let match;
  while ((match = regex.exec(text)) !== null) {
    ranges.push({ start: match.index, end: match.index + match[0].length });
  }
  return ranges;
}

function isInsideFileBlock(pos, ranges) {
  return ranges.some(r => pos >= r.start && pos < r.end);
}

export function parseFullResponse(responseText) {
  if (!responseText || typeof responseText !== 'string') {
    return { hasProjectTree: false, hasFiles: false, hasCode: false, projectTree: null, fileBlocks: [], codeBlocks: [], textParts: '', raw: '' };
  }

  const projectTree = parseProjectTree(responseText);
  const fileBlocks = parseFileBlocks(responseText);
  const codeBlocks = fileBlocks.length === 0 ? parseCodeBlocks(responseText) : [];
  const textParts = extractTextParts(responseText, projectTree !== null, fileBlocks);

  return {
    hasProjectTree: projectTree !== null,
    hasFiles: fileBlocks.length > 0,
    hasCode: codeBlocks.length > 0,
    projectTree,
    fileBlocks,
    codeBlocks,
    textParts,
    raw: responseText,
  };
}

function extractTextParts(text, hasTree, fileBlocks) {
  let cleaned = text;

  if (hasTree) {
    cleaned = cleaned.replace(PROJECT_TREE_REGEX, '');
  }

  for (const file of fileBlocks) {
    const escaped = file.path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    cleaned = cleaned.replace(
      new RegExp('```filepath:' + escaped + '[\\s\\S]*?```', 'g'),
      ''
    );
  }

  return cleaned.replace(/\n{3,}/g, '\n\n').trim();
}

function sanitizePath(p) {
  return p
    .replace(/^[/\\]+/, '')
    .replace(/\.\./g, '')
    .replace(/\\/g, '/')
    .trim();
}

export function flattenTree(tree, basePath = '') {
  const paths = [];
  if (!tree || typeof tree !== 'object') return paths;

  for (const [name, value] of Object.entries(tree)) {
    const fullPath = basePath ? `${basePath}/${name}` : name;
    if (value === 'file') {
      paths.push({ path: fullPath, type: 'file' });
    } else if (typeof value === 'object') {
      paths.push({ path: fullPath, type: 'folder' });
      paths.push(...flattenTree(value, fullPath));
    }
  }

  return paths;
}

export function getFileLanguage(filePath) {
  if (!filePath) return 'text';
  const basename = filePath.split('/').pop() || '';
  const lower = basename.toLowerCase();

  const fullNameMap = {
    dockerfile: 'dockerfile',
    makefile: 'makefile',
    '.gitignore': 'bash',
    '.env': 'bash',
    '.htaccess': 'apache',
  };
  if (fullNameMap[lower]) return fullNameMap[lower];

  const ext = lower.split('.').pop();
  const extMap = {
    js: 'javascript', mjs: 'javascript', cjs: 'javascript',
    ts: 'typescript', tsx: 'typescript', jsx: 'javascript',
    py: 'python', pyw: 'python',
    java: 'java', kt: 'kotlin', scala: 'scala',
    cs: 'csharp', cpp: 'cpp', cc: 'cpp', cxx: 'cpp',
    c: 'c', h: 'c', hpp: 'cpp',
    asm: 'assembly', s: 'assembly', nasm: 'assembly',
    go: 'go', rs: 'rust', php: 'php',
    rb: 'ruby', swift: 'swift',
    html: 'html', htm: 'html',
    css: 'css', scss: 'scss', sass: 'sass', less: 'less',
    json: 'json', jsonc: 'json',
    yml: 'yaml', yaml: 'yaml',
    toml: 'toml', ini: 'ini', cfg: 'ini',
    xml: 'xml', svg: 'xml',
    sql: 'sql',
    sh: 'bash', bash: 'bash', zsh: 'bash', fish: 'bash',
    ps1: 'powershell',
    md: 'markdown', mdx: 'markdown',
    txt: 'text', log: 'text',
    graphql: 'graphql', gql: 'graphql',
    proto: 'protobuf',
    r: 'r', R: 'r',
    dart: 'dart', lua: 'lua', ex: 'elixir', exs: 'elixir',
    vue: 'javascript', svelte: 'javascript',
  };
  return extMap[ext] || 'text';
}
