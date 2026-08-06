import openRouterService from '../services/openRouterService.js';
import treeService from '../services/treeService.js';
import Project from '../models/Project.js';
import ChatHistory from '../models/ChatHistory.js';
import Settings from '../models/Settings.js';
import logger from '../utils/logger.js';

/**
 * Send message to AI and get response
 * @route POST /api/chat/send
 */
export const sendMessage = async (req, res, next) => {
  try {
    const { projectId, message, language = 'auto' } = req.body;
    
    // Validate input
    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Message is required'
      });
    }

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message: 'Project ID is required'
      });
    }

    // Get project
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Get or create chat history
    let chatHistory = await ChatHistory.findOne({ projectId });
    if (!chatHistory) {
      chatHistory = new ChatHistory({
        projectId,
        messages: []
      });
    }

    logger.info('Processing chat message', {
      projectId,
      messageLength: message.length,
      language,
      historyLength: chatHistory.messages.length
    });

    // Generate AI response
    const response = await openRouterService.generateCode(
      message,
      chatHistory.messages,
      project.settings,
      language
    );

    // Save messages to history
    await chatHistory.addMessage('user', message);
    await chatHistory.addMessage('assistant', response.content, {
      model: response.model,
      tokens: response.tokens,
      temperature: project.settings.temperature
    });

    // Extract and save files from response
    const extractedFiles = treeService.extractFiles(response.content);
    if (Object.keys(extractedFiles).length > 0) {
      for (const [path, fileData] of Object.entries(extractedFiles)) {
        await project.addFile(path, fileData.content, fileData.language);
      }
      logger.info(`Extracted ${Object.keys(extractedFiles).length} files`);
    }

    // Update usage stats
    const settings = await Settings.getOrCreate(project.userId);
    await settings.incrementUsage(response.tokens);

    // Return response
    res.json({
      success: true,
      data: {
        response: response.content,
        model: response.model,
        tokens: response.tokens,
        filesExtracted: Object.keys(extractedFiles).length
      }
    });

  } catch (error) {
    logger.error('Chat error:', error);
    next(error);
  }
};

/**
 * Get chat history for a project
 * @route GET /api/chat/history/:projectId
 */
export const getChatHistory = async (req, res, next) => {
  try {
    const { projectId } = req.params;

    const chatHistory = await ChatHistory.findOne({ projectId });

    if (!chatHistory) {
      return res.json({
        success: true,
        data: {
          messages: [],
          totalTokens: 0
        }
      });
    }

    res.json({
      success: true,
      data: {
        messages: chatHistory.messages,
        totalTokens: chatHistory.totalTokens,
        totalCost: chatHistory.totalCost
      }
    });

  } catch (error) {
    logger.error('Get chat history error:', error);
    next(error);
  }
};

/**
 * Clear chat history for a project
 * @route DELETE /api/chat/clear/:projectId
 */
export const clearChat = async (req, res, next) => {
  try {
    const { projectId } = req.params;

    const chatHistory = await ChatHistory.findOne({ projectId });
    
    if (chatHistory) {
      await chatHistory.clearMessages();
      logger.info(`Chat history cleared for project: ${projectId}`);
    }

    res.json({
      success: true,
      message: 'Chat history cleared successfully'
    });

  } catch (error) {
    logger.error('Clear chat error:', error);
    next(error);
  }
};

/**
 * Stream AI response (for real-time updates)
 * @route POST /api/chat/stream
 */
export const streamMessage = async (req, res, next) => {
  try {
    const { projectId, message, language = 'auto' } = req.body;

    // Set up SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Get project and history
    const project = await Project.findById(projectId);
    const chatHistory = await ChatHistory.findOne({ projectId }) || new ChatHistory({ projectId });

    // For now, send complete response (streaming implementation would go here)
    const response = await openRouterService.generateCode(
      message,
      chatHistory.messages,
      project.settings,
      language
    );

    // Send data
    res.write(`data: ${JSON.stringify({ type: 'content', content: response.content })}\n\n`);
    res.write(`data: ${JSON.stringify({ type: 'done', tokens: response.tokens })}\n\n`);

    res.end();

  } catch (error) {
    logger.error('Stream message error:', error);
    next(error);
  }
};
