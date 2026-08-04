import Config from './config.js';
import { buildSystemPrompt } from '../../prompts/system.js';

const TIMEOUT_MS = 120_000;
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1500;

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function buildHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${Config.api.key}`,
    'HTTP-Referer': 'http://localhost:3000',
    'X-Title': 'AI Code Writer',
  };
}

function formatApiError(status, body) {
  if (status === 400) return 'Bad request. Check your prompt or reduce Max Tokens.';
  if (status === 401) return 'Invalid API key. Check your key in Settings.';
  if (status === 403) return 'API key does not have access to this model.';
  if (status === 429) return 'Rate limit reached. Wait a moment and try again.';
  if (status === 500) return 'Gemini server error. Try again in a few seconds.';
  if (status === 503) return 'Gemini is overloaded. Try again shortly.';
  return body?.error?.message || `API error ${status}`;
}

class AIEngine {
  constructor() {
    this.conversationHistory = [];
    this.activeStream = null;
    this.activeController = null;
    this.isGenerating = false;
    this.promptMode = 'default';
    this.customInstructions = '';
    this.onToken = null;
    this.onComplete = null;
    this.onError = null;
    this.onStart = null;
  }

  setPromptMode(mode, customInstructions = '') {
    this.promptMode = mode;
    this.customInstructions = customInstructions;
  }

  clearHistory() {
    this.conversationHistory = [];
  }

  addToHistory(role, content) {
    this.conversationHistory.push({ role, content });
    const max = Config.ui.maxHistoryItems * 2;
    if (this.conversationHistory.length > max) {
      this.conversationHistory = this.conversationHistory.slice(-max);
    }
  }

  buildMessages(userMessage) {
    const systemPrompt = buildSystemPrompt(this.promptMode, this.customInstructions);
    return [
      { role: 'system', content: systemPrompt },
      ...this.conversationHistory,
      { role: 'user', content: userMessage },
    ];
  }

  async generate(userMessage) {
    if (this.isGenerating) this.abort();

    if (!Config.api.key?.trim()) {
      if (this.onError) this.onError(new Error('API key is not configured. Open Settings and add your key.'));
      return;
    }

    this.isGenerating = true;
    if (this.onStart) this.onStart();

    const messages = this.buildMessages(userMessage);

    try {
      if (Config.api.streamEnabled) {
        await this._streamGenerate(messages, userMessage);
      } else {
        await this._regularGenerate(messages, userMessage);
      }
    } finally {
      this.isGenerating = false;
      this.activeController = null;
    }
  }

  async _fetchWithTimeout(url, options) {
    const controller = new AbortController();
    this.activeController = controller;

    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  async _streamGenerate(messages, userMessage, attempt = 0) {
    let fullResponse = '';

    try {
      const response = await this._fetchWithTimeout(
        `${Config.api.baseUrl}/chat/completions`,
        {
          method: 'POST',
          headers: buildHeaders(),
          body: JSON.stringify({
            model: Config.api.model,
            messages,
            max_tokens: Config.api.maxTokens,
            temperature: Config.api.temperature,
            stream: true,
          }),
        }
      );

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        const msg = formatApiError(response.status, body);

        if (response.status === 429 && attempt < MAX_RETRIES) {
          await sleep(RETRY_DELAY_MS * (attempt + 1));
          return this._streamGenerate(messages, userMessage, attempt + 1);
        }

        throw new Error(msg);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;
          const data = trimmed.slice(6);
          if (data === '[DONE]') continue;

          try {
            const parsed = JSON.parse(data);
            const token = parsed.choices?.[0]?.delta?.content || '';
            if (token) {
              fullResponse += token;
              if (this.onToken) this.onToken(token, fullResponse);
            }
          } catch {
            // malformed SSE chunk — skip
          }
        }
      }

      this.addToHistory('user', userMessage);
      this.addToHistory('assistant', fullResponse);
      if (this.onComplete) this.onComplete(fullResponse, false);
    } catch (err) {
      if (err.name === 'AbortError') {
        if (this.onComplete) this.onComplete(fullResponse, true);
        return;
      }
      if (attempt < MAX_RETRIES && this._isRetryable(err)) {
        await sleep(RETRY_DELAY_MS * (attempt + 1));
        return this._streamGenerate(messages, userMessage, attempt + 1);
      }
      if (this.onError) this.onError(err);
    }
  }

  async _regularGenerate(messages, userMessage, attempt = 0) {
    try {
      const response = await this._fetchWithTimeout(
        `${Config.api.baseUrl}/chat/completions`,
        {
          method: 'POST',
          headers: buildHeaders(),
          body: JSON.stringify({
            model: Config.api.model,
            messages,
            max_tokens: Config.api.maxTokens,
            temperature: Config.api.temperature,
            stream: false,
          }),
        }
      );

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        const msg = formatApiError(response.status, body);

        if (response.status === 429 && attempt < MAX_RETRIES) {
          await sleep(RETRY_DELAY_MS * (attempt + 1));
          return this._regularGenerate(messages, userMessage, attempt + 1);
        }

        throw new Error(msg);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || '';

      this.addToHistory('user', userMessage);
      this.addToHistory('assistant', content);
      if (this.onComplete) this.onComplete(content, false);
    } catch (err) {
      if (err.name === 'AbortError') {
        if (this.onComplete) this.onComplete('', true);
        return;
      }
      if (attempt < MAX_RETRIES && this._isRetryable(err)) {
        await sleep(RETRY_DELAY_MS * (attempt + 1));
        return this._regularGenerate(messages, userMessage, attempt + 1);
      }
      if (this.onError) this.onError(err);
    }
  }

  _isRetryable(err) {
    const msg = err.message?.toLowerCase() || '';
    return msg.includes('network') || msg.includes('fetch') || msg.includes('timeout');
  }

  abort() {
    if (this.activeController) {
      this.activeController.abort();
      this.activeController = null;
    }
    this.isGenerating = false;
  }

  async validateApiKey(key, baseUrl) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const response = await fetch(`${baseUrl || Config.api.baseUrl}/models`, {
        headers: { Authorization: `Bearer ${key}` },
        signal: controller.signal,
      });
      clearTimeout(timer);
      return response.ok;
    } catch {
      return false;
    }
  }

  getHistory() {
    return [...this.conversationHistory];
  }

  exportHistory() {
    return JSON.stringify(this.conversationHistory, null, 2);
  }

  importHistory(jsonString) {
    try {
      const data = JSON.parse(jsonString);
      if (Array.isArray(data)) {
        this.conversationHistory = data;
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }
}

export default new AIEngine();
