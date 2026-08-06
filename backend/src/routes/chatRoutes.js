import express from 'express';
import {
  sendMessage,
  getChatHistory,
  clearChat,
  streamMessage
} from '../controllers/chatController.js';

const router = express.Router();

// Send message to AI
router.post('/send', sendMessage);

// Stream message (SSE)
router.post('/stream', streamMessage);

// Get chat history for a project
router.get('/history/:projectId', getChatHistory);

// Clear chat history for a project
router.delete('/clear/:projectId', clearChat);

export default router;
