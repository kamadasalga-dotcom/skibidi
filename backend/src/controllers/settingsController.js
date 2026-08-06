import Settings from '../models/Settings.js';
import logger from '../utils/logger.js';

/**
 * Get user settings
 * @route GET /api/settings
 */
export const getSettings = async (req, res, next) => {
  try {
    const userId = req.user?.id || null;
    const settings = await Settings.getOrCreate(userId);

    res.json({
      success: true,
      data: {
        preferences: settings.preferences,
        customPrompts: settings.customPrompts,
        usage: settings.usage
      }
    });

  } catch (error) {
    logger.error('Get settings error:', error);
    next(error);
  }
};

/**
 * Update user settings
 * @route PUT /api/settings
 */
export const updateSettings = async (req, res, next) => {
  try {
    const userId = req.user?.id || null;
    const updates = req.body;

    const settings = await Settings.getOrCreate(userId);

    // Update preferences
    if (updates.preferences) {
      Object.assign(settings.preferences, updates.preferences);
    }

    // Update API keys (if provided)
    if (updates.apiKeys) {
      Object.assign(settings.apiKeys, updates.apiKeys);
    }

    await settings.save();

    logger.info('Settings updated', { userId });

    res.json({
      success: true,
      message: 'Settings updated successfully',
      data: {
        preferences: settings.preferences
      }
    });

  } catch (error) {
    logger.error('Update settings error:', error);
    next(error);
  }
};

/**
 * Add custom prompt
 * @route POST /api/settings/prompts
 */
export const addCustomPrompt = async (req, res, next) => {
  try {
    const userId = req.user?.id || null;
    const { name, content } = req.body;

    if (!name || !content) {
      return res.status(400).json({
        success: false,
        message: 'Name and content are required'
      });
    }

    const settings = await Settings.getOrCreate(userId);
    await settings.addCustomPrompt(name, content);

    logger.info('Custom prompt added', { userId, name });

    res.status(201).json({
      success: true,
      message: 'Custom prompt added',
      data: settings.customPrompts
    });

  } catch (error) {
    logger.error('Add custom prompt error:', error);
    next(error);
  }
};

/**
 * Remove custom prompt
 * @route DELETE /api/settings/prompts/:promptId
 */
export const removeCustomPrompt = async (req, res, next) => {
  try {
    const userId = req.user?.id || null;
    const { promptId } = req.params;

    const settings = await Settings.getOrCreate(userId);
    await settings.removeCustomPrompt(promptId);

    logger.info('Custom prompt removed', { userId, promptId });

    res.json({
      success: true,
      message: 'Custom prompt removed',
      data: settings.customPrompts
    });

  } catch (error) {
    logger.error('Remove custom prompt error:', error);
    next(error);
  }
};

/**
 * Set active custom prompt
 * @route PUT /api/settings/prompts/:promptId/activate
 */
export const setActivePrompt = async (req, res, next) => {
  try {
    const userId = req.user?.id || null;
    const { promptId } = req.params;

    const settings = await Settings.getOrCreate(userId);
    await settings.setActivePrompt(promptId);

    logger.info('Active prompt set', { userId, promptId });

    res.json({
      success: true,
      message: 'Active prompt updated',
      data: settings.customPrompts
    });

  } catch (error) {
    logger.error('Set active prompt error:', error);
    next(error);
  }
};

/**
 * Get usage statistics
 * @route GET /api/settings/usage
 */
export const getUsageStats = async (req, res, next) => {
  try {
    const userId = req.user?.id || null;
    const settings = await Settings.getOrCreate(userId);

    res.json({
      success: true,
      data: settings.usage
    });

  } catch (error) {
    logger.error('Get usage stats error:', error);
    next(error);
  }
};
