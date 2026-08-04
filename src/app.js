import Config from './core/config.js';
import AI from './core/ai.js';
import { parseFullResponse } from './core/parser.js';
import FileManager from './utils/fileManager.js';
import { TreeView } from './ui/treeView.js';
import { renderAssistantMessage, renderCodeViewer, setupCopyHandler } from './ui/renderer.js';
import { getTemplates } from '../prompts/templates.js';
import { setCustomPrompt, loadCustomPrompt } from '../prompts/system.js';

const $ = id => document.getElementById(id);
let els = {};
let treeView = null;
let streamingMsgEl = null;
let streamingRaw = '';

function initEls() {
  els = {
    chatMessages:      $('chatMessages'),
    chatInput:         $('chatInput'),
    sendBtn:           $('sendBtn'),
    stopBtn:           $('stopBtn'),
    charCount:         $('charCount'),
    promptModeSelect:  $('promptModeSelect'),
    languageSelect:    $('languageSelect'),
    treeContainer:     $('treeContainer'),
    treeSearchInput:   $('treeSearchInput'),
    treeSearchWrap:    $('treeSearchWrap'),
    codeViewer:        $('codeViewer'),
    codeContent:       $('codeContent'),
    codeFilePath:      $('codeFilePath'),
    codeFileIcon:      $('codeFileIcon'),
    codeLangBadge:     $('codeLangBadge'),
    tabTree:           $('tabTree'),
    tabCode:           $('tabCode'),
    modelName:         $('modelName'),
    settingsModal:     $('settingsModal'),
    apiKeyInput:       $('apiKeyInput'),
    baseUrlInput:      $('baseUrlInput'),
    modelInput:        $('modelInput'),
    maxTokensInput:    $('maxTokensInput'),
    temperatureInput:  $('temperatureInput'),
    customPromptInput: $('customPromptInput'),
    systemPromptInput: $('systemPromptInput'),
    fontSizeInput:     $('fontSizeInput'),
    tabSizeInput:      $('tabSizeInput'),
    streamToggle:      $('streamToggle'),
    validateResult:    $('validateResult'),
    toastContainer:    $('toastContainer'),
    resizeHandle:      $('resizeHandle'),
    panelChat:         $('panelChat'),
    workspace:         $('workspace'),
    themeBtn:          $('themeBtn'),
  };
}

function toast(msg, type = 'info', duration = 3000) {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  els.toastContainer.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateX(20px)';
    setTimeout(() => el.remove(), 300);
  }, duration);
}

function showTab(tab) {
  const isTree = tab === 'tree';
  els.tabTree.classList.toggle('active', isTree);
  els.tabCode.classList.toggle('active', !isTree);
  els.treeContainer.style.display  = isTree ? 'block' : 'none';
  els.treeSearchWrap.style.display = isTree ? 'flex'  : 'none';
  els.codeViewer.style.display     = isTree ? 'none'  : 'flex';
}

function removeWelcome() {
  els.chatMessages.querySelector('.chat-welcome')?.remove();
}

function appendMessage(role, contentHtml, rawText = '') {
  removeWelcome();
  const time = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const msg = document.createElement('div');
  msg.className = `message ${role}`;
  msg.dataset.raw = rawText;
  msg.innerHTML = `
    <div class="message-avatar">${role === 'user' ? 'U' : 'AI'}</div>
    <div class="message-body">
      <div class="message-bubble">${contentHtml}</div>
      <div class="message-meta">${time}</div>
    </div>`;
  els.chatMessages.appendChild(msg);
  scrollToBottom();
  return msg;
}

function appendStreamingMessage() {
  removeWelcome();
  streamingRaw = '';
  const msg = document.createElement('div');
  msg.className = 'message assistant';
  msg.id = 'streamingMsg';
  msg.innerHTML = `
    <div class="message-avatar">AI</div>
    <div class="message-body">
      <div class="message-bubble">
        <div class="typing-indicator">
          <div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>
        </div>
      </div>
    </div>`;
  els.chatMessages.appendChild(msg);
  scrollToBottom();
  streamingMsgEl = msg;
  return msg;
}

let _rafPending = false;
let _latestFull = '';

function updateStreamingMessage(token, full) {
  streamingRaw = full;
  _latestFull = full;
  if (_rafPending) return;
  _rafPending = true;
  requestAnimationFrame(() => {
    _rafPending = false;
    const bubble = streamingMsgEl?.querySelector('.message-bubble');
    if (!bubble) return;
    bubble.innerHTML = `<div class="response-text streaming-cursor"><pre class="stream-pre">${escapeHtml(_latestFull)}</pre></div>`;
    els.chatMessages.scrollTop = els.chatMessages.scrollHeight;
  });
}

