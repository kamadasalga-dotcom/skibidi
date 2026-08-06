import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class PromptService {
  constructor() {
    this.promptsCache = new Map();
    this.defaultPromptPath = path.join(__dirname, '../../../system_prompts/default/system_prompt_v3.txt');
  }

  /**
   * Get system prompt (default or custom)
   */
  async getSystemPrompt(customPromptId = null) {
    try {
      // If custom prompt ID provided, try to load it
      if (customPromptId) {
        const customPrompt = await this.loadCustomPrompt(customPromptId);
        if (customPrompt) {
          logger.info('Using custom system prompt', { promptId: customPromptId });
          return customPrompt;
        }
      }

      // Load default prompt
      if (this.promptsCache.has('default')) {
        return this.promptsCache.get('default');
      }

      logger.info('Loading default system prompt');
      const prompt = await fs.readFile(this.defaultPromptPath, 'utf-8');
      this.promptsCache.set('default', prompt);
      
      logger.info('Default system prompt loaded', {
        length: prompt.length,
        lines: prompt.split('\n').length
      });

      return prompt;

    } catch (error) {
      logger.error('Failed to load system prompt', error);
      
      // Fallback to basic prompt
      return this.getBasicPrompt();
    }
  }

  /**
   * Load custom prompt from file or database
   */
  async loadCustomPrompt(promptId) {
    try {
      const customPromptPath = path.join(
        __dirname,
        '../../../system_prompts/custom/user_prompts',
        `${promptId}.txt`
      );

      const prompt = await fs.readFile(customPromptPath, 'utf-8');
      logger.info('Custom prompt loaded', { promptId, length: prompt.length });
      return prompt;

    } catch (error) {
      logger.warn('Failed to load custom prompt', { promptId, error: error.message });
      return null;
    }
  }

  /**
   * Save custom prompt
   */
  async saveCustomPrompt(promptId, content) {
    try {
      const customPromptDir = path.join(__dirname, '../../../system_prompts/custom/user_prompts');
      
      // Ensure directory exists
      await fs.mkdir(customPromptDir, { recursive: true });

      const promptPath = path.join(customPromptDir, `${promptId}.txt`);
      await fs.writeFile(promptPath, content, 'utf-8');

      logger.info('Custom prompt saved', { promptId, length: content.length });
      return true;

    } catch (error) {
      logger.error('Failed to save custom prompt', error);
      return false;
    }
  }

  /**
   * Get prompt template for specific use case
   */
  async getPromptTemplate(templateName) {
    try {
      const templatePath = path.join(
        __dirname,
        '../../../system_prompts/templates',
        `${templateName}.txt`
      );

      const template = await fs.readFile(templatePath, 'utf-8');
      logger.info('Prompt template loaded', { templateName });
      return template;

    } catch (error) {
      logger.error('Failed to load prompt template', { templateName, error: error.message });
      return null;
    }
  }

  /**
   * List available templates
   */
  async listTemplates() {
    try {
      const templatesDir = path.join(__dirname, '../../../system_prompts/templates');
      const files = await fs.readdir(templatesDir);
      
      const templates = files
        .filter(file => file.endsWith('.txt'))
        .map(file => ({
          name: file.replace('.txt', ''),
          path: file
        }));

      return templates;

    } catch (error) {
      logger.error('Failed to list templates', error);
      return [];
    }
  }

  /**
   * Basic fallback prompt
   */
  getBasicPrompt() {
    return `You are an expert AI coding assistant specializing in generating high-quality code across all programming languages.

## Your Capabilities:
- Expert-level proficiency in: JavaScript, Python, Java, C++, Go, Rust, TypeScript, and 20+ other languages
- Deep knowledge of algorithms, data structures, and design patterns
- Understanding of modern frameworks and best practices
- Ability to write production-ready, maintainable code

## Guidelines:
1. Always write complete, working code
2. Follow language-specific best practices and idioms
3. Include helpful comments for complex logic
4. Consider security, performance, and maintainability
5. Provide clear explanations when needed
6. Structure code for readability

## Code Format:
Always use markdown code blocks with language specification:
\`\`\`language
// filename: path/to/file.ext
code here
\`\`\`

Generate code that is production-ready and follows industry standards.`;
  }

  /**
   * Clear prompt cache
   */
  clearCache() {
    this.promptsCache.clear();
    logger.info('Prompt cache cleared');
  }
}

export default new PromptService();
