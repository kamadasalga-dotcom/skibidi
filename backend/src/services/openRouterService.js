import axios from 'axios';
import logger from '../utils/logger.js';
import promptService from './promptService.js';

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL = 'nvidia/nemotron-3-ultra-550b-a55b:free';

class OpenRouterService {
  /**
   * Generate code using OpenRouter API
   */
  async generateCode(userMessage, chatHistory = [], settings = {}, language = 'auto') {
    try {
      const apiKey = process.env.OPENROUTER_API_KEY;
      
      if (!apiKey) {
        throw new Error('OPENROUTER_API_KEY not configured in environment variables');
      }

      // Load system prompt
      const systemPrompt = await promptService.getSystemPrompt(settings.systemPrompt);
      
      // Add language context if specified
      const languageContext = language !== 'auto' 
        ? `\n\n**IMPORTANT**: The user prefers ${language} for this request. Generate code primarily in ${language} unless explicitly asked otherwise.`
        : '';

      // Build messages array
      const messages = [
        {
          role: 'system',
          content: systemPrompt + languageContext
        }
      ];

      // Add recent chat history (last 10 messages to manage context)
      const recentHistory = chatHistory.slice(-10);
      messages.push(...recentHistory.map(msg => ({
        role: msg.role,
        content: msg.content
      })));

      // Add current user message
      messages.push({
        role: 'user',
        content: userMessage
      });

      logger.info('Calling OpenRouter API', {
        model: settings.model || DEFAULT_MODEL,
        messageCount: messages.length,
        userMessageLength: userMessage.length,
        temperature: settings.temperature,
        maxTokens: settings.maxTokens
      });

      // Make API request
      const startTime = Date.now();
      const response = await axios.post(
        OPENROUTER_API_URL,
        {
          model: settings.model || DEFAULT_MODEL,
          messages: messages,
          temperature: settings.temperature || 0.7,
          max_tokens: settings.maxTokens || 8192,
          top_p: 0.95,
          frequency_penalty: 0,
          presence_penalty: 0
        },
        {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': process.env.OPENROUTER_SITE_URL || 'http://localhost:3001',
            'X-Title': process.env.OPENROUTER_APP_NAME || 'AI Coder Pro'
          },
          timeout: 120000 // 2 minute timeout
        }
      );

      const duration = Date.now() - startTime;

      logger.info('OpenRouter API response received', {
        model: response.data.model,
        tokens: response.data.usage?.total_tokens,
        duration: `${duration}ms`,
        promptTokens: response.data.usage?.prompt_tokens,
        completionTokens: response.data.usage?.completion_tokens
      });

      return {
        content: response.data.choices[0].message.content,
        model: response.data.model,
        tokens: response.data.usage?.total_tokens || 0,
        promptTokens: response.data.usage?.prompt_tokens || 0,
        completionTokens: response.data.usage?.completion_tokens || 0,
        duration
      };

    } catch (error) {
      if (error.response) {
        // API error response
        logger.error('OpenRouter API error', {
          status: error.response.status,
          statusText: error.response.statusText,
          data: error.response.data
        });

        const errorMessage = error.response.data?.error?.message 
          || error.response.data?.message
          || `API error: ${error.response.status}`;

        throw new Error(errorMessage);
      } else if (error.request) {
        // Network error
        logger.error('OpenRouter network error', {
          message: error.message
        });
        throw new Error('Network error: Could not reach OpenRouter API');
      } else {
        // Other error
        logger.error('OpenRouter service error', {
          message: error.message,
          stack: error.stack
        });
        throw new Error(error.message || 'AI service error');
      }
    }
  }

  /**
   * Get available models
   */
  async getAvailableModels() {
    try {
      const response = await axios.get('https://openrouter.ai/api/v1/models', {
        headers: {
          'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`
        }
      });

      return response.data.data || [];
    } catch (error) {
      logger.error('Failed to fetch models', error);
      return [];
    }
  }

  /**
   * Check API key validity
   */
  async validateApiKey(apiKey) {
    try {
      await axios.get('https://openrouter.ai/api/v1/models', {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        },
        timeout: 5000
      });
      return true;
    } catch (error) {
      return false;
    }
  }
}

export default new OpenRouterService();