async function finalizeStreamingMessage(full, aborted) {
  if (!streamingMsgEl) return;
  const bubble = streamingMsgEl.querySelector('.message-bubble');
  if (!bubble) return;
  if (aborted && !full.trim()) {
    bubble.innerHTML = `<span style="color:var(--text-3);font-size:12px;">Generation stopped.</span>`;
  } else {
    bubble.innerHTML = await renderAssistantMessage(full);
  }
  streamingMsgEl.dataset.raw = full;
  streamingMsgEl.removeAttribute('id');
  streamingMsgEl = null;
  streamingRaw = '';
  scrollToBottom();
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function scrollToBottom() {
  requestAnimationFrame(() => { els.chatMessages.scrollTop = els.chatMessages.scrollHeight; });
}

function setGenerating(val) {
  els.sendBtn.style.display = val ? 'none' : 'flex';
  els.stopBtn.style.display = val ? 'flex' : 'none';
  els.chatInput.disabled    = val;
  els.chatInput.style.opacity = val ? '0.6' : '1';
}

async function handleSend() {
  const text = els.chatInput.value.trim();
  if (!text || AI.isGenerating) return;

  const langHint = els.languageSelect.value;
  const fullPrompt = langHint ? `[Language: ${langHint}]\n\n${text}` : text;

  AI.setPromptMode(els.promptModeSelect.value, loadCustomPrompt());

  appendMessage('user', `<span>${escapeHtml(text)}</span>`, text);
  els.chatInput.value = '';
  els.charCount.textContent = '0';
  els.chatInput.style.height = 'auto';

  setGenerating(true);
  appendStreamingMessage();

  AI.onToken = (_, full) => updateStreamingMessage(_, full);
  AI.onComplete = async (full, aborted) => {
    await finalizeStreamingMessage(full, aborted);
    if (!aborted && full.trim()) {
      const parsed = parseFullResponse(full);
      const extMap = {
        javascript:'js', js:'js', typescript:'ts', ts:'ts',
        python:'py', java:'java', csharp:'cs', cpp:'cpp', c:'c',
        go:'go', rust:'rs', php:'php', ruby:'rb', swift:'swift',
        html:'html', css:'css', scss:'scss', bash:'sh', shell:'sh',
        sql:'sql', json:'json', yaml:'yml', markdown:'md', text:'txt',
      };

      if (parsed.hasProjectTree && parsed.projectTree) {
        await FileManager.setProject(
          parsed.projectTree.projectName || 'project',
          parsed.projectTree.tree || {},
          parsed.fileBlocks
        );
        showTab('tree');
        toast(`Project "${parsed.projectTree.projectName}" — ${parsed.fileBlocks.length} files generated`, 'success');
      } else if (parsed.hasFiles && parsed.fileBlocks.length > 0) {
        for (const f of parsed.fileBlocks) await FileManager.addFile(f.path, f.content, true);
        treeView.setTree(FileManager.getTree());
        showTab('tree');
        toast(`${parsed.fileBlocks.length} file(s) added to Explorer`, 'success');
      } else if (parsed.hasCode && parsed.codeBlocks.length > 0) {
        for (let i = 0; i < parsed.codeBlocks.length; i++) {
          const block = parsed.codeBlocks[i];
          const lang = block.language?.toLowerCase() || '';
          const ext = extMap[lang] || lang || 'txt';
          const name = parsed.codeBlocks.length === 1 ? `main.${ext}` : `file${i + 1}.${ext}`;
          await FileManager.addFile(name, block.content, true);
        }
        treeView.setTree(FileManager.getTree());
        showTab('tree');
        toast(`${parsed.codeBlocks.length} code block(s) added to Explorer`, 'success');
      }
    }
    setGenerating(false);
  };
  AI.onError = err => {
    const bubble = streamingMsgEl?.querySelector('.message-bubble');
    if (bubble) {
      bubble.innerHTML = `<div class="error-bubble">⚠ ${escapeHtml(err.message)}</div>`;
      streamingMsgEl?.removeAttribute('id');
      streamingMsgEl = null;
    }
    setGenerating(false);
    toast(err.message, 'error', 6000);
  };

  await AI.generate(fullPrompt);
}

const FILE_ICON_MAP = { js:'📄',ts:'📘',jsx:'📄',tsx:'📘',py:'🐍',java:'☕',cs:'💠',cpp:'⚙️',c:'⚙️',go:'🐹',rs:'🦀',php:'🐘',rb:'💎',html:'🌐',css:'🎨',scss:'🎨',json:'{}',yml:'📋',yaml:'📋',md:'📝',sh:'⚡' };

async function openFileInViewer(path) {
  const file = FileManager.getFile(path);
  if (!file) return;
  showTab('code');
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  els.codeFileIcon.textContent  = FILE_ICON_MAP[ext] || '📄';
  els.codeFilePath.textContent  = file.path;
  els.codeLangBadge.textContent = file.language;
  els.codeContent.innerHTML = `<pre><code class="hljs">${escapeHtml(file.content)}</code></pre>`;
  try {
    const highlighted = await renderCodeViewer(file.content, file.language);
    els.codeContent.innerHTML = `<pre><code class="hljs">${highlighted}</code></pre>`;
  } catch { }
}

function initResizeHandle() {
  const handle = els.resizeHandle;
  let dragging = false, startX = 0, startWidth = 0;
  const stopDrag = () => {
    if (!dragging) return;
    dragging = false;
    handle.classList.remove('dragging');
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    document.body.style.pointerEvents = '';
    handle.style.pointerEvents = '';
  };
  handle.addEventListener('mousedown', e => {
    e.preventDefault();
    dragging = true; startX = e.clientX; startWidth = els.panelChat.offsetWidth;
    handle.classList.add('dragging');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    document.body.style.pointerEvents = 'none';
    handle.style.pointerEvents = 'auto';
  });
  document.addEventListener('mousemove', e => {
    if (!dragging) return;
    const total = els.workspace.offsetWidth;
    const w = Math.min(Math.max(startWidth + (e.clientX - startX), Config.ui.minPanelWidth), total - Config.ui.minPanelWidth);
    els.panelChat.style.flex = `0 0 ${(w / total * 100).toFixed(2)}%`;
  });
  document.addEventListener('mouseup', stopDrag);
  window.addEventListener('blur', stopDrag);
  window.addEventListener('resize', () => {
    const total = els.workspace.offsetWidth;
    const cur = els.panelChat.offsetWidth;
    if (cur < Config.ui.minPanelWidth) els.panelChat.style.flex = `0 0 ${Config.ui.minPanelWidth}px`;
    else if (total - cur < Config.ui.minPanelWidth) els.panelChat.style.flex = `0 0 ${total - Config.ui.minPanelWidth}px`;
  });
}

function initTheme() { applyTheme(localStorage.getItem('ai-theme') || 'dark'); }

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('ai-theme', theme);
  const moon = els.themeBtn.querySelector('.icon-moon');
  const sun  = els.themeBtn.querySelector('.icon-sun');
  if (moon) moon.style.display = theme === 'dark' ? '' : 'none';
  if (sun)  sun.style.display  = theme === 'dark' ? 'none' : '';
  if (theme === 'rose') startPetals();
  else stopPetals();
}

