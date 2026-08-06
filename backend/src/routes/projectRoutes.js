import express from 'express';
import {
  createProject,
  getProjects,
  getProject,
  updateProject,
  deleteProject,
  addFile,
  removeFile,
  exportProject
} from '../controllers/projectController.js';

const router = express.Router();

// Project CRUD
router.post('/', createProject);
router.get('/', getProjects);
router.get('/:id', getProject);
router.put('/:id', updateProject);
router.delete('/:id', deleteProject);

// File operations
router.post('/:id/files', addFile);
router.delete('/:id/files/:filePath', removeFile);

// Export
router.get('/:id/export', exportProject);

export default router;
