import Project from '../models/Project.js';
import ChatHistory from '../models/ChatHistory.js';
import logger from '../utils/logger.js';

/**
 * Create a new project
 * @route POST /api/projects
 */
export const createProject = async (req, res, next) => {
  try {
    const { name, description, settings } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Project name is required'
      });
    }

    const project = new Project({
      name: name.trim(),
      description: description?.trim() || '',
      settings: settings || {},
      userId: req.user?.id || null
    });

    await project.save();

    logger.info('Project created', {
      projectId: project._id,
      name: project.name
    });

    res.status(201).json({
      success: true,
      data: project
    });

  } catch (error) {
    logger.error('Create project error:', error);
    next(error);
  }
};

/**
 * Get all projects
 * @route GET /api/projects
 */
export const getProjects = async (req, res, next) => {
  try {
    const { sort = '-updatedAt', limit = 100, search } = req.query;
    const userId = req.user?.id || null;

    let query = { userId };

    // Add search if provided
    if (search) {
      query.$text = { $search: search };
    }

    const projects = await Project.find(query)
      .sort(sort)
      .limit(parseInt(limit))
      .select('-files'); // Don't include files in list view

    res.json({
      success: true,
      data: projects,
      count: projects.length
    });

  } catch (error) {
    logger.error('Get projects error:', error);
    next(error);
  }
};

/**
 * Get a single project by ID
 * @route GET /api/projects/:id
 */
export const getProject = async (req, res, next) => {
  try {
    const { id } = req.params;

    const project = await Project.findById(id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    res.json({
      success: true,
      data: project
    });

  } catch (error) {
    logger.error('Get project error:', error);
    next(error);
  }
};

/**
 * Update a project
 * @route PUT /api/projects/:id
 */
export const updateProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Don't allow updating certain fields
    delete updates._id;
    delete updates.createdAt;
    delete updates.userId;

    const project = await Project.findByIdAndUpdate(
      id,
      updates,
      {
        new: true,
        runValidators: true
      }
    );

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    logger.info('Project updated', {
      projectId: project._id,
      name: project.name
    });

    res.json({
      success: true,
      data: project
    });

  } catch (error) {
    logger.error('Update project error:', error);
    next(error);
  }
};

/**
 * Delete a project
 * @route DELETE /api/projects/:id
 */
export const deleteProject = async (req, res, next) => {
  try {
    const { id } = req.params;

    const project = await Project.findByIdAndDelete(id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Delete associated chat history
    await ChatHistory.deleteOne({ projectId: id });

    logger.info('Project deleted', {
      projectId: id,
      name: project.name
    });

    res.json({
      success: true,
      message: 'Project deleted successfully',
      data: { id, name: project.name }
    });

  } catch (error) {
    logger.error('Delete project error:', error);
    next(error);
  }
};

/**
 * Add file to project
 * @route POST /api/projects/:id/files
 */
export const addFile = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { path, content, language } = req.body;

    if (!path || !content) {
      return res.status(400).json({
        success: false,
        message: 'Path and content are required'
      });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    await project.addFile(path, content, language || 'text');

    logger.info('File added to project', {
      projectId: id,
      filePath: path
    });

    res.json({
      success: true,
      data: project
    });

  } catch (error) {
    logger.error('Add file error:', error);
    next(error);
  }
};

/**
 * Remove file from project
 * @route DELETE /api/projects/:id/files/:filePath
 */
export const removeFile = async (req, res, next) => {
  try {
    const { id, filePath } = req.params;

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    await project.removeFile(decodeURIComponent(filePath));

    logger.info('File removed from project', {
      projectId: id,
      filePath
    });

    res.json({
      success: true,
      data: project
    });

  } catch (error) {
    logger.error('Remove file error:', error);
    next(error);
  }
};

/**
 * Export project as JSON
 * @route GET /api/projects/:id/export
 */
export const exportProject = async (req, res, next) => {
  try {
    const { id } = req.params;

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    const exportData = {
      name: project.name,
      description: project.description,
      files: Object.fromEntries(project.files),
      settings: project.settings,
      metadata: project.metadata,
      exportedAt: new Date().toISOString()
    };

    res.json({
      success: true,
      data: exportData
    });

  } catch (error) {
    logger.error('Export project error:', error);
    next(error);
  }
};
