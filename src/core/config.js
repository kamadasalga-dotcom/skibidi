const Config = {
  api: {
    key: '',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    maxTokens: 8192,
    temperature: 0.15,
    streamEnabled: true,
  },

  app: {
    title: 'AI Code Writer',
    version: '1.0.0',
    theme: 'dark',
    language: 'vi',
    autoSave: true,
    fontSize: 14,
    tabSize: 2,
  },

  ui: {
    splitRatio: 0.55,
    minPanelWidth: 280,
    treeWidth: 280,
    animationDuration: 200,
    maxHistoryItems: 100,
    codeLineNumbers: true,
    syntaxHighlight: true,
  },

  generation: {
    includeComments: false,
    formatCode: true,
    addTypeHints: true,
    generateTests: false,
    projectRoot: 'project',
  },

  supportedLanguages: [
    'javascript', 'typescript', 'python', 'java', 'csharp',
    'cpp', 'c', 'go', 'rust', 'php', 'ruby', 'swift',
    'kotlin', 'html', 'css', 'scss', 'json', 'yaml',
    'sql', 'bash', 'dockerfile', 'markdown',
  ],

  fileExtensions: {
    javascript: 'js',
    typescript: 'ts',
    python: 'py',
    java: 'java',
    csharp: 'cs',
    assembly: 'asm',
    cpp: 'cpp',
    c: 'c',
    go: 'go',
    rust: 'rs',
    php: 'php',
    ruby: 'rb',
    swift: 'swift',
    kotlin: 'kt',
    html: 'html',
    css: 'css',
    scss: 'scss',
    json: 'json',
    yaml: 'yml',
    sql: 'sql',
    bash: 'sh',
    dockerfile: 'Dockerfile',
    markdown: 'md',
  },

  async loadEnv() {
    try {
      const res = await fetch('/api/env');
      if (!res.ok) return;
      const env = await res.json();
      if (env.OPENROUTER_KEY) this.api.key      = env.OPENROUTER_KEY;
      if (env.BASE_URL)       this.api.baseUrl   = env.BASE_URL;
      if (env.MODEL)          this.api.model     = env.MODEL;
      if (env.MAX_TOKENS)     this.api.maxTokens = parseInt(env.MAX_TOKENS);
      if (env.TEMPERATURE)    this.api.temperature = parseFloat(env.TEMPERATURE);
    } catch {}
  },

  load() {
    try {
      const saved = localStorage.getItem('ai-code-writer-config');
      if (!saved) return;
      const parsed = JSON.parse(saved);
      if (parsed._version !== '3') {
        localStorage.removeItem('ai-code-writer-config');
        return;
      }
      if (parsed.api?.key)                          this.api.key          = parsed.api.key;
      if (parsed.api?.maxTokens)                    this.api.maxTokens    = parsed.api.maxTokens;
      if (parsed.api?.temperature !== undefined)    this.api.temperature  = parsed.api.temperature;
      if (parsed.api?.streamEnabled !== undefined)  this.api.streamEnabled = parsed.api.streamEnabled;
      if (parsed.app)        this.app        = { ...this.app,        ...parsed.app };
      if (parsed.ui)         this.ui         = { ...this.ui,         ...parsed.ui };
      if (parsed.generation) this.generation = { ...this.generation, ...parsed.generation };
    } catch {
      localStorage.removeItem('ai-code-writer-config');
    }
  },

  save() {
    const data = {
      _version: '3',
      api: this.api,
      app: this.app,
      ui: this.ui,
      generation: this.generation,
    };
    localStorage.setItem('ai-code-writer-config', JSON.stringify(data));
  },

  reset() {
    localStorage.removeItem('ai-code-writer-config');
    location.reload();
  },
};

export default Config;
