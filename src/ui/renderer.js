import { parseFullResponse } from '../core/parser.js';

const HLJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js';
let hljsLoaded = false;

async function loadHljs() {
  if (hljsLoaded || window.hljs) { hljsLoaded = true; return; }
  await new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = HLJS_CDN;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
  hljsLoaded = true;
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function highlight(code, lang) {
  if (!window.hljs) return escapeHtml(code);
  try {
    if (lang && window.hljs.getLanguage(lang)) {
      return window.hljs.highlight(code, { language: lang }).value;
    }
    return window.hljs.highlightAuto(code).value;
  } catch {
    return escapeHtml(code);
  }
}

function renderCodeBlock(code, lang) {
  const highlighted = highlight(code, lang);
  return `<div class="code-block-wrap">
    <div class="code-block-header">
      <span class="code-block-lang">${lang || 'code'}</span>
      <button class="code-block-copy" onclick="window.__copyCode(this)">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        Copy
      </button>
    </div>
    <div class="code-block-body"><pre><code>${highlighted}</code></pre></div>
  </div>`;
}

function renderProjectTreeCard(treeData) {
  const lines = buildTreeLines(treeData.tree || {}, '', true);
  const fileCount = countFiles(treeData.tree || {});
  return `<div class="project-tree-card">
    <div class="project-tree-card-header">
      <span class="project-tree-card-title">📁 ${treeData.projectName || 'project'}</span>
      <span class="project-tree-card-badge">${fileCount} files</span>
    </div>
    <div class="project-tree-card-body">${lines.join('\n')}</div>
  </div>`;
}

function buildTreeLines(obj, prefix, isRoot) {
  const lines = [];
  const entries = Object.entries(obj);
  entries.forEach(([name, value], idx) => {
    const isLast = idx === entries.length - 1;
    const connector = isLast ? '└── ' : '├── ';
    const childPrefix = isLast ? '    ' : '│   ';
    if (value === 'file') {
      lines.push(`${prefix}${connector}${escapeHtml(name)}`);
    } else {
      lines.push(`${prefix}${connector}<strong>${escapeHtml(name)}/</strong>`);
      lines.push(...buildTreeLines(value, prefix + childPrefix, false));
    }
  });
  return lines;
}

function countFiles(obj) {
  let count = 0;
  for (const val of Object.values(obj)) {
    if (val === 'file') count++;
    else if (typeof val === 'object') count += countFiles(val);
  }
  return count;
}

function renderMarkdownText(text) {
  return text
    .replace(/```[\w]*\n?[\s\S]*?```/g, '')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code style="font-family:var(--font-mono);font-size:12px;background:var(--bg-4);padding:1px 5px;border-radius:3px;">$1</code>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/^[-*] (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/g, m => `<ul>${m}</ul>`)
    .replace(/\n\n/g, '</p><p>')
    .replace(/^(?!<[hul])(.+)$/gm, m => m ? m : '')
    .trim();
}

export async function renderAssistantMessage(rawText) {
  await loadHljs();
  const parsed = parseFullResponse(rawText);
  let html = '';

  if (parsed.textParts) {
    const textHtml = renderMarkdownText(parsed.textParts);
    if (textHtml.trim()) {
      html += `<div class="response-text"><p>${textHtml}</p></div>`;
    }
  }

  if (parsed.hasProjectTree && parsed.projectTree) {
    html += renderProjectTreeCard(parsed.projectTree);
  }

  if (parsed.hasFiles) {
    const fileCount = parsed.fileBlocks.length;
    html += `<div class="code-redirect-badge">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z"/></svg>
      ${fileCount} file${fileCount > 1 ? 's' : ''} generated — view in Explorer →
    </div>`;
  } else if (parsed.hasCode) {
    const count = parsed.codeBlocks.length;
    html += `<div class="code-redirect-badge">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
      ${count} code block${count > 1 ? 's' : ''} added to Explorer →
    </div>`;
  }

  return html || `<div class="response-text"><p>${escapeHtml(rawText)}</p></div>`;
}

export async function renderCodeViewer(code, language) {
  await loadHljs();
  return highlight(code, language);
}

export function setupCopyHandler() {
  window.__copyCode = function(btn) {
    const pre = btn.closest('.code-block-wrap').querySelector('pre');
    navigator.clipboard.writeText(pre.textContent || '').then(() => {
      btn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg> Copied!`;
      setTimeout(() => {
        btn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy`;
      }, 1500);
    });
  };
}

export default { renderAssistantMessage, renderCodeViewer, setupCopyHandler };