let _petalRAF = null;
let _petals = [];

function startPetals() {
  const canvas = document.getElementById('petalCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  const COLORS = ['#f06292','#e91e63','#f48fb1','#fce4ec','#f8bbd0','#ff80ab','#ff4081'];
  const COUNT = 28;

  function randomPetal() {
    return {
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 100,
      r: 6 + Math.random() * 10,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.04,
      speedX: (Math.random() - 0.5) * 1.2,
      speedY: 0.8 + Math.random() * 1.4,
      opacity: 0.5 + Math.random() * 0.5,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.01 + Math.random() * 0.02,
      swayAmp: 0.4 + Math.random() * 0.8,
    };
  }

  for (let i = 0; i < COUNT; i++) {
    const p = randomPetal();
    p.y = Math.random() * canvas.height;
    _petals.push(p);
  }

  function drawPetal(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.globalAlpha = p.opacity;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(0, -p.r);
    ctx.bezierCurveTo( p.r * 0.8, -p.r * 0.4,  p.r * 0.8,  p.r * 0.4, 0,  p.r);
    ctx.bezierCurveTo(-p.r * 0.8,  p.r * 0.4, -p.r * 0.8, -p.r * 0.4, 0, -p.r);
    ctx.fill();
    ctx.restore();
  }

  function tick() {
    if (document.documentElement.dataset.theme !== 'rose') return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of _petals) {
      p.sway    += p.swaySpeed;
      p.x       += p.speedX + Math.sin(p.sway) * p.swayAmp;
      p.y       += p.speedY;
      p.rotation += p.rotSpeed;
      if (p.y > canvas.height + 30) {
        Object.assign(p, randomPetal());
      }
      drawPetal(ctx, p);
    }
    _petalRAF = requestAnimationFrame(tick);
  }

  if (_petalRAF) cancelAnimationFrame(_petalRAF);
  tick();
}

