import express from 'express';
import {
  getSettings,
  updateSettings,
  addCustomPrompt,
  removeCustomPrompt,
  setActivePrompt,
  getUsageStats
} from '../controllers/settingsController.js';

const router = express.Router();

// Settings CRUD
router.get('/', getSettings);
router.put('/', updateSettings);

// Custom prompts
router.post('/prompts', addCustomPrompt);
router.delete('/prompts/:promptId', removeCustomPrompt);
router.put('/prompts/:promptId/activate', setActivePrompt);

// Usage statistics
router.get('/usage', getUsageStats);

export default router;