function stopPetals() {
  if (_petalRAF) { cancelAnimationFrame(_petalRAF); _petalRAF = null; }
  _petals = [];
  const canvas = document.getElementById('petalCanvas');
  if (canvas) canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
}

function initTemplates() {
  const container = $('welcomeTemplates');
  if (!container) return;
  container.innerHTML = '';
  for (const [, tpl] of Object.entries(getTemplates())) {
    const chip = document.createElement('button');
    chip.className = 'template-chip';
    chip.innerHTML = `<span>${tpl.icon}</span><span>${tpl.label}</span>`;
    chip.addEventListener('click', () => {
      els.chatInput.value = tpl.prompt;
      els.charCount.textContent = tpl.prompt.length;
      autoResizeTextarea();
      els.chatInput.focus();
    });
    container.appendChild(chip);
  }
}

function loadSettingsIntoModal() {
  els.apiKeyInput.value      = Config.api.key || '';
  els.baseUrlInput.value     = Config.api.baseUrl;
  els.modelInput.value       = Config.api.model;
  els.maxTokensInput.value   = Config.api.maxTokens;
  els.temperatureInput.value = Config.api.temperature;
  els.customPromptInput.value = loadCustomPrompt();
  els.fontSizeInput.value    = Config.app.fontSize;
  els.tabSizeInput.value     = Config.app.tabSize;
  els.streamToggle.checked   = Config.api.streamEnabled;
  els.validateResult.textContent = '';
  els.validateResult.className   = 'validate-result';
  if (els.systemPromptInput) {
    const saved = localStorage.getItem('ai-code-writer-system-prompt-full');
    els.systemPromptInput.value = saved || '';
  }
}

function saveSettingsFromModal() {
  const key = els.apiKeyInput.value.trim();
  if (!key) { toast('API key cannot be empty', 'error'); return; }
  Config.api.key         = key;
  Config.api.baseUrl     = els.baseUrlInput.value.trim()    || 'https://openrouter.ai/api/v1';
  Config.api.model       = els.modelInput.value.trim()      || 'qwen/qwen-2.5-7b-instruct';
  Config.api.maxTokens   = Math.min(32000, Math.max(256, parseInt(els.maxTokensInput.value) || 8192));
  Config.api.temperature = Math.min(2, Math.max(0, parseFloat(els.temperatureInput.value) ?? 0.2));
  Config.api.streamEnabled = els.streamToggle.checked;
  Config.app.fontSize    = Math.min(24, Math.max(10, parseInt(els.fontSizeInput.value) || 14));
  Config.app.tabSize     = [2, 4, 8].includes(parseInt(els.tabSizeInput.value)) ? parseInt(els.tabSizeInput.value) : 2;
  setCustomPrompt(els.customPromptInput.value.trim());
  if (els.systemPromptInput) {
    localStorage.setItem('ai-code-writer-system-prompt-full', els.systemPromptInput.value.trim());
  }
  Config.save();
  els.modelName.textContent = Config.api.model;
  document.documentElement.style.setProperty('--code-font-size', `${Config.app.fontSize}px`);
  toast('Settings saved', 'success');
  els.settingsModal.classList.add('hidden');
}

function showWelcomeScreen() {
  els.chatMessages.innerHTML = '';
  const welcome = document.createElement('div');
  welcome.className = 'chat-welcome';
  welcome.innerHTML = `
    <div class="welcome-icon">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
        <path d="M12 2L2 7l10 5 10-5-10-5z" stroke="#6366f1" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M2 17l10 5 10-5" stroke="#6366f1" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M2 12l10 5 10-5" stroke="#8b5cf6" stroke-width="1.5" stroke-linejoin="round"/>
      </svg>
    </div>
    <h2 class="welcome-title">AI Code Writer</h2>
    <p class="welcome-subtitle">Describe your project and I'll generate the full code with project structure automatically.</p>
    <div class="welcome-templates" id="welcomeTemplates"></div>`;
  els.chatMessages.appendChild(welcome);
  initTemplates();
}

function initFileManager() {
  treeView = new TreeView(els.treeContainer);
  treeView.onFileSelect = path => openFileInViewer(path);
  FileManager.onTreeChange = tree => treeView.setTree(tree);
  FileManager.onActiveChange = (path, file) => {
    if (path && file) { treeView.setActive(path); openFileInViewer(path); }
  };
}

function autoResizeTextarea() {
  els.chatInput.style.height = 'auto';
  els.chatInput.style.height = Math.min(els.chatInput.scrollHeight, 180) + 'px';
}

function initEventListeners() {
  els.chatInput.addEventListener('input', () => { els.charCount.textContent = els.chatInput.value.length; autoResizeTextarea(); });
  els.chatInput.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } });
  els.sendBtn.addEventListener('click', handleSend);
  els.stopBtn.addEventListener('click', () => { AI.abort(); setGenerating(false); toast('Generation stopped', 'info'); });

  $('clearHistoryBtn').addEventListener('click', () => {
    if (!confirm('Clear conversation history?')) return;
    AI.clearHistory(); showWelcomeScreen(); toast('Conversation cleared', 'info');
  });

  els.themeBtn.addEventListener('click', () => {
    const cur = document.documentElement.dataset.theme;
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  });

  $('rosethemeBtn')?.addEventListener('click', () => {
    const cur = document.documentElement.dataset.theme;
    applyTheme(cur === 'rose' ? 'dark' : 'rose');
  });

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      if (btn.dataset.panel === 'settings') { loadSettingsIntoModal(); els.settingsModal.classList.remove('hidden'); }
    });
  });

  $('closeSettingsBtn').addEventListener('click', () => els.settingsModal.classList.add('hidden'));
  $('saveSettingsBtn').addEventListener('click', saveSettingsFromModal);
  $('resetConfigBtn').addEventListener('click', () => { if (confirm('Reset all settings to defaults?')) Config.reset(); });

  $('resetSystemPromptBtn')?.addEventListener('click', () => {
    if (els.systemPromptInput) els.systemPromptInput.value = '';
    localStorage.removeItem('ai-code-writer-system-prompt-full');
    toast('System prompt reset to default', 'info');
  });

  $('toggleApiKeyBtn').addEventListener('click', () => {
    const show = els.apiKeyInput.type === 'password';
    els.apiKeyInput.type = show ? 'text' : 'password';
    $('toggleApiKeyBtn').textContent = show ? 'Hide' : 'Show';
  });

  $('validateKeyBtn').addEventListener('click', async () => {
    const key = els.apiKeyInput.value.trim();
    const url = els.baseUrlInput.value.trim() || Config.api.baseUrl;
    if (!key) { els.validateResult.textContent = 'Enter a key first'; els.validateResult.className = 'validate-result err'; return; }
    els.validateResult.textContent = 'Validating…';
    const ok = await AI.validateApiKey(key, url);
    els.validateResult.textContent = ok ? '✓ Valid' : '✗ Invalid or unreachable';
    els.validateResult.className = `validate-result ${ok ? 'ok' : 'err'}`;
  });

  els.treeSearchInput.addEventListener('input', e => treeView.setSearch(e.target.value));
  els.tabTree.addEventListener('click', () => showTab('tree'));
  els.tabCode.addEventListener('click', () => showTab('code'));
  $('expandAllBtn').addEventListener('click', () => treeView.expandAll());

  $('downloadAllBtn').addEventListener('click', () => {
    if (FileManager.getAllFiles().length === 0) { toast('No files to download', 'info'); return; }
    FileManager.downloadAll(); toast('Preparing ZIP…', 'info');
  });

  $('copyCodeBtn').addEventListener('click', () => {
    const file = FileManager.getActive();
    if (!file) return;
    navigator.clipboard.writeText(file.content).then(() => toast('Copied to clipboard', 'success')).catch(() => toast('Copy failed', 'error'));
  });

  $('downloadFileBtn').addEventListener('click', () => {
    const file = FileManager.getActive();
    if (!file) return;
    FileManager.downloadFile(file.path); toast(`Downloaded ${file.name}`, 'success');
  });

  $('clearProjectBtn')?.addEventListener('click', async () => {
    if (!confirm('Clear current project?')) return;
    await FileManager.clear(); showTab('tree'); toast('Project cleared', 'info');
  });

  els.settingsModal.addEventListener('click', e => { if (e.target === els.settingsModal) els.settingsModal.classList.add('hidden'); });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') els.settingsModal.classList.add('hidden');
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !AI.isGenerating) { e.preventDefault(); handleSend(); }
  });
}

async function init() {
  initEls();
  Config.load();
  await Config.loadEnv();
  initTheme();
  setupCopyHandler();
  initFileManager();
  initResizeHandle();
  initEventListeners();
  showTab('tree');
  els.modelName.textContent = Config.api.model;
  els.stopBtn.style.display = 'none';
  els.sendBtn.style.display = 'flex';
  const restored = await FileManager.restoreSession();
  if (!restored) showWelcomeScreen();
  if (!Config.api.key) setTimeout(() => toast('Add your API key in Settings to get started', 'info', 6000), 600);
}

init();
